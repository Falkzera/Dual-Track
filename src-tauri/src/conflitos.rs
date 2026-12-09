//! Os arquivos que mais de uma worktree do mesmo repositório está mudando ao mesmo tempo, de
//! jeitos diferentes. Com trilhas em paralelo, é o aviso de conflito no merge enquanto ainda
//! dá para combinar a ordem. Conta o que foi comitado desde a base e o que está no disco sem
//! commit, só das worktrees que se mexeram nas últimas 24 horas, e testa o merge dos commits
//! com o git para dizer quando o conflito é certo.

use crate::git;
use crate::models::ArquivoEmComum;
use std::collections::hash_map::DefaultHasher;
use std::collections::{BTreeMap, HashMap};
use std::fs;
use std::hash::{Hash, Hasher};
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

const RECENTE_S: u64 = 24 * 3600;

/// O que uma worktree mudou: o nome, o commit em que está e cada arquivo com a marca do conteúdo.
pub type Mudancas = (String, String, Vec<(String, u64)>);

/// Cruza as mudanças das worktrees: fica o arquivo que duas ou mais mudaram com conteúdos
/// diferentes. A mesma mudança copiada para várias branches (um commit levado a cada trilha)
/// não dá conflito e não entra.
pub fn cruzar(mudancas: &[Mudancas]) -> Vec<ArquivoEmComum> {
    let mut por_arquivo: BTreeMap<&str, Vec<(&str, u64)>> = BTreeMap::new();
    for (worktree, _, arquivos) in mudancas {
        for (arquivo, conteudo) in arquivos {
            por_arquivo.entry(arquivo.as_str()).or_default().push((worktree.as_str(), *conteudo));
        }
    }
    por_arquivo
        .into_iter()
        .filter(|(_, quem)| quem.len() > 1 && quem.iter().any(|(_, c)| *c != quem[0].1))
        .map(|(path, quem)| ArquivoEmComum {
            path: path.to_string(),
            worktrees: quem.iter().map(|(w, _)| w.to_string()).collect(),
            certo: false,
        })
        .collect()
}

fn segundos(quando: SystemTime) -> u64 {
    quando.duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}

fn marca_do_conteudo(pasta: &Path, arquivo: &str) -> u64 {
    let mut marca = DefaultHasher::new();
    match fs::read(pasta.join(arquivo)) {
        Ok(bytes) => bytes.hash(&mut marca),
        Err(_) => "apagado".hash(&mut marca),
    }
    marca.finish()
}

/// De onde a worktree saiu: o ponto em comum mais novo com a main local ou com a do GitHub.
/// A main local costuma ficar para trás depois de um merge por squash feito no GitHub, e
/// comparar com ela fazia todo o PR anterior parecer mudança de todas as worktrees.
fn ponto_de_saida(pasta: &Path) -> Option<String> {
    let pontos: Vec<String> = ["origin/main", "origin/master", "main", "master"]
        .iter()
        .filter_map(|base| git::merge_base(pasta, "HEAD", base))
        .collect();
    // O mais novo é o que tem todos os outros na história dele.
    pontos
        .iter()
        .find(|ponto| pontos.iter().all(|outro| outro == *ponto || git::ja_entrou(pasta, outro, ponto)))
        .or_else(|| pontos.first())
        .cloned()
}

/// O que a worktree mudou desde onde saiu da base, se ela se mexeu nas últimas 24 horas.
fn mudancas_da_worktree(pasta: &Path, agora: u64) -> Option<(String, Vec<(String, u64)>)> {
    let ponto = ponto_de_saida(pasta)?;
    let linhas = |args: &[&str]| -> Vec<String> {
        git::git(pasta, args)
            .map(|s| s.lines().map(str::trim).filter(|l| !l.is_empty()).map(str::to_string).collect())
            .unwrap_or_default()
    };
    let mut arquivos = linhas(&["diff", "--name-only", &ponto]);
    arquivos.extend(linhas(&["ls-files", "--others", "--exclude-standard"]));
    if arquivos.is_empty() {
        return None;
    }
    let ultimo_commit = git::git(pasta, &["log", "-1", "--format=%ct"]).and_then(|s| s.trim().parse::<u64>().ok());
    let ultimo_arquivo = arquivos
        .iter()
        .filter_map(|a| fs::metadata(pasta.join(a)).ok()?.modified().ok())
        .map(segundos)
        .max();
    let mexeu = ultimo_commit.max(ultimo_arquivo).unwrap_or(0);
    if agora.saturating_sub(mexeu) > RECENTE_S {
        return None;
    }
    let cabeca = git::git(pasta, &["rev-parse", "HEAD"]).map(|s| s.trim().to_string()).unwrap_or_default();
    Some((cabeca, arquivos.into_iter().map(|a| (marca_do_conteudo(pasta, &a), a)).map(|(m, a)| (a, m)).collect()))
}

