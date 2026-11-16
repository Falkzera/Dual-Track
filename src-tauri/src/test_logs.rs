//! A leitura dos logs de teste (Playwright e Vitest) que os agentes deixam no scratchpad:
//! que casos rodaram, quais falharam e a linha que resume a execução.

use crate::models::TestExecutionSubItem;
use std::collections::HashSet;

fn projeto_entre_colchetes(texto: &str) -> String {
    texto
        .trim()
        .strip_prefix('[')
        .and_then(|r| r.split_once(']'))
        .map(|(p, _)| p.to_string())
        .unwrap_or_else(|| "e2e".to_string())
}

/// "[8/58]": o contador do relatório "line", que só aparece nas linhas de progresso.
fn eh_contador(texto: &str) -> bool {
    texto
        .strip_prefix('[')
        .and_then(|r| r.strip_suffix(']'))
        .and_then(|r| r.split_once('/'))
        .map(|(a, b)| !a.is_empty() && !b.is_empty() && a.chars().all(|c| c.is_ascii_digit()) && b.chars().all(|c| c.is_ascii_digit()))
        .unwrap_or(false)
}

/// Lê o relatório "line"/"list" do Playwright e o do Vitest. Um teste só é marcado como
/// falho quando o próprio log o lista entre as falhas ("  1) [projeto] › arquivo:linha ›"),
/// no mesmo projeto: o mesmo teste pode falhar no tema escuro e passar no claro.
pub fn casos_do_log(conteudo: &str) -> Vec<TestExecutionSubItem> {
    let mut falhos: HashSet<(String, String)> = HashSet::new();
    for linha in conteudo.lines() {
        let t = linha.trim_start();
        let Some((numero, resto)) = t.split_once(") ") else { continue };
        if numero.is_empty() || !numero.chars().all(|c| c.is_ascii_digit()) || !resto.contains('›') {
            continue;
        }
        let partes: Vec<&str> = resto.split('›').map(str::trim).collect();
        if partes.len() >= 2 {
            falhos.insert((projeto_entre_colchetes(partes[0]), partes[1].to_string()));
        }
    }
    let mut itens = Vec::new();
    for linha in conteudo.lines() {
        let t = linha.trim();
        let contador = t.split(']').next().map(|c| format!("{}]", c)).unwrap_or_default();
        // A lista de falhas que vem depois do placar ("    [escuro] › arquivo › título") não
        // tem contador e não é um caso a mais.
        if t.starts_with('[') && t.contains('›') && eh_contador(&contador) {
            let partes: Vec<&str> = t.split('›').map(|s| s.trim()).collect();
            if partes.len() < 3 {
                continue;
            }
            let primeiro = partes[0];
            let (indice, projeto) = match primeiro.find(']') {
                Some(fim) => {
                    let resto = primeiro[fim + 1..].trim();
                    let projeto = resto.strip_prefix('[').and_then(|r| r.strip_suffix(']')).unwrap_or("e2e");
                    (primeiro[..=fim].to_string(), projeto.to_string())
                }
                None => ("[•]".to_string(), "e2e".to_string()),
            };
            let local = partes[1].to_string();
            let falhou = falhos.contains(&(projeto.clone(), local.clone())) || t.contains('✘');
            itens.push(TestExecutionSubItem {
                index_label: indice,
                suite_or_project: projeto,
                file_path: local,
                title: partes[2..].join(" › "),
                status: if falhou { "FAILED" } else { "PASSED" }.to_string(),
            });
        } else if t.starts_with("Test Files") || t.starts_with("Tests ") || t.starts_with("Checked ") {
            itens.push(TestExecutionSubItem {
                index_label: "∑".to_string(),
                suite_or_project: "resumo".to_string(),
                file_path: String::new(),
                title: t.to_string(),
                status: if t.contains("failed") { "FAILED" } else { "PASSED" }.to_string(),
            });
        }
    }
    itens
}

