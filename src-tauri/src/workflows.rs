//! Os workflows que uma sessão do Claude Code roda em segundo plano. Cada um fica em
//! `<conversa da sessão>/subagents/workflows/<id>/`: o `journal.jsonl` diz que agente começou
//! (com o rótulo e a fase) e qual deu resultado ou falhou, e cada `agent-<id>.jsonl` é a
//! conversa de um agente. A sessão principal pode estar parada enquanto o workflow trabalha,
//! e é aqui que se vê o que está sendo feito de verdade.
//! Formato interno do Claude Code: o que não se entende é ignorado.

use crate::models::{AgenteAoVivo, WorkflowAoVivo};
use crate::sessoes::{acao_na_tela, arquivo_na_tela, info_da_pasta};
use crate::transcricao::{self, Conversa};
use serde_json::Value;
use std::collections::HashMap;
use std::fs::{self, File};
use std::io::{Read, Seek, SeekFrom};
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};
use std::time::UNIX_EPOCH;

/// O workflow sem agente rodando e sem movimento há mais que isso sai da tela.
const WORKFLOW_RECENTE_S: u64 = 6 * 3600;
/// O agente que começou e não terminou, mas não mexe na conversa há mais que isso, parou.
const AGENTE_VIVO_S: u64 = 30 * 60;

#[derive(Debug, Clone, PartialEq, Default)]
pub struct Jornal {
    /// (agente, rótulo, fase), na ordem em que começaram.
    pub iniciados: Vec<(String, String, String)>,
    pub terminados: Vec<String>,
    pub falhos: Vec<String>,
    /// Até onde o arquivo já foi lido.
    deslocamento: u64,
}

impl Jornal {
    /// Os agentes que começaram e ainda não deram resultado nem falharam.
    pub fn em_aberto(&self) -> Vec<&(String, String, String)> {
        self.iniciados
            .iter()
            .filter(|(id, _, _)| !self.terminados.contains(id) && !self.falhos.contains(id))
            .collect()
    }
}

pub fn ler_jornal(texto: &str) -> Jornal {
    let mut jornal = Jornal::default();
    aplicar(&mut jornal, texto);
    jornal
}

fn aplicar(jornal: &mut Jornal, texto: &str) {
    for linha in texto.lines() {
        let Ok(v) = serde_json::from_str::<Value>(linha) else { continue };
        let campo = |k: &str| v.get(k).and_then(Value::as_str).unwrap_or("").to_string();
        match campo("type").as_str() {
            "started" => jornal.iniciados.push((campo("agentId"), campo("label"), campo("phase"))),
            "result" => jornal.terminados.push(campo("agentId")),
            "failed" => jornal.falhos.push(campo("agentId")),
            _ => {}
        }
    }
}

/// Lê só o que entrou no jornal desde a leitura anterior, até a última linha completa. O
/// jornal só cresce e passa de 10 MB num workflow longo; relido inteiro a cada consulta, em
/// toda sessão aberta, ocupava um núcleo da máquina. Se encolheu, foi trocado: começa de novo.
fn ler_o_novo_do_jornal(caminho: &Path, jornal: &mut Jornal) -> std::io::Result<()> {
    let mut arquivo = File::open(caminho)?;
    let tamanho = arquivo.metadata()?.len();
    if tamanho < jornal.deslocamento {
        *jornal = Jornal::default();
    }
    if tamanho == jornal.deslocamento {
        return Ok(());
    }
    arquivo.seek(SeekFrom::Start(jornal.deslocamento))?;
    let mut bytes = Vec::new();
    arquivo.take(tamanho - jornal.deslocamento).read_to_end(&mut bytes)?;
    let Some(fim) = bytes.iter().rposition(|&b| b == b'\n') else { return Ok(()) };
    aplicar(jornal, &String::from_utf8_lossy(&bytes[..fim]));
    jornal.deslocamento += fim as u64 + 1;
    Ok(())
}

fn mexido_em(caminho: &Path) -> Option<u64> {
    let quando = fs::metadata(caminho).ok()?.modified().ok()?;
    quando.duration_since(UNIX_EPOCH).ok().map(|d| d.as_secs())
}

/// A pasta dos workflows da sessão cuja conversa está em `conversa` (`<id>.jsonl`).
pub fn pasta_dos_workflows(conversa: &Path) -> PathBuf {
    conversa.with_extension("").join("subagents").join("workflows")
}