/// Os arquivos que o merge dos dois commits deixaria em conflito, sem tocar em nenhuma
/// worktree nem gravar no repositório (`git::merge_tree`). Só vê o que já foi comitado.
fn conflitos_do_merge(repositorio: &Path, a: &str, b: &str) -> Vec<String> {
    let Some(saida) = git::merge_tree(repositorio, &["--name-only", "--no-messages", a, b]) else {
        return Vec::new();
    };
    // Saída 1 é "tem conflito": a primeira linha é a árvore, as outras são os arquivos.
    if saida.status.code() != Some(1) {
        return Vec::new();
    }
    String::from_utf8_lossy(&saida.stdout).lines().skip(1).map(str::to_string).collect()
}

/// Os arquivos em comum entre as worktrees do repositório, com `certo` quando o merge dos
/// commits já dá conflito neles. Guardado por 30 s: são umas cinco chamadas ao git por worktree.
pub fn arquivos_em_comum(repositorio: &Path) -> Vec<ArquivoEmComum> {
    static CACHE: OnceLock<Mutex<HashMap<PathBuf, (Instant, Vec<ArquivoEmComum>)>>> = OnceLock::new();
    let cache = CACHE.get_or_init(Default::default);
    if let Some((quando, lista)) = cache.lock().ok().and_then(|c| c.get(repositorio).cloned()) {
        if quando.elapsed() < Duration::from_secs(30) {
            return lista;
        }
    }
    let agora = segundos(SystemTime::now());
    let base = git::branch_base(repositorio).unwrap_or_else(|| "main".to_string());
    let mudancas: Vec<Mudancas> = git::worktrees(repositorio)
        .into_iter()
        .filter(|w| w.path.exists() && w.branch != base)
        .filter_map(|w| {
            let nome = w.path.file_name()?.to_string_lossy().to_string();
            let (cabeca, arquivos) = mudancas_da_worktree(&w.path, agora)?;
            Some((nome, cabeca, arquivos))
        })
        .collect();
    let mut lista = cruzar(&mudancas);
    let cabeca_de = |nome: &str| mudancas.iter().find(|(n, _, _)| n == nome).map(|(_, c, _)| c.clone());
    let mut ja_testados: HashMap<(String, String), Vec<String>> = HashMap::new();
    for item in &mut lista {
        for (i, a) in item.worktrees.iter().enumerate() {
            for b in &item.worktrees[i + 1..] {
                let (Some(ca), Some(cb)) = (cabeca_de(a), cabeca_de(b)) else { continue };
                let em_conflito = ja_testados
                    .entry((ca.clone(), cb.clone()))
                    .or_insert_with(|| conflitos_do_merge(repositorio, &ca, &cb));
                if em_conflito.contains(&item.path) {
                    item.certo = true;
                }
            }
        }
    }
    if let Ok(mut c) = cache.lock() {
        c.insert(repositorio.to_path_buf(), (Instant::now(), lista.clone()));
    }
    lista
}

#[cfg(test)]
mod tests {
    use super::*;

    fn arquivos(lista: &[(&str, u64)]) -> Vec<(String, u64)> {
        lista.iter().map(|(a, c)| (a.to_string(), *c)).collect()
    }

    #[test]
    fn so_fica_o_arquivo_que_duas_worktrees_mudam_de_jeitos_diferentes() {
        let mudancas: Vec<Mudancas> = vec![
            ("sessao-tatil".into(), "h1".into(), arquivos(&[("conta.tsx", 1), ("docs/mapa.md", 7)])),
            ("trilha-google".into(), "h2".into(), arquivos(&[("conta.tsx", 2), ("docs/mapa.md", 7), ("auth.ts", 3)])),
            ("trilha-ouvir".into(), "h3".into(), arquivos(&[("voz.ts", 4), ("docs/mapa.md", 7)])),
        ];
        let comuns = cruzar(&mudancas);
        // O mapa mudou igual nas três (o mesmo commit levado a cada trilha): não é conflito.
        assert_eq!(comuns.len(), 1, "{:?}", comuns);
        assert_eq!(comuns[0].path, "conta.tsx");
        assert_eq!(comuns[0].worktrees, vec!["sessao-tatil".to_string(), "trilha-google".to_string()]);
        assert!(!comuns[0].certo);
    }

