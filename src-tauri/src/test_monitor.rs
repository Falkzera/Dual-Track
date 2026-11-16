//! A fila de testes: as VMs e os contêineres do OrbStack, os testes rodando agora nesta
//! worktree, os logs que o Claude Code deixou no scratchpad dela e os comandos e cenários
//! que o diário da onda registrou.

use crate::diary::{self, Diario};
use crate::models::{
    OrbStackAndTestsSnapshot, OrbStackContainerInfo, OrbStackVmInfo, TestExecutionSubItem,
    TestQueueRunItem,
};
use crate::telemetry::agora;
use crate::test_logs::{casos_do_log, resumo_do_log};
use std::fs;
use std::os::unix::fs::MetadataExt;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::UNIX_EPOCH;

const RUNNERS: [&str; 7] = ["playwright", "vitest", "jest", "pytest", "cargo test", "go test", "mocha"];

pub fn idade_curta(segundos: u64) -> String {
    match segundos {
        s if s < 10 => "agora".to_string(),
        s if s < 60 => format!("há {}s", s),
        s if s < 3600 => format!("há {}m", s / 60),
        s if s < 86_400 => format!("há {}h", s / 3600),
        s => format!("há {}d", s / 86_400),
    }
}

/// Diz se um processo de teste é desta worktree: a linha de comando dele cita o caminho da
/// worktree, e nenhuma outra worktree mais específica (aninhada nela) reclama o processo.
/// Antes bastava o comando conter "playwright" ou "vitrine", e o Playwright de outra
/// worktree aparecia como "Execução ao vivo" da onda que já tinha terminado.
pub fn processo_eh_da_worktree(comando: &str, alvo: &str, todas: &[String]) -> bool {
    let com_barra = |p: &str| format!("{}/", p.trim_end_matches('/'));
    let alvo = com_barra(alvo);
    if !comando.contains(&alvo) {
        return false;
    }
    !todas.iter().any(|outra| {
        let outra = com_barra(outra);
        outra.len() > alvo.len() && outra.starts_with(&alvo) && comando.contains(&outra)
    })
}

/// Onde o Claude Code guarda o scratchpad das sessões abertas nessa pasta.
pub fn pasta_do_scratchpad(worktree: &Path, uid: u32) -> PathBuf {
    let nome: String = worktree
        .to_string_lossy()
        .chars()
        .map(|c| if c == '/' || c == '.' { '-' } else { c })
        .collect();
    PathBuf::from(format!("/private/tmp/claude-{}", uid)).join(nome)
}

