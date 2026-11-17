//! A conversa de uma sessão do Claude Code (`projects/<pasta>/<id>.jsonl`), lida aos pedaços.
//! A conversa de um dia de trabalho passa de 20 MB: cada leitura pega só o que foi acrescentado
//! desde a anterior. Na primeira, só os últimos 2 MB são lidos por inteiro; do começo saem só
//! os arquivos que a sessão escreveu e os PRs, que são poucas linhas.
//! O formato é interno do Claude Code. Linha que não se entende é ignorada, nunca vira erro.

use serde_json::Value;
use std::collections::VecDeque;
use std::fs::File;
use std::io::{Read, Seek, SeekFrom};
use std::path::Path;

const PRIMEIRA_LEITURA_MAXIMA: u64 = 2 * 1024 * 1024;
const ACOES_GUARDADAS: usize = 40;
const ARQUIVOS_GUARDADOS: usize = 60;
const FERRAMENTAS_QUE_ESCREVEM: [&str; 4] = ["Edit", "MultiEdit", "Write", "NotebookEdit"];
/// Só estas linhas interessam; as outras (pedidos à API, fotos do histórico) nem são lidas.
const TIPOS_LIDOS: [&str; 4] = ["\"ai-title\"", "\"last-prompt\"", "\"pr-link\"", "\"assistant\""];
const ESCRITAS: [&str; 4] = ["\"name\":\"Edit\"", "\"name\":\"MultiEdit\"", "\"name\":\"Write\"", "\"name\":\"NotebookEdit\""];

/// A linha do começo da conversa que ainda vale ler: a que escreveu um arquivo ou abriu um PR.
fn vale_no_comeco(texto: &str) -> bool {
    texto.contains("\"pr-link\"") || (texto.contains("\"tool_use\"") && ESCRITAS.iter().any(|e| texto.contains(e)))
}

#[derive(Debug, Clone, PartialEq)]
pub struct Acao {
    /// Segundos desde 1970.
    pub quando: Option<u64>,
    pub ferramenta: String,
    pub alvo: String,
    pub id: String,
    /// O resultado da ferramenta já voltou. Sem ele, a ação ainda está rodando (um teste
    /// longo, um comando que espera outro terminar).
    pub terminada: bool,
}

#[derive(Debug, Clone, Default)]
pub struct Conversa {
    pub deslocamento: u64,
    pub titulo: String,
    pub ultimo_pedido: String,
    pub ultima_fala: String,
    /// Da mais antiga para a mais recente.
    pub acoes: VecDeque<Acao>,
    /// Os arquivos que a sessão escreveu, do mais recente para o mais antigo.
    pub arquivos: Vec<(String, Option<u64>)>,
    pub prs: Vec<String>,
    /// A última resposta do modelo. A data do arquivo não serve: a sessão parada também
    /// grava linhas de controle de tempos em tempos.
    pub ultimo_momento: Option<u64>,
    /// A conversa de um agente de workflow é toda de subagente (`isSidechain`) e conta inteira.
    pub aceita_subagente: bool,
    /// A pasta em que o modelo está trabalhando, pela última resposta. Um agente de workflow
    /// pode trabalhar noutra worktree que não a da sessão.
    pub cwd: String,
}

/// "2026-11-13T12:48:53.348Z" em segundos desde 1970 (UTC).
pub fn segundos_do_iso(texto: &str) -> Option<u64> {
    let b = texto.as_bytes();
    if b.len() < 19 || b[4] != b'-' || b[7] != b'-' || b[10] != b'T' || b[13] != b':' || b[16] != b':' {
        return None;
    }
    let n = |i: usize, j: usize| texto.get(i..j).and_then(|s| s.parse::<i64>().ok());
    let (ano, mes, dia) = (n(0, 4)?, n(5, 7)?, n(8, 10)?);
    let (hora, minuto, segundo) = (n(11, 13)?, n(14, 16)?, n(17, 19)?);
    // Dias desde 1970 pelo calendário civil (o days_from_civil de Howard Hinnant).
    let y = if mes <= 2 { ano - 1 } else { ano };
    let era = (if y >= 0 { y } else { y - 399 }) / 400;
    let ano_da_era = y - era * 400;
    let dia_do_ano = (153 * ((mes + 9) % 12) + 2) / 5 + dia - 1;
    let dia_da_era = ano_da_era * 365 + ano_da_era / 4 - ano_da_era / 100 + dia_do_ano;
    let dias = era * 146_097 + dia_da_era - 719_468;
    u64::try_from(dias * 86_400 + hora * 3_600 + minuto * 60 + segundo).ok()
}