    /// Os objetos soltos do repositório, os que um `merge-tree --write-tree` gravaria.
    fn objetos_soltos(repo: &Path) -> usize {
        fs::read_dir(repo.join(".git/objects"))
            .unwrap()
            .flatten()
            .filter(|d| d.file_name().len() == 2)
            .map(|d| fs::read_dir(d.path()).map(|it| it.count()).unwrap_or(0))
            .sum()
    }

    #[test]
    fn o_merge_testado_separa_o_conflito_certo_do_que_so_mexe_no_mesmo_arquivo() {
        let base = std::env::temp_dir().join(format!("dual-track-conflito-{}", std::process::id()));
        let _ = fs::remove_dir_all(&base);
        let repo = base.join("repo");
        fs::create_dir_all(&repo).unwrap();
        let rodar = |pasta: &Path, args: &[&str]| {
            let ok = std::process::Command::new("git").arg("-C").arg(pasta).args(args).output().unwrap();
            assert!(ok.status.success(), "git {:?}: {}", args, String::from_utf8_lossy(&ok.stderr));
        };
        rodar(&repo, &["init", "-q", "-b", "main"]);
        rodar(&repo, &["config", "user.email", "teste@exemplo.com"]);
        rodar(&repo, &["config", "user.name", "Teste"]);
        fs::write(repo.join("conta.tsx"), "a\n").unwrap();
        fs::write(repo.join("lista.md"), "1\n2\n3\n4\n5\n6\n7\n8\n").unwrap();
        fs::write(repo.join("mapa.md"), "mapa\n").unwrap();
        rodar(&repo, &["add", "."]);
        rodar(&repo, &["commit", "-q", "-m", "base"]);
        // O PR anterior entrou na main do GitHub por squash, e a main local ficou para trás.
        // As trilhas saíram da main do GitHub: o PR anterior não é mudança delas.
        rodar(&repo, &["checkout", "-q", "-b", "pr"]);
        fs::write(repo.join("antigo.ts"), "pr\n").unwrap();
        rodar(&repo, &["add", "."]);
        rodar(&repo, &["commit", "-q", "-m", "pr anterior (#1)"]);
        rodar(&repo, &["update-ref", "refs/remotes/origin/main", "HEAD"]);
        rodar(&repo, &["checkout", "-q", "main"]);
        rodar(&repo, &["worktree", "add", "-q", "-b", "trilha-a", base.join("a").to_str().unwrap(), "origin/main"]);
        rodar(&repo, &["worktree", "add", "-q", "-b", "trilha-b", base.join("b").to_str().unwrap(), "origin/main"]);
        // conta.tsx: as duas mudam a mesma linha (conflito certo). lista.md: linhas longe uma
        // da outra (o git junta sozinho). mapa.md: a mesma mudança nas duas (não conta).
        fs::write(base.join("a/conta.tsx"), "a de A\n").unwrap();
        fs::write(base.join("a/lista.md"), "1 de A\n2\n3\n4\n5\n6\n7\n8\n").unwrap();
        fs::write(base.join("a/mapa.md"), "mapa\ndecisões\n").unwrap();
        rodar(&base.join("a"), &["commit", "-q", "-am", "trilha a"]);
        fs::write(base.join("b/conta.tsx"), "a de B\n").unwrap();
        fs::write(base.join("b/lista.md"), "1\n2\n3\n4\n5\n6\n7\n8 de B\n").unwrap();
        fs::write(base.join("b/mapa.md"), "mapa\ndecisões\n").unwrap();
        rodar(&base.join("b"), &["commit", "-q", "-am", "trilha b"]);

        // O teste de merge só lê o repositório observado: nenhum objeto novo em .git/objects.
        let antes = objetos_soltos(&repo);
        let comuns = arquivos_em_comum(&repo);
        assert_eq!(objetos_soltos(&repo), antes, "o teste de merge gravou objetos no repositório observado");
        let resumo: Vec<(&str, bool)> = comuns.iter().map(|c| (c.path.as_str(), c.certo)).collect();
        assert_eq!(resumo, vec![("conta.tsx", true), ("lista.md", false)]);
        assert_eq!(comuns[0].worktrees, vec!["a".to_string(), "b".to_string()]);
        fs::remove_dir_all(&base).ok();
    }
}