fn codigo_de_saida(linha: &str) -> Option<i32> {
    let baixo = linha.to_lowercase();
    ["saida=", "saída=", "exit=", "exit code "].iter().find_map(|prefixo| {
        let resto = &baixo[baixo.find(prefixo)? + prefixo.len()..];
        let numero: String = resto.chars().take_while(|c| c.is_ascii_digit()).collect();
        numero.parse().ok()
    })
}

/// A linha que resume o log e se ela diz que falhou. Procura nas últimas linhas o código de
/// saída que o agente ecoa ("saida=0") ou o resumo do Vitest/Playwright ("2 passed (1.2m)").
/// Sem nenhum dos dois, não há resumo, e o log não é dado como aprovado.
pub fn resumo_do_log(conteudo: &str) -> Option<(String, bool)> {
    let ultimas: Vec<&str> = conteudo.lines().rev().take(8).map(str::trim).collect();
    if let Some((linha, codigo)) = ultimas.iter().find_map(|l| codigo_de_saida(l).map(|c| (*l, c))) {
        return Some((linha.to_string(), codigo != 0));
    }
    // O placar do Playwright vem em linhas separadas ("1 failed" e depois "497 passed"):
    // olhar só a última linha escondia a falha.
    let eh_placar = |l: &str| {
        let numero_na_frente = l
            .split_whitespace()
            .next()
            .map(|p| !p.is_empty() && p.chars().all(|c| c.is_ascii_digit()))
            .unwrap_or(false);
        (numero_na_frente && ["passed", "failed", "flaky", "skipped"].iter().any(|k| l.contains(k)))
            || l.starts_with("Tests ")
            || l.starts_with("Test Files")
    };
    let placar: Vec<&str> = ultimas.iter().rev().copied().filter(|l| eh_placar(l)).collect();
    if placar.is_empty() {
        return None;
    }
    let falhou = placar.iter().any(|l| l.contains("failed") || l.contains("FAIL"));
    Some((placar.join(" · "), falhou))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn so_o_teste_listado_entre_as_falhas_fica_falho() {
        let log = "[1/4] [claro] › e2e/fim.spec.ts:10:1 › dado a rodada, então a medalha\n[2/4] [escuro] › e2e/fim.spec.ts:53:1 › dado terminei, então conta\n[3/4] [claro] › e2e/fim.spec.ts:53:1 › dado terminei, então conta\n[4/4] [claro] › e2e/x.spec.ts:5:1 › dado y\n  1) [escuro] › e2e/fim.spec.ts:53:1 › dado terminei, então conta\n  1 failed\n    [escuro] › e2e/fim.spec.ts:53:1 › dado terminei, então conta\n  3 passed (1.2m)";
        let casos = casos_do_log(log);
        let estados: Vec<_> = casos.iter().map(|c| (c.suite_or_project.as_str(), c.status.as_str())).collect();
        // Só o escuro falhou; o mesmo teste no claro passou; a lista depois do placar não conta.
        assert_eq!(estados, vec![("claro", "PASSED"), ("escuro", "FAILED"), ("claro", "PASSED"), ("claro", "PASSED")]);
    }

    #[test]
    fn o_resumo_do_log_vem_do_codigo_de_saida_ou_do_placar_e_sem_ele_nao_aprova() {
        assert_eq!(resumo_do_log("✓ built in 695ms\n  dist/sw.js\nsaida=0"), Some(("saida=0".to_string(), false)));
        assert_eq!(resumo_do_log("x\n[ELIFECYCLE] Command failed with exit code 1.").map(|r| r.1), Some(true));
        assert_eq!(
            resumo_do_log("  1 failed\n  497 passed (6.3m)"),
            Some(("1 failed · 497 passed (6.3m)".to_string(), true))
        );
        assert_eq!(resumo_do_log("  58 passed (1.4m)").map(|r| r.1), Some(false));
        assert_eq!(resumo_do_log("Test Files  1 failed (1)\n").map(|r| r.1), Some(true));
        assert_eq!(resumo_do_log("compilando...\nainda rodando"), None);
    }
}
