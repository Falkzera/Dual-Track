//! As sessões do Claude Code que terminaram há pouco no projeto aberto. Fechado o processo, a
//! conversa continua em `<config>/projects/<pasta>/<id>.jsonl`: a que mexeu nas últimas horas e
//! que nenhum processo aberto registra é uma sessão encerrada. Ela se retoma com
//! `claude --resume <id>` na pasta em que começou, que é a pasta da conversa.

use crate::models::SessaoEncerrada;
use crate::sessoes::{info_da_pasta, pasta_codificada, pastas_de_config, registros};
use crate::telemetry::agora;
use crate::transcricao::{self, Conversa};
use crate::worktree;
use std::collections::{HashMap, HashSet};
use std::fs::{self, File};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};
use std::time::UNIX_EPOCH;

/// Por quanto tempo a sessão fechada fica na lista.
pub const ENCERRADA_S: u64 = 8 * 3600;

fn modificado(caminho: &Path) -> Option<u64> {
    Some(fs::metadata(caminho).ok()?.modified().ok()?.duration_since(UNIX_EPOCH).ok()?.as_secs())
}

/// As conversas já lidas, pela data do arquivo: a encerrada não muda, e é lida uma vez só.
fn guardadas() -> &'static Mutex<HashMap<PathBuf, (u64, Conversa)>> {
    static GUARDADAS: OnceLock<Mutex<HashMap<PathBuf, (u64, Conversa)>>> = OnceLock::new();
    GUARDADAS.get_or_init(Default::default)
}

fn conversa(caminho: &Path, quando: u64) -> Conversa {
    let Ok(mut guardadas) = guardadas().lock() else { return Conversa::default() };
    if let Some((q, c)) = guardadas.get(caminho) {
        if *q == quando {
            return c.clone();
        }
    }
    let mut c = Conversa::default();
    let _ = transcricao::ler_o_novo(caminho, &mut c);
    guardadas.insert(caminho.to_path_buf(), (quando, c.clone()));
    c
}

/// A pasta em que a conversa começou: a do primeiro registro que diz a pasta. É ela que dá o
/// nome da pasta da conversa; a última resposta pode estar noutra, depois de um `cd`.
fn pasta_do_comeco(caminho: &Path) -> Option<PathBuf> {
    let mut comeco = Vec::new();
    File::open(caminho).ok()?.take(256 * 1024).read_to_end(&mut comeco).ok()?;
    String::from_utf8_lossy(&comeco).lines().filter(|l| l.contains("\"cwd\"")).find_map(|linha| {
        let v: serde_json::Value = serde_json::from_str(linha).ok()?;
        Some(PathBuf::from(v.get("cwd")?.as_str()?))
    })
}

/// As encerradas nas pastas do projeto (`raizes`, as worktrees dele), da mais recente para a
/// mais antiga. A conversa sem título e sem pedido não tem o que retomar e fica de fora.
pub fn encerradas(configs: &[PathBuf], raizes: &[PathBuf], abertas: &HashSet<String>, padrao: Option<&Path>, agora: u64) -> Vec<SessaoEncerrada> {
    let prefixos: Vec<String> = raizes.iter().map(|r| pasta_codificada(&r.to_string_lossy())).collect();
    let mut vistas = HashSet::new();
    let mut saida = Vec::new();
    for config in configs {
        let Ok(pastas) = fs::read_dir(config.join("projects")) else { continue };
        for pasta in pastas.flatten() {
            let nome = pasta.file_name().to_string_lossy().to_string();
            // Só o nome da pasta não basta: "/p/app-velho" e "/p/app" começam igual.
            if !prefixos.iter().any(|p| nome.starts_with(p.as_str())) {
                continue;
            }
            let Ok(arquivos) = fs::read_dir(pasta.path()) else { continue };
            for arquivo in arquivos.flatten() {
                let caminho = arquivo.path();
                if caminho.extension().and_then(|x| x.to_str()) != Some("jsonl") {
                    continue;
                }
                let id = caminho.file_stem().map(|s| s.to_string_lossy().to_string()).unwrap_or_default();
                let Some(quando) = modificado(&caminho) else { continue };
                if abertas.contains(&id) || agora.saturating_sub(quando) > ENCERRADA_S || !vistas.insert(id.clone()) {
                    continue;
                }
                let c = conversa(&caminho, quando);
                if c.titulo.is_empty() && c.ultimo_pedido.is_empty() {
                    continue;
                }
                // A pasta em que a sessão começou, a que dá o nome da pasta da conversa: a do
                // começo, a da última resposta ou uma acima dela, ou a raiz. Só vale se for do
                // projeto e ainda existir, senão o `cd` do "Retomar aqui" falharia.
                let ultima = PathBuf::from(&c.cwd);
                let candidatas = pasta_do_comeco(&caminho).into_iter().chain(ultima.ancestors().map(Path::to_path_buf)).chain(raizes.iter().cloned());
                let Some(onde) = candidatas.into_iter().find(|p| pasta_codificada(&p.to_string_lossy()) == nome) else { continue };
                if !raizes.iter().any(|r| onde.starts_with(r)) || !onde.is_dir() {
                    continue;
                }
                let (raiz, _, branch) = info_da_pasta(&onde);
                saida.push(SessaoEncerrada {
                    session_id: id,
                    folder: onde.to_string_lossy().to_string(),
                    worktree_name: raiz.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default(),
                    worktree_root: raiz.to_string_lossy().to_string(),
                    branch,
                    title: c.titulo.clone(),
                    last_prompt: c.ultimo_pedido.clone(),
                    secs_ago: Some(agora.saturating_sub(quando)),
                    config_dir: if Some(config.as_path()) == padrao { String::new() } else { config.to_string_lossy().to_string() },
                });
            }
        }
    }
    if let Ok(mut guardadas) = guardadas().lock() {
        guardadas.retain(|caminho, _| caminho.file_stem().is_some_and(|s| vistas.contains(&*s.to_string_lossy())));
    }
    saida.sort_by_key(|s| s.secs_ago);
    saida
}

