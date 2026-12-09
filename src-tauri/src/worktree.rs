//! Qual pasta o painel lê: uma worktree do projeto aberto (ver `projeto`). Sem escolha na
//! tela, a sugerida é a worktree cujo diário de onda mudou por último, ou, sem diário em
//! nenhuma, a worktree mais perto da base (UC02, 2a).

use crate::diary;
use crate::git;
use crate::models::WorktreeEntry;
use crate::projeto;
use crate::telemetry::agora;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{Duration, Instant, UNIX_EPOCH};

fn mtime_do_diario(worktree: &Path) -> Option<(String, u64)> {
    let d = diary::diario_ativo(worktree)?;
    let mais_recente = fs::read_dir(&d.pasta)
        .ok()?
        .flatten()
        .filter_map(|e| e.metadata().ok()?.modified().ok())
        .filter_map(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_secs())
        .max()?;
    Some((d.onda, mais_recente))
}

fn nome(caminho: &Path) -> String {
    caminho.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default()
}

/// Sem diário em nenhuma worktree, a mais perto da base: a com menos commits atrás dela e,
/// no empate, menos commits a mais. A principal pode estar parada num branch antigo, e ler os
/// documentos dela era ler documento velho. Sem base, nenhuma. Guardada pelas pontas: só muda
/// quando a base ou uma worktree anda.
fn mais_perto_da_base(repo: &Path, lista: &[WorktreeEntry]) -> Option<usize> {
    static GUARDADA: Mutex<Option<(String, Option<String>)>> = Mutex::new(None);
    let base = git::base_mais_nova(repo)?;
    let ponta = git::git(repo, &["rev-parse", &base])?;
    let pasta = repo.to_string_lossy();
    let chave = [pasta.as_ref(), ponta.trim()].into_iter().chain(lista.iter().map(|w| w.head.as_str())).collect::<Vec<_>>().join(" ");
    let escolhida = match GUARDADA.lock().ok().and_then(|g| g.clone()).filter(|(k, _)| *k == chave) {
        Some((_, escolhida)) => escolhida,
        None => {
            let escolhida = lista
                .iter()
                .filter_map(|w| {
                    let contas = git::git(Path::new(&w.path), &["rev-list", "--left-right", "--count", &format!("HEAD...{}", base)])?;
                    let mut partes = contas.split_whitespace().map(|n| n.parse::<u32>().ok());
                    let (a_mais, atras) = (partes.next()??, partes.next()??);
                    Some(((atras, a_mais), w.path.clone()))
                })
                .min()
                .map(|(_, caminho)| caminho);
            if let Ok(mut g) = GUARDADA.lock() {
                *g = Some((chave, escolhida.clone()));
            }
            escolhida
        }
    };
    lista.iter().position(|w| Some(&w.path) == escolhida.as_ref())
}

/// As worktrees do repositório, com a sugerida (a de diário mais recente) marcada. Uma pasta
/// fora do git é a única entrada da lista.
pub fn listar(repo: &Path) -> Vec<WorktreeEntry> {
    let repo_name = nome(repo);
    let agora = agora();
    let mut lista: Vec<WorktreeEntry> = git::worktrees(repo)
        .into_iter()
        .filter(|w| w.path.exists())
        .map(|w| {
            let diario = mtime_do_diario(&w.path);
            WorktreeEntry {
                name: nome(&w.path),
                path: w.path.to_string_lossy().to_string(),
                branch: w.branch,
                head: w.head,
                wave_id: diario.as_ref().map(|(o, _)| o.clone()).unwrap_or_default(),
                diary_updated_secs_ago: diario.map(|(_, t)| agora.saturating_sub(t)),
                suggested: false,
                repo_name: repo_name.clone(),
            }
        })
        .collect();
    if lista.is_empty() && repo.is_dir() {
        lista.push(WorktreeEntry {
            name: repo_name.clone(),
            path: repo.to_string_lossy().to_string(),
            branch: String::new(),
            head: String::new(),
            wave_id: String::new(),
            diary_updated_secs_ago: None,
            suggested: false,
            repo_name,
        });
    }
    let sugerida = lista
        .iter()
        .enumerate()
        .filter_map(|(i, w)| w.diary_updated_secs_ago.map(|idade| (idade, i)))
        .min()
        .map(|(_, i)| i)
        .or_else(|| mais_perto_da_base(repo, &lista))
        .unwrap_or(0);
    if let Some(w) = lista.get_mut(sugerida) {
        w.suggested = true;
    }
    lista
}