fn texto_curto(texto: &str, limite: usize) -> String {
    let uma_linha = texto.split_whitespace().collect::<Vec<_>>().join(" ");
    if uma_linha.chars().count() <= limite {
        return uma_linha;
    }
    let mut corte: String = uma_linha.chars().take(limite).collect();
    corte.push('…');
    corte
}

/// O que a ação mexeu ou pediu, numa linha: o arquivo, a primeira linha do comando, o padrão.
pub fn alvo_da_acao(ferramenta: &str, entrada: &Value) -> String {
    let campo = |nome: &str| entrada.get(nome).and_then(Value::as_str).unwrap_or("");
    let alvo = match ferramenta {
        "Edit" | "MultiEdit" | "Write" | "Read" => campo("file_path"),
        "NotebookEdit" => campo("notebook_path"),
        "Bash" => campo("command").lines().next().unwrap_or(""),
        "Grep" | "Glob" => campo("pattern"),
        "Agent" | "Task" => campo("description"),
        "Skill" => campo("skill"),
        "WebFetch" => campo("url"),
        "WebSearch" => campo("query"),
        _ => "",
    };
    texto_curto(alvo, 140)
}

fn registrar_arquivo(c: &mut Conversa, caminho: &str, quando: Option<u64>) {
    c.arquivos.retain(|(p, _)| p != caminho);
    c.arquivos.insert(0, (caminho.to_string(), quando));
    c.arquivos.truncate(ARQUIVOS_GUARDADOS);
}

/// Aplica uma linha da conversa. A linha de um subagente (`isSidechain`) não conta: vale a
/// conversa principal, que é a que a pessoa vê no terminal.
pub fn aplicar_linha(c: &mut Conversa, linha: &str) {
    let Ok(v) = serde_json::from_str::<Value>(linha) else { return };
    if !c.aceita_subagente && v.get("isSidechain").and_then(Value::as_bool) == Some(true) {
        return;
    }
    let quando = v.get("timestamp").and_then(Value::as_str).and_then(segundos_do_iso);
    let texto = |chave: &str| v.get(chave).and_then(Value::as_str);
    match texto("type").unwrap_or("") {
        "ai-title" => {
            if let Some(t) = texto("aiTitle") {
                c.titulo = texto_curto(t, 120);
            }
        }
        "last-prompt" => {
            if let Some(t) = texto("lastPrompt") {
                c.ultimo_pedido = texto_curto(t, 280);
            }
        }
        "pr-link" => {
            if let Some(url) = texto("prUrl") {
                if !c.prs.iter().any(|p| p == url) {
                    c.prs.push(url.to_string());
                }
            }
        }
        "assistant" => {
            c.ultimo_momento = quando.or(c.ultimo_momento);
            if let Some(pasta) = texto("cwd") {
                c.cwd = pasta.to_string();
            }
            let Some(blocos) = v.pointer("/message/content").and_then(Value::as_array) else { return };
            for bloco in blocos {
                match bloco.get("type").and_then(Value::as_str) {
                    Some("text") => {
                        let fala = bloco.get("text").and_then(Value::as_str).unwrap_or("");
                        if !fala.trim().is_empty() {
                            c.ultima_fala = texto_curto(fala, 280);
                        }
                    }
                    Some("tool_use") => {
                        let nome = bloco.get("name").and_then(Value::as_str).unwrap_or("").to_string();
                        let entrada = bloco.get("input").cloned().unwrap_or(Value::Null);
                        if FERRAMENTAS_QUE_ESCREVEM.contains(&nome.as_str()) {
                            let caminho = entrada.get("file_path").or_else(|| entrada.get("notebook_path"));
                            if let Some(p) = caminho.and_then(Value::as_str) {
                                registrar_arquivo(c, p, quando);
                            }
                        }
                        let alvo = alvo_da_acao(&nome, &entrada);
                        let id = bloco.get("id").and_then(Value::as_str).unwrap_or("").to_string();
                        c.acoes.push_back(Acao { quando, ferramenta: nome, alvo, id, terminada: false });
                        while c.acoes.len() > ACOES_GUARDADAS {
                            c.acoes.pop_front();
                        }
                    }
                    _ => {}
                }
            }
        }
        _ => {}
    }
}