/// As encerradas do projeto aberto. Sem projeto, nenhuma.
pub fn sessoes_encerradas() -> Vec<SessaoEncerrada> {
    let raizes: Vec<PathBuf> = worktree::pastas_conhecidas().into_iter().map(|w| PathBuf::from(w.path)).collect();
    if raizes.is_empty() {
        return Vec::new();
    }
    let configs = lembrar(pastas_de_config());
    let abertas: HashSet<String> = registros(&configs).into_iter().map(|(_, r)| r.session_id).collect();
    let padrao = std::env::var_os("HOME").map(|casa| PathBuf::from(casa).join(".claude"));
    encerradas(&configs, &raizes, &abertas, padrao.as_deref(), agora())
}


/// As pastas de config vistas desde que o app abriu. A config de uma conta só aparece nos
/// processos abertos, e some com o último deles, levando junto as conversas encerradas.
pub fn lembrar(atuais: Vec<PathBuf>) -> Vec<PathBuf> {
    static VISTAS: OnceLock<Mutex<Vec<PathBuf>>> = OnceLock::new();
    let Ok(mut vistas) = VISTAS.get_or_init(Default::default).lock() else { return atuais };
    for p in atuais {
        if !vistas.contains(&p) {
            vistas.push(p);
        }
    }
    vistas.clone()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::telemetry::agora;
    use std::fs::File;
    use std::time::{Duration, SystemTime};

    /// Uma pasta de teste com o projeto `app` (e a subpasta `src/lib`), a vizinha `app-velho`
    /// e a pasta de config do Claude, vazia.
    fn cena(nome: &str) -> (PathBuf, PathBuf, PathBuf) {
        let base = std::env::temp_dir().join(format!("dual-track-encerradas-{}-{}", nome, std::process::id()));
        let _ = fs::remove_dir_all(&base);
        let app = base.join("p/app");
        fs::create_dir_all(app.join("src/lib")).unwrap();
        fs::create_dir_all(base.join("p/app-velho")).unwrap();
        let config = base.join("config");
        fs::create_dir_all(&config).unwrap();
        (base, app, config)
    }

    /// Grava a conversa na pasta de config, na pasta do nome da `pasta` em que ela começou,
    /// mexida há `ha` segundos.
    fn conversa(config: &Path, pasta: &Path, id: &str, linhas: &str, ha: u64) {
        let dir = config.join("projects").join(pasta_codificada(&pasta.to_string_lossy()));
        fs::create_dir_all(&dir).unwrap();
        let caminho = dir.join(format!("{id}.jsonl"));
        fs::write(&caminho, linhas).unwrap();
        let quando = SystemTime::now() - Duration::from_secs(ha);
        File::options().write(true).open(&caminho).unwrap().set_modified(quando).unwrap();
    }

    const TITULO: &str = "{\"type\":\"ai-title\",\"aiTitle\":\"Arrumar o login\"}\n{\"type\":\"last-prompt\",\"lastPrompt\":\"arruma o login\"}\n";

    fn com_pasta(pasta: &Path, titulo: &str) -> String {
        let p = pasta.to_string_lossy();
        format!(
            "{{\"type\":\"user\",\"cwd\":\"{p}\",\"message\":{{\"content\":\"oi\"}}}}\n{{\"type\":\"ai-title\",\"aiTitle\":\"{titulo}\"}}\n{{\"type\":\"assistant\",\"cwd\":\"{p}\",\"message\":{{\"content\":[]}}}}\n"
        )
    }

    fn ids(lista: &[SessaoEncerrada]) -> Vec<&str> {
        lista.iter().map(|s| s.session_id.as_str()).collect()
    }

    #[test]
    fn a_conversa_recente_sem_processo_aberto_e_uma_sessao_encerrada() {
        let (base, app, config) = cena("recente");
        conversa(&config, &app, "abc", TITULO, 2 * 3600);
        let lista = encerradas(&[config.clone()], &[app.clone()], &HashSet::new(), None, agora());
        assert_eq!(ids(&lista), vec!["abc"]);
        assert_eq!(lista[0].title, "Arrumar o login");
        assert_eq!(lista[0].folder, app.to_string_lossy());
        assert_eq!(lista[0].config_dir, config.to_string_lossy(), "a config que não é a padrão vai junto, para o --resume");
        assert!(lista[0].secs_ago.is_some_and(|s| (7190..=7210).contains(&s)));
        let padrao = encerradas(&[config.clone()], &[app.clone()], &HashSet::new(), Some(&config), agora());
        assert_eq!(padrao[0].config_dir, "", "a config padrão não precisa ir no comando");
        fs::remove_dir_all(base).ok();
    }

    #[test]
    fn a_sessao_aberta_e_a_conversa_velha_nao_entram_nas_encerradas() {
        let (base, app, config) = cena("abertas");
        conversa(&config, &app, "aberta", TITULO, 60);
        conversa(&config, &app, "velha", TITULO, 9 * 3600);
        let abertas = HashSet::from(["aberta".to_string()]);
        assert!(encerradas(&[config.clone()], &[app], &abertas, None, agora()).is_empty());
        fs::remove_dir_all(base).ok();
    }

    #[test]
    fn a_conversa_da_pasta_vizinha_nao_entra() {
        let (base, app, config) = cena("vizinha");
        let velho = base.join("p/app-velho");
        conversa(&config, &velho, "vizinha", &com_pasta(&velho, "Outro app"), 3600);
        assert!(encerradas(&[config.clone()], &[app], &HashSet::new(), None, agora()).is_empty());
        fs::remove_dir_all(base).ok();
    }

    #[test]
    fn a_conversa_de_uma_pasta_que_nao_existe_mais_nao_entra() {
        let (base, app, config) = cena("apagada");
        let worktree = app.join(".claude/worktrees/x");
        conversa(&config, &worktree, "apagada", &com_pasta(&worktree, "Na worktree apagada"), 3600);
        assert!(encerradas(&[config.clone()], &[app], &HashSet::new(), None, agora()).is_empty(), "o cd para ela falharia");
        fs::remove_dir_all(base).ok();
    }

    #[test]
    fn regressao_a_sessao_que_comecou_numa_subpasta_entra_mesmo_depois_de_mudar_de_pasta() {
        let (base, app, config) = cena("subpasta");
        let src = app.join("src");
        let depois = format!(
            "{}{{\"type\":\"assistant\",\"cwd\":\"{}\",\"message\":{{\"content\":[]}}}}\n",
            com_pasta(&src, "Na subpasta"),
            app.join("src/lib").to_string_lossy()
        );
        conversa(&config, &src, "sub", &depois, 3600);
        let lista = encerradas(&[config.clone()], &[app], &HashSet::new(), None, agora());
        assert_eq!(ids(&lista), vec!["sub"], "a última resposta foi em src/lib, mas a conversa é de src");
        assert_eq!(lista[0].folder, src.to_string_lossy());
        fs::remove_dir_all(base).ok();
    }

    #[test]
    fn regressao_a_config_de_uma_sessao_que_fechou_continua_lida() {
        let a = PathBuf::from(format!("/config-a-{}", std::process::id()));
        let b = PathBuf::from(format!("/config-b-{}", std::process::id()));
        lembrar(vec![a.clone(), b.clone()]);
        let depois = lembrar(vec![a.clone()]);
        assert!(depois.contains(&b), "a config da sessão que fechou some da lista de processos, mas a conversa continua nela");
    }
}
