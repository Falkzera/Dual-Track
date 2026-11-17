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
use std::fs;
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
                // A pasta em que a sessão começou: a da última resposta ou a raiz, a que der o
                // nome da pasta da conversa, e só se ela for do projeto.
                let candidatas = std::iter::once(PathBuf::from(&c.cwd)).chain(raizes.iter().cloned());
                let Some(onde) = candidatas.into_iter().find(|p| pasta_codificada(&p.to_string_lossy()) == nome) else { continue };
                if !raizes.iter().any(|r| onde.starts_with(r)) {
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
    let configs = pastas_de_config();
    let abertas: HashSet<String> = registros(&configs).into_iter().map(|(_, r)| r.session_id).collect();
    let padrao = std::env::var_os("HOME").map(|casa| PathBuf::from(casa).join(".claude"));
    encerradas(&configs, &raizes, &abertas, padrao.as_deref(), agora())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::telemetry::agora;
    use std::fs::{self, File};
    use std::time::{Duration, SystemTime};

    /// Uma pasta de config do Claude com as conversas dadas, cada uma mexida há tantos segundos.
    fn config(nome: &str, conversas: &[(&str, &str, &str, u64)]) -> PathBuf {
        let base = std::env::temp_dir().join(format!("dual-track-encerradas-{}-{}", nome, std::process::id()));
        let _ = fs::remove_dir_all(&base);
        for (pasta, id, linhas, ha) in conversas {
            let dir = base.join("projects").join(crate::sessoes::pasta_codificada(pasta));
            fs::create_dir_all(&dir).unwrap();
            let caminho = dir.join(format!("{id}.jsonl"));
            fs::write(&caminho, linhas).unwrap();
            let quando = SystemTime::now() - Duration::from_secs(*ha);
            File::options().write(true).open(&caminho).unwrap().set_modified(quando).unwrap();
        }
        base
    }

    const TITULO: &str = "{\"type\":\"ai-title\",\"aiTitle\":\"Arrumar o login\"}\n{\"type\":\"last-prompt\",\"lastPrompt\":\"arruma o login\"}\n";

    fn ids(lista: &[SessaoEncerrada]) -> Vec<&str> {
        lista.iter().map(|s| s.session_id.as_str()).collect()
    }

    #[test]
    fn a_conversa_recente_sem_processo_aberto_e_uma_sessao_encerrada() {
        let base = config("recente", &[("/p/app", "abc", TITULO, 2 * 3600)]);
        let lista = encerradas(&[base.clone()], &[PathBuf::from("/p/app")], &HashSet::new(), None, agora());
        assert_eq!(ids(&lista), vec!["abc"]);
        assert_eq!(lista[0].title, "Arrumar o login");
        assert_eq!(lista[0].folder, "/p/app");
        assert_eq!(lista[0].config_dir, base.to_string_lossy(), "a config que não é a padrão vai junto, para o --resume");
        assert!(lista[0].secs_ago.is_some_and(|s| (7190..=7210).contains(&s)));
        let padrao = encerradas(&[base.clone()], &[PathBuf::from("/p/app")], &HashSet::new(), Some(&base), agora());
        assert_eq!(padrao[0].config_dir, "", "a config padrão não precisa ir no comando");
        fs::remove_dir_all(base).ok();
    }

    #[test]
    fn a_sessao_aberta_e_a_conversa_velha_nao_entram_nas_encerradas() {
        let base = config("abertas", &[("/p/app", "aberta", TITULO, 60), ("/p/app", "velha", TITULO, 9 * 3600)]);
        let abertas = HashSet::from(["aberta".to_string()]);
        assert!(encerradas(&[base.clone()], &[PathBuf::from("/p/app")], &abertas, None, agora()).is_empty());
        fs::remove_dir_all(base).ok();
    }

    #[test]
    fn a_conversa_da_pasta_vizinha_nao_entra() {
        let vizinha = "{\"type\":\"ai-title\",\"aiTitle\":\"Outro app\"}\n{\"type\":\"assistant\",\"cwd\":\"/p/app-velho\",\"message\":{\"content\":[]}}\n";
        let base = config("vizinha", &[("/p/app-velho", "vizinha", vizinha, 3600), ("/p/app/src", "sub", TITULO, 3600)]);
        let sub = "{\"type\":\"ai-title\",\"aiTitle\":\"Na subpasta\"}\n{\"type\":\"assistant\",\"cwd\":\"/p/app/src\",\"message\":{\"content\":[]}}\n";
        fs::write(base.join("projects/-p-app-src/sub.jsonl"), sub).unwrap();
        let lista = encerradas(&[base.clone()], &[PathBuf::from("/p/app")], &HashSet::new(), None, agora());
        assert_eq!(ids(&lista), vec!["sub"], "a subpasta do projeto entra, a pasta vizinha não");
        assert_eq!(lista[0].folder, "/p/app/src");
        fs::remove_dir_all(base).ok();
    }
}