fn mtime(caminho: &Path) -> u64 {
    fs::metadata(caminho)
        .ok()
        .and_then(|m| m.modified().ok())
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

fn vms_do_orbstack() -> Vec<OrbStackVmInfo> {
    let orb = if Path::new("/opt/homebrew/bin/orb").exists() { "/opt/homebrew/bin/orb" } else { "orb" };
    let Ok(saida) = Command::new(orb).arg("list").output() else {
        return Vec::new();
    };
    let texto = String::from_utf8_lossy(&saida.stdout);
    let mut vms = Vec::new();
    for linha in texto.lines().skip(2) {
        let colunas: Vec<&str> = linha.split_whitespace().collect();
        if colunas.len() < 7 {
            continue;
        }
        let nome = colunas[0].to_string();
        let estado = colunas[1].to_string();
        let mut processos = Vec::new();
        if estado == "running" {
            if let Ok(ps) = Command::new(orb).args(["-m", &nome, "exec", "ps", "-eo", "pid,pcpu,etime,args"]).output() {
                for p in String::from_utf8_lossy(&ps.stdout).lines().skip(1) {
                    let p = p.trim();
                    let interessa = ["Runner.Listener", "RunnerService", "playwright", "vitest", "pnpm", "postgres", "dockerd"]
                        .iter()
                        .any(|k| p.contains(k));
                    if interessa && !p.contains("ps -eo") {
                        processos.push(p.to_string());
                    }
                }
            }
        }
        vms.push(OrbStackVmInfo {
            name: nome,
            state: estado,
            distro: format!("{} {}", colunas[2], colunas[3]),
            arch: colunas[4].to_string(),
            size: format!("{} {}", colunas[5], colunas[6]),
            ip: colunas.get(7).copied().unwrap_or("-").to_string(),
            active_processes: processos,
        });
    }
    vms
}

fn conteineres() -> Vec<OrbStackContainerInfo> {
    let docker = if Path::new("/usr/local/bin/docker").exists() { "/usr/local/bin/docker" } else { "docker" };
    let Ok(saida) = Command::new(docker).args(["ps", "--format", "{{.ID}}|{{.Names}}|{{.Image}}|{{.Status}}"]).output() else {
        return Vec::new();
    };
    String::from_utf8_lossy(&saida.stdout)
        .lines()
        .filter_map(|l| {
            let p: Vec<&str> = l.split('|').collect();
            (p.len() >= 4).then(|| OrbStackContainerInfo {
                id: p[0].to_string(),
                name: p[1].to_string(),
                image: p[2].to_string(),
                status: p[3].to_string(),
            })
        })
        .collect()
}

fn processos_de_teste(worktree: &Path, todas: &[String]) -> Vec<String> {
    let Ok(saida) = Command::new("ps").args(["-eo", "pid,pcpu,etime,command"]).output() else {
        return Vec::new();
    };
    let alvo = worktree.to_string_lossy().to_string();
    String::from_utf8_lossy(&saida.stdout)
        .lines()
        .skip(1)
        .map(|l| l.trim().to_string())
        .filter(|l| RUNNERS.iter().any(|r| l.contains(r)))
        .filter(|l| processo_eh_da_worktree(l, &alvo, todas))
        .collect()
}

fn itens_do_scratchpad(worktree: &Path, agora: u64) -> Vec<TestQueueRunItem> {
    let uid = fs::metadata(std::env::var("HOME").unwrap_or_default()).map(|m| m.uid()).unwrap_or(501);
    let base = pasta_do_scratchpad(worktree, uid);
    let mut logs: Vec<(u64, PathBuf)> = Vec::new();
    for sessao in fs::read_dir(&base).into_iter().flatten().flatten() {
        for entrada in fs::read_dir(sessao.path().join("scratchpad")).into_iter().flatten().flatten() {
            let nome = entrada.file_name().to_string_lossy().to_string();
            let eh_log = nome.ends_with(".txt") || nome.ends_with(".log");
            let interessa = ["e2e", "verif", "test", "typecheck", "vermelho", "vitrine"].iter().any(|k| nome.contains(k));
            if entrada.path().is_file() && eh_log && interessa {
                logs.push((mtime(&entrada.path()), entrada.path()));
            }
        }
    }
    logs.sort_by(|a, b| b.0.cmp(&a.0));
    logs.into_iter()
        .take(10)
        .filter_map(|(quando, caminho)| {
            let conteudo = fs::read_to_string(&caminho).ok().filter(|c| !c.trim().is_empty())?;
            let nome = caminho.file_name()?.to_string_lossy().to_string();
            let idade = agora.saturating_sub(quando);
            let casos = casos_do_log(&conteudo);
            let resumo = resumo_do_log(&conteudo);
            let status = match &resumo {
                Some((_, true)) => "FAILED",
                Some((_, false)) => "PASSED",
                None if idade < 45 => "RUNNING",
                None if casos.iter().any(|c| c.status == "FAILED") => "FAILED",
                None => "UNKNOWN",
            };
            let resumo = resumo.map(|(linha, _)| linha);
            Some(TestQueueRunItem {
                id: format!("scratch-{}", nome),
                title: format!("Log de execução ({}) · {} casos", nome, casos.len()),
                command: format!("Scratchpad: {}", caminho.to_string_lossy()),
                source_step: "Scratchpad do Claude Code".to_string(),
                status: status.to_string(),
                summary_badge: resumo.unwrap_or_else(|| "sem resumo no fim do log".to_string()),
                age_label: idade_curta(idade),
                raw_output: conteudo.lines().take(300).collect::<Vec<_>>().join("\n"),
                sub_tests: casos,
            })
        })
        .collect()
}

fn itens_do_diario(diario: &Diario, agora: u64) -> Vec<TestQueueRunItem> {
    let mut passos: Vec<_> = diario.passos.values().filter(|p| p.resultado.is_some()).collect();
    passos.sort_by(|a, b| b.resultado_mtime.cmp(&a.resultado_mtime));
    let mut itens = Vec::new();
    for passo in passos {
        let resultado = passo.resultado.as_ref().unwrap();
        let idade = idade_curta(agora.saturating_sub(passo.resultado_mtime));
        if let Some(comandos) = resultado.get("comandos").and_then(|c| c.as_array()) {
            for (i, c) in comandos.iter().enumerate() {
                let comando = c.get("comando").and_then(|v| v.as_str()).unwrap_or("comando");
                let saida = c.get("resultado").and_then(|v| v.as_str()).unwrap_or("");
                let baixo = saida.to_lowercase();
                let falhou = (baixo.contains("failed") || baixo.contains("fail ")) && !baixo.contains("consertado");
                let status = if falhou { "FAILED" } else { "PASSED" };
                itens.push(TestQueueRunItem {
                    id: format!("diario-{}-cmd-{}", passo.nome, i),
                    title: comando.chars().take(92).collect(),
                    command: comando.to_string(),
                    source_step: passo.nome.clone(),
                    status: status.to_string(),
                    summary_badge: saida.chars().take(48).collect(),
                    age_label: idade.clone(),
                    raw_output: format!("Passo: {}\n$ {}\n\n{}", passo.nome, comando, saida),
                    sub_tests: vec![TestExecutionSubItem {
                        index_label: "$".to_string(),
                        suite_or_project: passo.nome.clone(),
                        file_path: String::new(),
                        title: saida.to_string(),
                        status: status.to_string(),
                    }],
                });
            }
        }
        if let Some(cenarios) = resultado.get("cenarios").and_then(|c| c.as_array()) {
            // A matriz da fase vermelha: o estado de cada cenário quando o teste foi escrito.
            // Antes todos apareciam como aprovados, inclusive os 54 vermelhos da onda 30.
            let mut vermelhos = 0;
            let mut ja_passam = 0;
            let mut sem_teste = 0;
            let casos: Vec<TestExecutionSubItem> = cenarios
                .iter()
                .enumerate()
                .map(|(i, c)| {
                    let estado = c.get("estado").and_then(|v| v.as_str()).unwrap_or("");
                    let status = match estado {
                        "vermelho" => {
                            vermelhos += 1;
                            "FAILED"
                        }
                        "sem-teste" => {
                            sem_teste += 1;
                            "SKIPPED"
                        }
                        _ => {
                            ja_passam += 1;
                            "PASSED"
                        }
                    };
                    TestExecutionSubItem {
                        index_label: format!("#{}", i + 1),
                        suite_or_project: estado.to_string(),
                        file_path: passo.nome.clone(),
                        title: format!(
                            "{} · {}",
                            c.get("cenario").and_then(|v| v.as_str()).unwrap_or("Cenário"),
                            c.get("motivo").and_then(|v| v.as_str()).unwrap_or("")
                        ),
                        status: status.to_string(),
                    }
                })
                .collect();
            if !casos.is_empty() {
                itens.push(TestQueueRunItem {
                    id: format!("diario-{}-cenarios", passo.nome),
                    title: format!("Matriz TDD da fase vermelha ({}) · {} cenários", passo.nome, casos.len()),
                    command: format!("{}/{}.json", diario.pasta.to_string_lossy(), passo.nome),
                    source_step: passo.nome.clone(),
                    status: "PASSED".to_string(),
                    summary_badge: format!("{} vermelhos, {} já passam, {} sem teste", vermelhos, ja_passam, sem_teste),
                    age_label: idade.clone(),
                    raw_output: serde_json::to_string_pretty(resultado).unwrap_or_default().lines().take(250).collect::<Vec<_>>().join("\n"),
                    sub_tests: casos,
                });
            }
        }
    }
    itens
}

pub fn fila_de_testes(worktree: &Path, todas_worktrees: &[String]) -> OrbStackAndTestsSnapshot {
    let agora = agora();
    let diario = diary::diario_ativo(worktree);
    let em_andamento = diario.as_ref().and_then(|d| d.passo_em_andamento()).map(|p| p.nome.clone());
    let processos = processos_de_teste(worktree, todas_worktrees);

    let mut fila = Vec::new();
    if !processos.is_empty() || em_andamento.is_some() {
        let passo = em_andamento.clone().unwrap_or_else(|| "fora do workflow".to_string());
        fila.push(TestQueueRunItem {
            id: format!("ao-vivo-{}", passo),
            title: if processos.is_empty() {
                format!("Passo em andamento: {}", passo)
            } else {
                format!("Execução ao vivo ({}) · {} processo(s) de teste", passo, processos.len())
            },
            command: format!("Workflow → passo {}", passo),
            source_step: format!("{} · AO VIVO", passo),
            status: "RUNNING".to_string(),
            summary_badge: "Rodando agora...".to_string(),
            age_label: "agora".to_string(),
            raw_output: if processos.is_empty() {
                format!("O agente está no passo {} e nenhum processo de teste desta worktree está rodando agora.", passo)
            } else {
                processos.join("\n\n")
            },
            sub_tests: processos
                .iter()
                .enumerate()
                .map(|(i, p)| TestExecutionSubItem {
                    index_label: format!("#{}", i + 1),
                    suite_or_project: "processo".to_string(),
                    file_path: String::new(),
                    title: p.chars().take(140).collect(),
                    status: "RUNNING".to_string(),
                })
                .collect(),
        });
    }
    fila.extend(itens_do_scratchpad(worktree, agora));
    if let Some(d) = &diario {
        fila.extend(itens_do_diario(d, agora));
    }

    OrbStackAndTestsSnapshot {
        active_step: em_andamento.unwrap_or_default(),
        is_running_tests_now: !processos.is_empty(),
        vms: vms_do_orbstack(),
        containers: conteineres(),
        live_processes: processos,
        test_queue: fila,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn o_processo_de_outra_worktree_nao_conta_como_desta() {
        let todas = vec![
            "/r/falcao-questoes-v2".to_string(),
            "/r/falcao-questoes-v2/.claude/worktrees/sessao-tatil".to_string(),
            "/r/falcao-questoes-v2/.claude/worktrees/revisao-de-codigo".to_string(),
        ];
        let playwright = "71272 3.0 03:05 node /r/falcao-questoes-v2/.claude/worktrees/revisao-de-codigo/apps/web/node_modules/.bin/../@playwright/test/cli.js test";
        assert!(!processo_eh_da_worktree(playwright, &todas[1], &todas));
        assert!(processo_eh_da_worktree(playwright, &todas[2], &todas));
        // Da worktree principal só conta o que não é de uma worktree aninhada nela.
        assert!(!processo_eh_da_worktree(playwright, &todas[0], &todas));
        assert!(processo_eh_da_worktree("node /r/falcao-questoes-v2/node_modules/vitest/x.js", &todas[0], &todas));
        assert!(!processo_eh_da_worktree("node /r/falcao-questoes-v2-e2e/node_modules/vitest", &todas[0], &todas));
    }

    #[test]
    fn pasta_do_scratchpad_segue_o_caminho_da_worktree() {
        let pasta = pasta_do_scratchpad(Path::new("/Users/voce/Projects/falcao-questoes-v2/.claude/worktrees/sessao-tatil"), 501);
        assert_eq!(
            pasta,
            PathBuf::from("/private/tmp/claude-501/-Users-voce-Projects-falcao-questoes-v2--claude-worktrees-sessao-tatil")
        );
    }
}
