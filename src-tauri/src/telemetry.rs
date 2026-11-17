//! A foto da worktree que o painel mostra: os arquivos mexidos, a onda do diário, as
//! histórias do mapa e a coluna de cada uma no Kanban. Nada aqui é fixo de uma onda: a onda
//! vem da pasta do diário, as histórias vêm do mapa, e os arquivos de cada história vêm do
//! git, entre o commit em que ela começou e o último que ela gravou.

use crate::diary::{self, Diario};
use crate::git;
use crate::models::{
    LiveModifiedFileEntry, LiveParsedScenario, LiveParsedTask, LiveStoryTelemetry, LiveWorktreeSnapshot,
};
use crate::story_map::{self, HistoriaDoMapa};
use crate::worktree_files::{entradas_de_arquivo, grupos_por_pasta};
use std::collections::{HashMap, HashSet};
use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

pub fn agora() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

/// Os trechos entre crases de uma tarefa do mapa (`lib/som.ts`, `PreferenciasScreen`).
pub fn trechos_da_tarefa(tarefa: &str) -> Vec<String> {
    tarefa
        .split('`')
        .enumerate()
        .filter(|(i, _)| i % 2 == 1)
        .map(|(_, t)| t.trim().to_lowercase())
        .filter(|t| t.len() >= 3)
        .collect()
}

/// Diz se um arquivo é o que o trecho da tarefa nomeia.
pub fn arquivo_casa(caminho: &str, trecho: &str) -> bool {
    let caminho = caminho.to_lowercase();
    if trecho.contains('/') || trecho.contains('.') {
        let sem_barra = trecho.trim_start_matches('/');
        if caminho.ends_with(sem_barra) || caminho.contains(&format!("/{}", sem_barra)) {
            return true;
        }
        // O teste do módulo também é da tarefa: `lib/x.ts` casa com `lib/x.test.ts`.
        sem_barra
            .rsplit_once('.')
            .map(|(raiz, ext)| {
                [".test.", ".spec."]
                    .iter()
                    .any(|meio| caminho.ends_with(&format!("{}{}{}", raiz, meio, ext)))
            })
            .unwrap_or(false)
    } else {
        let nome = caminho.rsplit('/').next().unwrap_or(&caminho);
        nome.contains(trecho)
    }
}

fn agente_da_fase(fase: &str) -> &'static str {
    match fase {
        "1" => "@TDD-Agent",
        "2" => "@Coder-Agent",
        "3" => "@Revisor-Agent",
        _ => "@Fixer-Agent",
    }
}

pub struct Contexto<'a> {
    pub diario: &'a Diario,
    pub arquivos: &'a [LiveModifiedFileEntry],
    pub arquivos_por_historia: HashMap<String, HashSet<String>>,
    pub pr: Option<(String, bool)>,
}