/// Os workflows da sessão que têm agente rodando ou que se mexeram nas últimas horas, do mais
/// recente para o mais antigo. `raiz` é a worktree, para os caminhos saírem relativos.
pub fn workflows_da_sessao(conversa: &Path, raiz: &Path, agora: u64) -> Vec<WorkflowAoVivo> {
    static CONVERSAS: OnceLock<Mutex<HashMap<PathBuf, Conversa>>> = OnceLock::new();
    // ponytail: os jornais lidos nunca saem da memória; são poucos KB cada, mesmo os de 16 MB no disco.
    static JORNAIS: OnceLock<Mutex<HashMap<PathBuf, Jornal>>> = OnceLock::new();
    let Ok(entradas) = fs::read_dir(pasta_dos_workflows(conversa)) else { return Vec::new() };
    let Ok(mut conversas) = CONVERSAS.get_or_init(Default::default).lock() else { return Vec::new() };
    let Ok(mut jornais) = JORNAIS.get_or_init(Default::default).lock() else { return Vec::new() };
    let mut saida = Vec::new();
    for entrada in entradas.flatten() {
        let pasta = entrada.path();
        let caminho_do_jornal = pasta.join("journal.jsonl");
        let Some(jornal_mexido) = mexido_em(&caminho_do_jornal) else { continue };
        let jornal = jornais.entry(caminho_do_jornal.clone()).or_default();
        let _ = ler_o_novo_do_jornal(&caminho_do_jornal, jornal);
        let mut ultima = Some(jornal_mexido);
        let mut agentes = Vec::new();
        for (id, rotulo, fase) in jornal.em_aberto() {
            let arquivo = pasta.join(format!("agent-{}.jsonl", id));
            let Some(mexido) = mexido_em(&arquivo) else { continue };
            ultima = ultima.max(Some(mexido));
            if agora.saturating_sub(mexido) > AGENTE_VIVO_S {
                continue;
            }
            let conversa = conversas
                .entry(arquivo.clone())
                .or_insert_with(|| Conversa { aceita_subagente: true, ..Conversa::default() });
            let _ = transcricao::ler_o_novo(&arquivo, conversa);
            // O agente pode trabalhar noutra worktree: os caminhos dele saem relativos a ela.
            let raiz = if conversa.cwd.is_empty() { raiz.to_path_buf() } else { info_da_pasta(Path::new(&conversa.cwd)).0 };
            let raiz = raiz.as_path();
            agentes.push(AgenteAoVivo {
                agent_id: id.clone(),
                label: rotulo.clone(),
                phase: fase.clone(),
                worktree_root: raiz.to_string_lossy().to_string(),
                worktree_name: raiz.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default(),
                activity_secs_ago: Some(agora.saturating_sub(conversa.ultimo_momento.unwrap_or(mexido))),
                recent_actions: conversa.acoes.iter().rev().take(12).map(|a| acao_na_tela(a, raiz, agora)).collect(),
                edited_files: conversa
                    .arquivos
                    .iter()
                    .take(20)
                    .map(|(p, quando)| arquivo_na_tela(p, raiz, agora, *quando))
                    .collect(),
                last_text: conversa.ultima_fala.clone(),
            });
        }
        if agentes.is_empty() && agora.saturating_sub(jornal_mexido) > WORKFLOW_RECENTE_S {
            continue;
        }
        saida.push(WorkflowAoVivo {
            id: pasta.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default(),
            phase: jornal.iniciados.last().map(|(_, _, fase)| fase.clone()).unwrap_or_default(),
            agents_running: agentes,
            agents_done: jornal.terminados.len(),
            agents_failed: jornal.falhos.len(),
            activity_secs_ago: ultima.map(|u| agora.saturating_sub(u)),
        });
    }
    // A conversa de agente que parou há horas sai da memória.
    conversas.retain(|p, _| mexido_em(p).is_some_and(|m| agora.saturating_sub(m) < 2 * 3600));
    saida.sort_by_key(|w| w.activity_secs_ago.unwrap_or(u64::MAX));
    saida
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn o_jornal_diz_quais_agentes_ainda_estao_rodando() {
        let jornal = ler_jornal(
            r#"{"type":"launched"}
{"type":"started","key":"k1","agentId":"a1","label":"cenários da onda 31","phase":"Cenários"}
{"type":"result","key":"k1","agentId":"a1","toolsUsed":["Bash"],"result":"ok"}
{"type":"started","key":"k2","agentId":"a2","label":"31.1 teste","phase":"História 1"}
{"type":"started","key":"k3","agentId":"a3","label":"31.1 revisor","phase":"História 1"}
{"type":"failed","key":"k3","agentId":"a3"}
linha quebrada"#,
        );
        let abertos: Vec<&str> = jornal.em_aberto().iter().map(|(id, _, _)| id.as_str()).collect();
        assert_eq!(abertos, vec!["a2"]);
        assert_eq!((jornal.terminados.len(), jornal.falhos.len()), (1, 1));
        assert_eq!(jornal.iniciados.last().map(|(_, _, f)| f.as_str()), Some("História 1"));
    }

    #[test]
    fn acha_o_workflow_e_o_que_o_agente_esta_fazendo() {
        let base = std::env::temp_dir().join(format!("dual-track-workflow-{}", std::process::id()));
        let conversa = base.join("sessao.jsonl");
        let pasta = pasta_dos_workflows(&conversa).join("wf_teste");
        fs::create_dir_all(&pasta).unwrap();
        fs::write(&conversa, "").unwrap();
        fs::write(
            pasta.join("journal.jsonl"),
            "{\"type\":\"started\",\"agentId\":\"a1\",\"label\":\"cenários da onda 31\",\"phase\":\"Cenários\"}\n",
        )
        .unwrap();
        // A conversa do agente é toda de subagente (isSidechain), e mesmo assim conta. Ele
        // trabalha noutra worktree (/w2), e os caminhos saem relativos a ela.
        fs::write(
            pasta.join("agent-a1.jsonl"),
            "{\"type\":\"assistant\",\"isSidechain\":true,\"cwd\":\"/w2\",\"timestamp\":\"2026-11-13T12:00:00Z\",\"message\":{\"content\":[{\"type\":\"tool_use\",\"name\":\"Edit\",\"input\":{\"file_path\":\"/w2/docs/mapa.md\"}}]}}\n",
        )
        .unwrap();
        let agora = transcricao::segundos_do_iso("2026-11-13T12:01:00Z").unwrap();
        let lista = workflows_da_sessao(&conversa, Path::new("/w"), agora);
        assert_eq!(lista.len(), 1);
        assert_eq!(lista[0].id, "wf_teste");
        assert_eq!(lista[0].phase, "Cenários");
        let agente = &lista[0].agents_running[0];
        assert_eq!(agente.label, "cenários da onda 31");
        assert_eq!(agente.activity_secs_ago, Some(60));
        assert_eq!(agente.edited_files[0].path, "docs/mapa.md");
        assert!(agente.edited_files[0].inside_worktree);
        assert_eq!(agente.worktree_root, "/w2");
        fs::remove_dir_all(&base).ok();
    }

    #[test]
    fn le_do_jornal_so_o_que_entrou_desde_a_ultima_consulta() {
        // O jornal só cresce, e um workflow longo passa de 10 MB. Relido inteiro a cada 3 s
        // em toda sessão aberta, ocupava um núcleo da máquina. Aqui o pedaço já lido é trocado
        // por outro do mesmo tamanho: quem relê tudo muda de resposta, quem lê só o novo não.
        let base = std::env::temp_dir().join(format!("dual-track-jornal-{}", std::process::id()));
        let conversa = base.join("sessao.jsonl");
        let pasta = pasta_dos_workflows(&conversa).join("wf_longo");
        fs::create_dir_all(&pasta).unwrap();
        let comeco = "{\"type\":\"started\",\"agentId\":\"a1\",\"label\":\"31.1 teste\",\"phase\":\"História 1\"}\n";
        fs::write(pasta.join("journal.jsonl"), comeco).unwrap();
        fs::write(pasta.join("agent-a1.jsonl"), "").unwrap();
        let agora = crate::telemetry::agora();
        let rodando = |lista: &[WorkflowAoVivo]| lista[0].agents_running.iter().map(|a| a.agent_id.clone()).collect::<Vec<_>>();
        assert_eq!(rodando(&workflows_da_sessao(&conversa, Path::new("/w"), agora)), vec!["a1"]);

        fs::write(pasta.join("journal.jsonl"), comeco.replace("a1", "a9")).unwrap();
        assert_eq!(rodando(&workflows_da_sessao(&conversa, Path::new("/w"), agora)), vec!["a1"], "o jornal foi relido do começo");

        let mut arquivo = fs::OpenOptions::new().append(true).open(pasta.join("journal.jsonl")).unwrap();
        std::io::Write::write_all(&mut arquivo, b"{\"type\":\"result\",\"agentId\":\"a1\"}\n").unwrap();
        let lista = workflows_da_sessao(&conversa, Path::new("/w"), agora);
        assert!(rodando(&lista).is_empty(), "o resultado acrescentado no fim foi lido");
        assert_eq!(lista[0].agents_done, 1);
        fs::remove_dir_all(&base).ok();
    }
}