static CACHE: Mutex<Option<(Instant, Vec<WorktreeEntry>)>> = Mutex::new(None);

/// As worktrees do projeto aberto. Mudam pouco: guardadas por 10 s para não rodar o git a cada
/// comando, e esquecidas quando outro projeto abre.
pub fn pastas_conhecidas() -> Vec<WorktreeEntry> {
    let ler = || projeto::raiz_atual().map(|r| listar(&r)).unwrap_or_default();
    let Ok(mut guardada) = CACHE.lock() else { return ler() };
    if let Some((quando, lista)) = guardada.as_ref() {
        if quando.elapsed() < Duration::from_secs(10) {
            return lista.clone();
        }
    }
    let lista = ler();
    *guardada = Some((Instant::now(), lista.clone()));
    lista
}

pub fn esquecer_pastas() {
    if let Ok(mut guardada) = CACHE.lock() {
        *guardada = None;
    }
}

/// A escolhida na tela só vale se for uma worktree do projeto; qualquer outro caminho que
/// chegue pela ponte com a tela cai na sugerida, para nenhum comando ler fora dele.
pub fn escolher_pasta(escolhida: Option<&str>, conhecidas: &[WorktreeEntry]) -> Option<PathBuf> {
    if let Some(e) = escolhida {
        if conhecidas.iter().any(|w| w.path == e) {
            return Some(PathBuf::from(e));
        }
    }
    conhecidas.iter().find(|w| w.suggested).map(|w| PathBuf::from(&w.path))
}

/// A pasta que os comandos leem: a escolhida na tela, se for do projeto; senão a sugerida.
/// Sem projeto aberto, nenhuma.
pub fn resolve_repo_root(escolhida: Option<String>) -> Result<PathBuf, String> {
    escolher_pasta(escolhida.as_deref(), &pastas_conhecidas()).ok_or_else(|| "Nenhuma pasta aberta. Use Abrir pasta.".to_string())
}