pub fn telemetria_da_historia(
    ctx: &Contexto,
    id: &str,
    do_mapa: Option<&HistoriaDoMapa>,
) -> LiveStoryTelemetry {
    let d = ctx.diario;
    let em_andamento = d
        .passo_em_andamento()
        .and_then(|p| diary::partes_do_passo(&p.nome).map(|partes| (p.nome.clone(), partes)))
        .filter(|(_, (historia, _, _))| historia == id);
    let feitas: Vec<bool> = ["1", "2", "3", "4"].iter().map(|f| d.fase_terminada(id, f)).collect();

    let (coluna, agente, passo) = if let Some((nome, (_, fase, _))) = &em_andamento {
        let coluna = match fase.as_str() {
            "1" => "TDD_RED",
            "2" => "CODING_GREEN",
            _ => "QA_REVIEW",
        };
        (coluna, format!("{} ({})", agente_da_fase(fase), nome), nome.clone())
    } else if d.historia_completa(id) {
        match &ctx.pr {
            Some((_, true)) => ("DONE", "Na main".to_string(), String::new()),
            Some((url, false)) => (
                "HUMAN_APPROVAL",
                format!("Aguardando você · PR {}", url.rsplit('/').next().map(|n| format!("#{}", n)).unwrap_or_default()),
                String::new(),
            ),
            None => ("HUMAN_APPROVAL", "Aguardando o PR da onda".to_string(), String::new()),
        }
    } else if feitas[2] || feitas[3] {
        ("QA_REVIEW", "Revisão feita, esperando o próximo passo".to_string(), String::new())
    } else if feitas[1] {
        ("QA_REVIEW", "Esperando a revisão".to_string(), String::new())
    } else if feitas[0] {
        ("CODING_GREEN", "Esperando a construção".to_string(), String::new())
    } else {
        ("BACKLOG", "Na fila".to_string(), String::new())
    };

    let verde = d.historia_verde(id);
    let do_diario = d.cenarios_da_historia(id);
    let cenarios: Vec<LiveParsedScenario> = if !do_diario.is_empty() {
        do_diario
            .iter()
            .enumerate()
            .map(|(i, c)| {
                let status = match c.estado.as_str() {
                    "sem-teste" => "MANUAL",
                    _ if verde => "PASSED",
                    "vermelho" => "FAILED",
                    "ja-passa" | "verde" => "PASSED",
                    _ => "PENDING",
                };
                // O diário guarda o nome do cenário; o Dado, Quando e Então vêm do mapa.
                let do_mapa = do_mapa.and_then(|h| h.cenarios.iter().find(|m| !m.nome.is_empty() && m.nome.trim() == c.cenario.trim()));
                let texto = do_mapa.map_or(c.cenario.as_str(), |m| m.texto.as_str());
                cenario(id, i, &c.cenario, texto, status, &c.motivo, c.testes.clone())
            })
            .collect()
    } else {
        do_mapa
            .map(|h| h.cenarios.iter().enumerate().map(|(i, c)| cenario(id, i, &c.nome, &c.texto, "PENDING", "", Vec::new())).collect())
            .unwrap_or_default()
    };

    let arquivos_da_historia = ctx.arquivos_por_historia.get(id);
    let tocados: Vec<LiveModifiedFileEntry> = ctx
        .arquivos
        .iter()
        .filter(|a| arquivos_da_historia.map(|s| s.contains(&a.path)).unwrap_or(false))
        .cloned()
        .collect();

    let mut ja_marcou_andamento = false;
    let tarefas: Vec<LiveParsedTask> = do_mapa
        .map(|h| h.tarefas.as_slice())
        .unwrap_or(&[])
        .iter()
        .enumerate()
        .map(|(i, (marcada, linha))| {
            let (camada, titulo) = match linha.split_once(':') {
                Some((c, t)) if c.len() <= 16 && !c.contains('`') => (c.trim().to_uppercase(), t.trim().to_string()),
                _ => ("TAREFA".to_string(), linha.clone()),
            };
            let trechos = trechos_da_tarefa(linha);
            let casados: Vec<LiveModifiedFileEntry> = tocados
                .iter()
                .filter(|a| trechos.iter().any(|t| arquivo_casa(&a.path, t)))
                .cloned()
                .collect();
            let status = if *marcada {
                "DONE"
            } else if em_andamento.is_some() && !ja_marcou_andamento {
                ja_marcou_andamento = true;
                "IN_PROGRESS"
            } else {
                "TODO"
            };
            LiveParsedTask {
                id: format!("t-{}-{}", id, i + 1),
                story_id: id.to_string(),
                layer: camada,
                title: titulo,
                checked_in_markdown: *marcada,
                status: status.to_string(),
                primary_file: casados.first().map(|a| a.path.clone()).unwrap_or_default(),
                matched_files: casados,
            }
        })
        .collect();

    LiveStoryTelemetry {
        story_id: id.to_string(),
        title: do_mapa.map(|h| h.titulo.clone()).unwrap_or_default(),
        card_code: do_mapa.map(|h| h.cartao.clone()).unwrap_or_default(),
        kanban_column: coluna.to_string(),
        active_step: passo,
        active_agent_label: agente,
        scenarios_passed: cenarios.iter().filter(|c| c.status == "PASSED").count(),
        scenarios_total: cenarios.len(),
        scenarios: cenarios,
        tasks: tarefas,
        touched_files: tocados,
    }
}

fn cenario(id: &str, i: usize, nome: &str, texto: &str, status: &str, motivo: &str, testes: Vec<String>) -> LiveParsedScenario {
    let (dado, quando, entao) = story_map::dividir_gherkin(texto);
    let curto: String = if nome.is_empty() { dado.chars().take(58).collect() } else { nome.to_string() };
    LiveParsedScenario {
        id: format!("gh-{}-{}", id, i + 1),
        title: format!("Cenário {}.{} · {}", id, i + 1, curto),
        given: dado,
        when: quando,
        then: entao,
        status: status.to_string(),
        reason: motivo.to_string(),
        tests: testes,
    }
}