/// A linha que traz resultados de ferramenta marca as ações deles como terminadas. Ela pode
/// ser enorme (a saída inteira de um comando), então só os ids são procurados, sem ler o JSON.
fn marcar_resultados(c: &mut Conversa, linha: &str) {
    const CHAVE: &str = "\"tool_use_id\":\"";
    let mut resto = linha;
    while let Some(i) = resto.find(CHAVE) {
        resto = &resto[i + CHAVE.len()..];
        let Some(fim) = resto.find('"') else { break };
        let id = &resto[..fim];
        if let Some(acao) = c.acoes.iter_mut().rev().find(|a| a.id == id) {
            acao.terminada = true;
        }
    }
}

/// Lê o que foi acrescentado à conversa desde a última leitura. A última linha sem quebra
/// ainda está sendo gravada e fica para a próxima vez.
pub fn ler_o_novo(caminho: &Path, c: &mut Conversa) -> std::io::Result<()> {
    ler_o_novo_com_limite(caminho, c, PRIMEIRA_LEITURA_MAXIMA)
}

/// Só o fim da conversa (os últimos `bytes`), lido de uma vez e sem guardar nada. A primeira
/// linha sai cortada e é ignorada. Serve para o passo atual de um subagente.
pub fn ler_o_fim(caminho: &Path, bytes: u64) -> Conversa {
    let tamanho = std::fs::metadata(caminho).map(|m| m.len()).unwrap_or(0);
    let mut c = Conversa { aceita_subagente: true, deslocamento: tamanho.saturating_sub(bytes), ..Conversa::default() };
    let _ = ler_o_novo(caminho, &mut c);
    c
}

