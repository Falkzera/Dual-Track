//! Os subagentes de uma sessão, lidos de `<conversa>/subagents/`. O `agent-<id>.meta.json` diz o
//! tipo, a descrição, a profundidade, se roda em segundo plano e se terminou; o fim do
//! `agent-<id>.jsonl` diz o passo atual. A pasta de uma sessão longa tem centenas deles: só os
//! que mexeram na conversa há pouco são abertos.

use crate::models::SubagenteAoVivo;
use crate::sessoes;
use crate::transcricao;
use serde_json::Value;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

/// O subagente que não mexe na conversa há mais que isso parou, mesmo sem dizer que terminou.
pub const VIVO_S: u64 = 30 * 60;
/// O que terminou há mais que isso sai da árvore.
const RECENTE_S: u64 = 60 * 60;
/// Do fim da conversa do subagente basta isso para achar o passo atual.
const FIM_LIDO: u64 = 64 * 1024;
const NA_TELA: usize = 12;

pub fn mexido_ha(caminho: &Path, agora: u64) -> Option<u64> {
    let quando = fs::metadata(caminho).ok()?.modified().ok()?.duration_since(UNIX_EPOCH).ok()?;
    Some(agora.saturating_sub(quando.as_secs()))
}

/// Os subagentes que mexeram na conversa na última hora, do mais recente para o mais antigo,
/// com o caminho da conversa de cada um. O passo atual fica de fora (ver `com_passo`).
pub fn subagentes(pasta: &Path, agora: u64) -> Vec<(PathBuf, SubagenteAoVivo)> {
    let Ok(entradas) = fs::read_dir(pasta) else { return Vec::new() };
    let mut recentes: Vec<(u64, PathBuf)> = entradas
        .flatten()
        .map(|e| e.path())
        .filter(|p| p.extension().is_some_and(|x| x == "jsonl"))
        .filter_map(|p| Some((mexido_ha(&p, agora).filter(|ha| *ha <= RECENTE_S)?, p)))
        .collect();
    recentes.sort_by_key(|(ha, _)| *ha);
    recentes
        .into_iter()
        .filter_map(|(ha, conversa)| {
            let meta: Value = serde_json::from_str(&fs::read_to_string(conversa.with_extension("meta.json")).ok()?).ok()?;
            let texto = |k: &str| meta.get(k).and_then(Value::as_str).unwrap_or("").to_string();
            let terminou = meta.get("finished").and_then(Value::as_bool) == Some(true);
            let id = conversa.file_stem()?.to_string_lossy().trim_start_matches("agent-").to_string();
            let agente = SubagenteAoVivo {
                id,
                agent_type: texto("agentType"),
                description: texto("description"),
                // ponytail: a profundidade vem do meta, mas o pai de quem tem 2 ou mais não é
                // procurado (fica pendurado no principal); procurar o toolUseId na conversa dos
                // outros se a árvore funda virar comum.
                depth: meta.get("spawnDepth").and_then(Value::as_u64).unwrap_or(1),
                background: texto("requestShape") == "background",
                running: !terminou && ha <= VIVO_S,
                activity_secs_ago: Some(ha),
                last_action: None,
            };
            Some((conversa, agente))
        })
        .collect()
}

/// O subagente que roda ganha o passo atual, tirado do fim da conversa dele.
pub fn com_passo((conversa, mut agente): (PathBuf, SubagenteAoVivo), raiz: &Path, agora: u64) -> SubagenteAoVivo {
    if agente.running {
        let fim = transcricao::ler_o_fim(&conversa, FIM_LIDO);
        agente.last_action = fim.acoes.back().map(|a| sessoes::acao_na_tela(a, raiz, agora));
    }
    agente
}

/// Os subagentes da sessão cuja conversa é `conversa` (`<id>.jsonl`, com os subagentes em
/// `<id>/subagents/`), os 12 mais recentes, com o passo de quem roda.
pub fn da_sessao(conversa: &Path, raiz: &Path, agora: u64) -> Vec<SubagenteAoVivo> {
    let pasta = conversa.with_extension("").join("subagents");
    subagentes(&pasta, agora).into_iter().take(NA_TELA).map(|s| com_passo(s, raiz, agora)).collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::telemetry::agora;
    use std::fs::File;
    use std::time::{Duration, SystemTime};

    #[test]
    fn le_os_subagentes_recentes_com_o_passo_de_quem_roda() {
        let pasta = std::env::temp_dir().join(format!("dual-track-arvore-{}", std::process::id()));
        fs::create_dir_all(&pasta).unwrap();
        let agente = |id: &str, meta: &str, conversa: &str| {
            fs::write(pasta.join(format!("agent-{id}.meta.json")), meta).unwrap();
            fs::write(pasta.join(format!("agent-{id}.jsonl")), conversa).unwrap();
        };
        let roda = r#"{"type":"assistant","isSidechain":true,"message":{"content":[{"type":"tool_use","id":"t1","name":"Bash","input":{"command":"pnpm test"}}]}}"#;
        agente("a", r#"{"agentType":"Explore","description":"Mapear o checkout","spawnDepth":1,"requestShape":"background"}"#, &format!("{roda}\n"));
        agente("b", r#"{"agentType":"general-purpose","description":"Ler a doc","finished":true}"#, "{}\n");
        agente("c", r#"{"agentType":"Plan","description":"Antigo"}"#, "{}\n");
        File::options()
            .write(true)
            .open(pasta.join("agent-c.jsonl"))
            .unwrap()
            .set_modified(SystemTime::now() - Duration::from_secs(RECENTE_S + 60))
            .unwrap();

        let agora = agora();
        let lidos: Vec<SubagenteAoVivo> = subagentes(&pasta, agora).into_iter().map(|s| com_passo(s, &pasta, agora)).collect();
        let a = lidos.iter().find(|s| s.id == "a").expect("o que roda");
        assert!(a.running && a.background);
        assert_eq!((a.agent_type.as_str(), a.description.as_str()), ("Explore", "Mapear o checkout"));
        let passo = a.last_action.as_ref().expect("o passo atual");
        assert_eq!((passo.tool.as_str(), passo.target.as_str(), passo.running), ("Bash", "pnpm test", true));
        let b = lidos.iter().find(|s| s.id == "b").expect("o que terminou há pouco");
        assert!(!b.running && b.last_action.is_none());
        assert!(!lidos.iter().any(|s| s.id == "c"), "o que parou há mais de 1 h sai da árvore");
        fs::remove_dir_all(&pasta).ok();
    }
}