/// Lê a worktree inteira, só lendo (git com `--no-optional-locks`, arquivos e diário).
pub fn foto_da_worktree(worktree: &Path) -> LiveWorktreeSnapshot {
    let agora = agora();
    let sujos = git::status(worktree);
    let base = git::branch_base(worktree);
    let commit_base = base.as_deref().and_then(|b| git::merge_base(worktree, "HEAD", b));
    let comitados = commit_base
        .as_deref()
        .map(|c| git::diff_name_status(worktree, c, "HEAD"))
        .unwrap_or_default();
    let arquivos = entradas_de_arquivo(worktree, &sujos, &comitados, agora);

    let mut foto = LiveWorktreeSnapshot {
        worktree_path: worktree.to_string_lossy().to_string(),
        branch: git::branch_atual(worktree),
        base_ref: match (&base, &commit_base) {
            (Some(b), Some(c)) => format!("{}@{}", b, &c[..c.len().min(7)]),
            _ => String::new(),
        },
        recent_commits: git::commits_recentes(worktree, 12),
        uncommitted_files: sujos.clone(),
        committed_files_vs_main: comitados,
        wave_id: String::new(),
        wave_title: String::new(),
        diary_dir: String::new(),
        active_workflow_step: String::new(),
        completed_workflow_steps: Vec::new(),
        story_steps_done: 0,
        story_steps_total: 0,
        pr_url: String::new(),
        pr_merged: false,
        active_file_path: arquivos.first().map(|a| a.path.clone()).unwrap_or_default(),
        active_file_seconds_ago: arquivos.first().map(|a| a.seconds_ago).unwrap_or(0),
        folder_groups: grupos_por_pasta(&arquivos),
        recent_modified_files: arquivos.clone(),
        stories_telemetry: Vec::new(),
    };

    let Some(diario) = diary::diario_ativo(worktree) else {
        return foto;
    };
    let mapa = story_map::ler_onda_do_disco(worktree, &diario.onda);
    let mut ids: Vec<String> = mapa.historias.iter().map(|h| h.id.clone()).collect();
    for id in diario.historias() {
        if !ids.contains(&id) {
            ids.push(id);
        }
    }

    let pr = diario.pr_do_fechamento().map(|(url, sha, numero)| {
        let entrou = base
            .as_deref()
            .map(|b| git::pr_entrou(worktree, numero.as_deref(), sha.as_deref(), b))
            .unwrap_or(false);
        (url, entrou)
    });

    let historia_ativa = diario
        .passo_em_andamento()
        .and_then(|p| diary::partes_do_passo(&p.nome))
        .map(|(h, _, _)| h);
    let mut arquivos_por_historia = HashMap::new();
    for id in &ids {
        let Some(inicio) = diario.inicio_da_historia(id) else {
            continue;
        };
        let ativa = historia_ativa.as_deref() == Some(id.as_str());
        let fim = if ativa {
            "HEAD".to_string()
        } else {
            diario.fim_da_historia(id).unwrap_or_else(|| "HEAD".to_string())
        };
        let mut caminhos: HashSet<String> = git::diff_name_status(worktree, &inicio, &fim)
            .into_iter()
            .map(|s| s.path)
            .collect();
        if ativa {
            caminhos.extend(sujos.iter().map(|s| s.path.clone()));
        }
        arquivos_por_historia.insert(id.clone(), caminhos);
    }

    let ctx = Contexto {
        diario: &diario,
        arquivos: &arquivos,
        arquivos_por_historia,
        pr: pr.clone(),
    };
    foto.stories_telemetry = ids
        .iter()
        .map(|id| telemetria_da_historia(&ctx, id, mapa.historias.iter().find(|h| &h.id == id)))
        .collect();
    // Os cartões do backlog da onda que ainda não têm cenários ficam na fila, com o que se sabe.
    foto.stories_telemetry.extend(mapa.fila.iter().map(|item| LiveStoryTelemetry {
        story_id: item.cartao.clone(),
        title: item.titulo.clone(),
        card_code: item.cartao.clone(),
        kanban_column: "BACKLOG".to_string(),
        active_step: String::new(),
        active_agent_label: "No backlog da onda, ainda sem cenários".to_string(),
        scenarios_passed: 0,
        scenarios_total: 0,
        scenarios: Vec::new(),
        tasks: Vec::new(),
        touched_files: Vec::new(),
    }));

    foto.wave_id = diario.onda.clone();
    foto.wave_title = if mapa.titulo.is_empty() {
        format!("Onda {}", diario.onda)
    } else {
        mapa.titulo.clone()
    };
    foto.diary_dir = diario.pasta.to_string_lossy().to_string();
    foto.active_workflow_step = diario
        .passo_em_andamento()
        .or_else(|| diario.ultimo_terminado())
        .map(|p| p.nome.clone())
        .unwrap_or_default();
    foto.completed_workflow_steps = diario.terminados_em_ordem();
    foto.story_steps_done = diario.passos_de_historia_terminados();
    foto.story_steps_total = ids.iter().map(|id| diario.fases_previstas(id)).sum();
    if let Some((url, entrou)) = pr {
        foto.pr_url = url;
        foto.pr_merged = entrou;
    }
    foto
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_tarefa_casa_com_o_arquivo_que_ela_nomeia_entre_crases() {
        let tarefa = "web: `lib/preferencias.ts`, puro, e o hook `usePreferencias`, em `/conta/preferencias`";
        let trechos = trechos_da_tarefa(tarefa);
        assert_eq!(trechos, vec!["lib/preferencias.ts", "usepreferencias", "/conta/preferencias"]);
        assert!(trechos.iter().any(|t| arquivo_casa("apps/web/src/lib/preferencias.ts", t)));
        assert!(trechos.iter().any(|t| arquivo_casa("apps/web/src/hooks/usePreferencias.ts", t)));
        assert!(trechos.iter().any(|t| arquivo_casa("apps/web/src/lib/preferencias.test.ts", t)));
        assert!(!trechos.iter().any(|t| arquivo_casa("apps/web/src/lib/som.ts", t)));
        assert!(!trechos.iter().any(|t| arquivo_casa("apps/web/src/lib/outras-preferencias.ts", t)));
    }
}