fn ler_o_novo_com_limite(caminho: &Path, c: &mut Conversa, limite: u64) -> std::io::Result<()> {
    let mut arquivo = File::open(caminho)?;
    let tamanho = arquivo.metadata()?.len();
    if tamanho < c.deslocamento {
        *c = Conversa { aceita_subagente: c.aceita_subagente, ..Conversa::default() };
    }
    let inicio = c.deslocamento;
    if inicio >= tamanho {
        return Ok(());
    }
    // Na primeira leitura de uma conversa grande, o que vem antes do corte é lido por cima.
    let corte = if inicio == 0 && tamanho > limite { tamanho - limite } else { inicio };
    arquivo.seek(SeekFrom::Start(inicio))?;
    let mut bytes = Vec::with_capacity((tamanho - inicio) as usize);
    arquivo.take(tamanho - inicio).read_to_end(&mut bytes)?;
    let Some(ultima_quebra) = bytes.iter().rposition(|&b| b == b'\n') else { return Ok(()) };
    let mut posicao = inicio;
    for linha in bytes[..ultima_quebra].split(|&b| b == b'\n') {
        let antes_do_corte = posicao < corte;
        posicao += linha.len() as u64 + 1;
        let Ok(texto) = std::str::from_utf8(linha) else { continue };
        if texto.contains("\"tool_result\"") {
            marcar_resultados(c, texto);
            continue;
        }
        let interessa = if antes_do_corte { vale_no_comeco(texto) } else { TIPOS_LIDOS.iter().any(|t| texto.contains(t)) };
        if interessa {
            aplicar_linha(c, texto);
        }
    }
    c.deslocamento = inicio + ultima_quebra as u64 + 1;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    const EDITA: &str = r#"{"type":"assistant","timestamp":"2026-11-13T12:48:53.348Z","message":{"content":[{"type":"thinking","thinking":""},{"type":"tool_use","id":"toolu_edita","name":"Edit","input":{"file_path":"/w/apps/web/src/x.ts","old_string":"a","new_string":"b"}}]}}"#;
    const FALA: &str = r#"{"type":"assistant","timestamp":"2026-11-13T12:49:00Z","message":{"content":[{"type":"text","text":"Pronto.\n\nA tela   ficou assim."}]}}"#;

    #[test]
    fn le_a_data_da_conversa() {
        assert_eq!(segundos_do_iso("2026-11-13T12:48:53.348Z"), Some(1_794_574_133));
        assert_eq!(segundos_do_iso("1970-01-01T00:00:00Z"), Some(0));
        assert_eq!(segundos_do_iso("ontem"), None);
    }

    #[test]
    fn tira_titulo_pedido_acoes_arquivos_e_pr_da_conversa() {
        let mut c = Conversa::default();
        for linha in [
            r#"{"type":"ai-title","aiTitle":"Revisão de código completa"}"#,
            r#"{"type":"last-prompt","lastPrompt":"revise o código inteiro"}"#,
            EDITA,
            r#"{"type":"assistant","isSidechain":true,"message":{"content":[{"type":"tool_use","name":"Write","input":{"file_path":"/w/do-subagente.ts"}}]}}"#,
            r#"{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Bash","input":{"command":"pnpm test\necho fim","description":"Run tests"}}]}}"#,
            FALA,
            r#"{"type":"pr-link","prUrl":"https://github.com/o/r/pull/7","prNumber":7}"#,
            "{linha quebrada",
        ] {
            aplicar_linha(&mut c, linha);
        }
        assert_eq!(c.titulo, "Revisão de código completa");
        assert_eq!(c.ultimo_pedido, "revise o código inteiro");
        assert_eq!(c.ultima_fala, "Pronto. A tela ficou assim.");
        assert_eq!(c.arquivos, vec![("/w/apps/web/src/x.ts".to_string(), Some(1_794_574_133))]);
        marcar_resultados(&mut c, r#"{"type":"user","message":{"content":[{"type":"tool_result","tool_use_id":"toolu_edita","content":"ok"}]}}"#);
        let acoes: Vec<(&str, &str)> = c.acoes.iter().map(|a| (a.ferramenta.as_str(), a.alvo.as_str())).collect();
        assert_eq!(c.acoes.iter().map(|a| a.terminada).collect::<Vec<_>>(), vec![true, false], "o Bash ainda não voltou");
        assert_eq!(acoes, vec![("Edit", "/w/apps/web/src/x.ts"), ("Bash", "pnpm test")]);
        assert_eq!(c.prs, vec!["https://github.com/o/r/pull/7".to_string()]);
        assert_eq!(c.ultimo_momento, segundos_do_iso("2026-11-13T12:49:00Z"), "a última resposta do modelo");
    }

    #[test]
    fn le_so_o_que_foi_acrescentado_e_espera_a_linha_terminar() {
        let caminho = std::env::temp_dir().join(format!("dual-track-conversa-{}.jsonl", std::process::id()));
        let mut arquivo = File::create(&caminho).unwrap();
        write!(arquivo, "{}\n{}", r#"{"type":"ai-title","aiTitle":"Telas novas"}"#, &EDITA[..40]).unwrap();
        let mut c = Conversa::default();
        ler_o_novo(&caminho, &mut c).unwrap();
        assert_eq!(c.titulo, "Telas novas");
        assert!(c.acoes.is_empty(), "a linha pela metade ainda não conta");

        write!(arquivo, "{}\n{}\n", &EDITA[40..], FALA).unwrap();
        ler_o_novo(&caminho, &mut c).unwrap();
        assert_eq!(c.acoes.len(), 1);
        assert_eq!(c.ultima_fala, "Pronto. A tela ficou assim.");

        ler_o_novo(&caminho, &mut c).unwrap();
        assert_eq!(c.acoes.len(), 1, "a mesma linha não é lida duas vezes");
        std::fs::remove_file(&caminho).ok();
    }

    #[test]
    fn na_conversa_grande_o_comeco_so_entrega_os_arquivos_escritos_e_os_prs() {
        let caminho = std::env::temp_dir().join(format!("dual-track-conversa-grande-{}.jsonl", std::process::id()));
        let comeco = [
            r#"{"type":"ai-title","aiTitle":"Título antigo"}"#,
            EDITA,
            r#"{"type":"pr-link","prUrl":"https://github.com/o/r/pull/3"}"#,
            r#"{"type":"assistant","message":{"content":[{"type":"text","text":"fala antiga"}]}}"#,
        ];
        let fim = [r#"{"type":"ai-title","aiTitle":"Título de agora"}"#, FALA];
        let texto_do_fim = fim.join("\n") + "\n";
        std::fs::write(&caminho, comeco.join("\n") + "\n" + &texto_do_fim).unwrap();
        let mut c = Conversa::default();
        ler_o_novo_com_limite(&caminho, &mut c, texto_do_fim.len() as u64).unwrap();
        assert_eq!(c.titulo, "Título de agora");
        assert_eq!(c.ultima_fala, "Pronto. A tela ficou assim.");
        assert_eq!(c.arquivos.len(), 1, "o arquivo escrito no começo da conversa conta");
        assert_eq!(c.prs, vec!["https://github.com/o/r/pull/3".to_string()]);
        std::fs::remove_file(&caminho).ok();
    }
}