/// Os caminhos de todas as worktrees do repositório da pasta (para separar os processos).
pub fn caminhos_das_worktrees(pasta: &Path) -> Vec<String> {
    git::worktrees(pasta)
        .into_iter()
        .map(|w| w.path.to_string_lossy().to_string())
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn entrada(path: &str, sugerida: bool) -> WorktreeEntry {
        WorktreeEntry {
            path: path.to_string(),
            name: path.rsplit('/').next().unwrap_or(path).to_string(),
            branch: String::new(),
            head: String::new(),
            wave_id: String::new(),
            diary_updated_secs_ago: None,
            suggested: sugerida,
            repo_name: "r".to_string(),
        }
    }

    #[test]
    fn so_aceita_worktree_do_repositorio() {
        let lista = vec![entrada("/r/main", false), entrada("/r/.claude/worktrees/x", true)];
        assert_eq!(escolher_pasta(Some("/r/main"), &lista), Some(PathBuf::from("/r/main")));
        assert_eq!(escolher_pasta(Some("/Users/outra/pasta"), &lista), Some(PathBuf::from("/r/.claude/worktrees/x")));
        assert_eq!(escolher_pasta(None, &lista), Some(PathBuf::from("/r/.claude/worktrees/x")));
        assert_eq!(escolher_pasta(Some("/r/main"), &[]), None);
    }

    use std::process::Command;

    fn rodar(pasta: &Path, args: &[&str]) {
        let saida = Command::new("git").arg("-C").arg(pasta).args(args).output().unwrap();
        assert!(saida.status.success(), "git {:?}: {}", args, String::from_utf8_lossy(&saida.stderr));
    }

    fn commit(pasta: &Path, arquivo: &str, mensagem: &str) {
        fs::write(pasta.join(arquivo), mensagem).unwrap();
        rodar(pasta, &["add", "."]);
        rodar(pasta, &["commit", "-q", "-m", mensagem]);
    }

    /// Um repositório com a principal num branch antigo, que não tem a ponta da main.
    fn repositorio(nome: &str) -> (PathBuf, PathBuf) {
        let base = std::env::temp_dir().join(format!("dual-track-pasta-{}-{}", nome, std::process::id()));
        let _ = fs::remove_dir_all(&base);
        let repo = base.join("repo");
        fs::create_dir_all(&repo).unwrap();
        rodar(&repo, &["init", "-q", "-b", "main"]);
        rodar(&repo, &["config", "user.email", "teste@exemplo.com"]);
        rodar(&repo, &["config", "user.name", "Teste"]);
        commit(&repo, "leia.md", "começo");
        rodar(&repo, &["checkout", "-q", "-b", "feature/antigo"]);
        commit(&repo, "antigo.md", "trabalho antigo");
        rodar(&repo, &["checkout", "-q", "main"]);
        commit(&repo, "novo.md", "a main andou");
        rodar(&repo, &["checkout", "-q", "feature/antigo"]);
        (base, repo)
    }

    fn sugerida(repo: &Path) -> String {
        listar(repo).into_iter().find(|w| w.suggested).map(|w| w.name).unwrap_or_default()
    }

    // Onda 15 do mapa, H15.3: a pasta lida em dia com a main.
    #[test]
    fn sem_diario_a_pasta_lida_e_a_worktree_em_dia_com_a_main() {
        let (base, repo) = repositorio("em-dia");
        rodar(&repo, &["worktree", "add", "-q", "--detach", base.join("E7.2").to_str().unwrap(), "main"]);
        assert_eq!(sugerida(&repo), "E7.2");
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn entre_as_em_dia_a_mais_perto_da_main() {
        let (base, repo) = repositorio("mais-perto");
        for (nome, commits) in [("E6.1", 4), ("E6.4", 1)] {
            let pasta = base.join(nome);
            rodar(&repo, &["worktree", "add", "-q", "-b", &format!("feature/{}", nome.to_lowercase()), pasta.to_str().unwrap(), "main"]);
            for n in 0..commits {
                commit(&pasta, &format!("{}-{}.md", nome, n), "trabalho");
            }
        }
        assert_eq!(sugerida(&repo), "E6.4");
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn com_diario_continua_a_de_diario_mais_recente() {
        let (base, repo) = repositorio("diario");
        rodar(&repo, &["worktree", "add", "-q", "--detach", base.join("E7.2").to_str().unwrap(), "main"]);
        rodar(&repo, &["worktree", "add", "-q", "--detach", base.join("onda-31").to_str().unwrap(), "feature/antigo"]);
        let diario = base.join("onda-31/coverage/onda-31");
        fs::create_dir_all(&diario).unwrap();
        fs::write(diario.join("31.1-1-teste.inicio"), "aaa111").unwrap();
        assert_eq!(sugerida(&repo), "onda-31");
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn nenhuma_na_ponta_a_mais_perto_da_main() {
        let (base, repo) = repositorio("nenhuma");
        rodar(&repo, &["worktree", "add", "-q", "--detach", base.join("velha").to_str().unwrap(), "main~1"]);
        assert_eq!(sugerida(&repo), "velha");
        fs::remove_dir_all(&base).ok();
    }

    /// Um agente buscou o origin noutra worktree: o origin/main andou, e nenhuma worktree tem a
    /// ponta dele. A "E7.2", um commit atrás, continua mais perto que a principal parada.
    #[test]
    fn depois_de_um_fetch_continua_a_mais_perto() {
        let (base, repo) = repositorio("fetch");
        rodar(&repo, &["worktree", "add", "-q", "--detach", base.join("E7.2").to_str().unwrap(), "main"]);
        rodar(&repo, &["worktree", "add", "-q", "--detach", base.join("buscou").to_str().unwrap(), "main"]);
        commit(&base.join("buscou"), "pr.md", "o PR de outra pessoa (#9)");
        rodar(&base.join("buscou"), &["update-ref", "refs/remotes/origin/main", "HEAD"]);
        rodar(&base.join("buscou"), &["checkout", "-q", "--detach", "main~1"]);
        assert_eq!(sugerida(&repo), "E7.2");
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn sem_main_nem_master_a_principal() {
        let (base, repo) = repositorio("sem-base");
        rodar(&repo, &["branch", "-m", "main", "trunk"]);
        rodar(&repo, &["worktree", "add", "-q", "--detach", base.join("E7.2").to_str().unwrap(), "trunk"]);
        assert_eq!(sugerida(&repo), "repo");
        fs::remove_dir_all(&base).ok();
    }
}
