//! Testes da resposta gravada na pergunta do quadro (história H16.4 do mapa, UC29, RN-22).

use super::*;
use std::fs;
use std::path::{Path, PathBuf};

const UMA: &str = "## 09/12/2026 · E2.4 · O atalho na busca\n\nA busca ganha um atalho?\n\n**Resposta sugerida.** sim.\n";
const OUTRA: &str = "## 09/12/2026 · E6.3 · O formato da data\n\nDia antes do mês?\n";
const HOJE: &str = "09/12/2026";

fn arquivo() -> String {
    format!("# Perguntas\n\n{UMA}\n{OUTRA}")
}

/// A seção como a janela a leu: o título e o corpo até a próxima seção.
fn secao(texto: &str) -> &str {
    texto
}

// O exemplo que a tela também lê (src/lib/perguntas.test.ts): a seção é a que ela guarda, e o
// arquivo depois da resposta é o que ela precisa ler com a E2.4 respondida.
const ANTES: &str = include_str!("../../src/lib/fixtures/perguntas-antes.md");
const SECAO: &str = include_str!("../../src/lib/fixtures/perguntas-secao.md");
const DEPOIS: &str = include_str!("../../src/lib/fixtures/perguntas-depois.md");

/// Regressão (revisão da H16.4): o separador de linha que o textarea deixa passar, o \r e o
/// caractere invisível do começo do arquivo (U+FEFF) faziam a resposta gravada não ser lida como
/// resposta pela tela, ou abrir um bloco de código que engolia a pergunta seguinte.
#[test]
fn a_resposta_gravada_e_a_que_a_tela_le() {
    let resposta = "sim, com Ctrl+K\u{2028}e com o menu\r\n## não é seção\n\u{FEFF}```\rfim";
    assert_eq!(responder_no_texto(ANTES, SECAO, resposta, HOJE).expect("responde"), DEPOIS);
}

/// Regressão (revisão da H16.4): a seção com um bloco de código que não fecha ia até o fim do
/// arquivo, e a resposta caía na pergunta seguinte; duas seções juntas e a resposta geral também
/// eram aceitas como uma pergunta.
#[test]
fn so_uma_pergunta_inteira_recebe_a_resposta() {
    let texto = "## 09/12/2026 · E1 · Uma\n\n```ts\nconst x = 1;\n\n## 09/12/2026 · E6.3 · Outra\n\nE agora?\n";
    assert!(responder_no_texto(texto, texto, "sim", HOJE).unwrap_err().contains("bloco de código"));
    let duas = format!("{UMA}\n{OUTRA}");
    assert!(responder_no_texto(&arquivo(), &duas, "sim", HOJE).unwrap_err().contains("uma pergunta"));
    let geral = "## Respostas do dono · 08/12/2026 · ficam as sugeridas\n\nFicam.\n";
    assert!(responder_no_texto(&format!("{geral}\n{UMA}"), geral, "sim", HOJE).unwrap_err().contains("uma pergunta"));
    // O bloco que fecha, com "## " dentro, é parte da pergunta.
    assert!(responder_no_texto(ANTES, SECAO, "sim", HOJE).is_ok());
}

/// Regressão (revisão da H16.4): o arquivo com CRLF era recusado como "a pergunta mudou", para
/// sempre; a resposta grande levava o arquivo a mais de 1 MB, e ele deixava de ser lido; os espaços
/// do fim da última linha da pergunta pulavam para depois da resposta; e o título que começa outro
/// título recusava a pergunta sem corpo.
#[test]
fn os_casos_de_borda_do_arquivo() {
    let crlf = arquivo().replace('\n', "\r\n");
    assert!(responder_no_texto(&crlf, UMA, "sim", HOJE).unwrap_err().contains("CRLF"));
    assert!(responder_no_texto(&arquivo(), UMA, &"x".repeat(1_100_000), HOJE).unwrap_err().contains("1 MB"));
    let com_espacos = "## 09/12/2026 · E1 · Uma\n\nlinha com quebra  \n";
    let novo = responder_no_texto(com_espacos, com_espacos, "sim", HOJE).expect("responde");
    assert_eq!(novo, "## 09/12/2026 · E1 · Uma\n\nlinha com quebra  \n\n**Resposta do dono (09/12/2026):** sim\n");
    let prefixo = "## 09/12/2026 · E1 · Uma\n## 09/12/2026 · E1 · Uma outra\n";
    let novo = responder_no_texto(prefixo, "## 09/12/2026 · E1 · Uma", "sim", HOJE).expect("responde");
    assert_eq!(novo, "## 09/12/2026 · E1 · Uma\n\n**Resposta do dono (09/12/2026):** sim\n\n## 09/12/2026 · E1 · Uma outra\n");
}

/// "a resposta vai para a pergunta" e "só a linha da resposta entra no arquivo".
#[test]
fn a_resposta_entra_no_fim_da_secao_e_o_resto_fica_igual() {
    let novo = responder_no_texto(&arquivo(), secao(UMA), "sim, com o atalho", HOJE).expect("responde");
    let esperado = format!("# Perguntas\n\n{}\n**Resposta do dono (09/12/2026):** sim, com o atalho\n\n{OUTRA}", UMA);
    assert_eq!(novo, esperado);

    // A última seção, sem a linha final, também ganha a resposta e a quebra de linha no fim.
    let sem_fim = arquivo().trim_end().to_string();
    let ultima = &sem_fim[sem_fim.find("## 09/12/2026 · E6.3").unwrap()..];
    let novo = responder_no_texto(&sem_fim, ultima, "dia antes", HOJE).expect("responde");
    assert!(novo.ends_with("Dia antes do mês?\n\n**Resposta do dono (09/12/2026):** dia antes\n"), "{novo:?}");
}

/// "a pergunta nova que o agente escreve enquanto isso continua no arquivo".
#[test]
fn a_pergunta_nova_do_agente_continua_no_arquivo() {
    let lida = arquivo();
    let ultima = &lida[lida.find("## 09/12/2026 · E6.3").unwrap()..];
    let agora = format!("{lida}\n## 09/12/2026 · E7.1 · A pergunta nova\n\nE agora?\n");
    let novo = responder_no_texto(&agora, ultima, "dia antes", HOJE).expect("responde");
    assert!(novo.contains("Dia antes do mês?\n\n**Resposta do dono (09/12/2026):** dia antes\n\n## 09/12/2026 · E7.1 · A pergunta nova\n\nE agora?\n"), "{novo:?}");
}

/// "a pergunta que mudou desde a leitura não recebe a resposta": o texto mudado, a seção que
/// ganhou uma linha no fim, a que sumiu e a que aparece duas vezes.
#[test]
fn a_pergunta_que_mudou_nao_recebe_a_resposta() {
    let mudada = arquivo().replace("A busca ganha um atalho?", "A busca ganha dois atalhos?");
    assert!(responder_no_texto(&mudada, UMA, "sim", HOJE).unwrap_err().contains("mudou"));
    let com_mais = arquivo().replace("**Resposta sugerida.** sim.\n", "**Resposta sugerida.** sim.\nE mais uma linha.\n");
    assert!(responder_no_texto(&com_mais, UMA, "sim", HOJE).unwrap_err().contains("mudou"));
    let ultima_com_mais = format!("{}Uma linha a mais.\n", arquivo());
    assert!(responder_no_texto(&ultima_com_mais, OUTRA, "sim", HOJE).unwrap_err().contains("mudou"));
    let duas = format!("{}\n{UMA}", arquivo());
    assert!(responder_no_texto(&duas, UMA, "sim", HOJE).unwrap_err().contains("mudou"));
    // Um pedaço do meio de uma linha não é a seção.
    let colada = arquivo().replace("# Perguntas\n\n", "# Perguntas\n\nx");
    assert!(responder_no_texto(&colada, UMA, "sim", HOJE).unwrap_err().contains("mudou"));
}

/// "a resposta não abre seção nem bloco de código"; "sem texto, nada é gravado"; a data fora do formato.
#[test]
fn a_resposta_nao_abre_secao_nem_bloco_e_precisa_de_texto() {
    let novo = responder_no_texto(&arquivo(), UMA, "  primeira\n## Outra\n```\n  ~~~ x\nfim  ", HOJE).expect("responde");
    assert!(novo.contains("**Resposta do dono (09/12/2026):** primeira\n\\## Outra\n\\```\n\\~~~ x\nfim\n\n## 09/12/2026 · E6.3"), "{novo:?}");
    assert_eq!(novo.lines().filter(|l| l.starts_with("## ")).count(), 2);
    let comeca = responder_no_texto(&arquivo(), UMA, "# título", HOJE).expect("responde");
    assert!(comeca.contains("**Resposta do dono (09/12/2026):** \\# título\n"), "{comeca:?}");
    assert!(responder_no_texto(&arquivo(), UMA, " \n ", HOJE).is_err());
    assert!(responder_no_texto(&arquivo(), UMA, "sim", "9/12/2026").is_err());
    assert!(responder_no_texto(&arquivo(), UMA, "sim", "2026-12-09").is_err());
    assert!(responder_no_texto(&arquivo(), "", "sim", HOJE).is_err(), "a seção vazia não é pergunta");
}

fn pasta(nome: &str) -> PathBuf {
    let base = std::env::temp_dir().join(format!("dual-track-responder-{}-{}", nome, std::process::id()));
    let _ = fs::remove_dir_all(&base);
    fs::create_dir_all(base.join("construcao/tarefas")).unwrap();
    fs::write(base.join("construcao/QUADRO.md"), "| ID | Tarefa | Depende de |\n|---|---|---|\n| E2.4 | A busca | nada |\n").unwrap();
    base.canonicalize().unwrap()
}

fn perguntas(raiz: &Path) -> PathBuf {
    raiz.join("construcao/perguntas.md")
}

/// A gravação no arquivo de perguntas ao lado do quadro que o painel lê, e só nele.
#[test]
fn grava_no_arquivo_de_perguntas_do_quadro() {
    let raiz = pasta("grava");
    fs::write(perguntas(&raiz), arquivo()).unwrap();
    responder_nas_raizes(std::slice::from_ref(&raiz), UMA, "sim", HOJE).expect("grava");
    assert!(fs::read_to_string(perguntas(&raiz)).unwrap().contains("**Resposta sugerida.** sim.\n\n**Resposta do dono (09/12/2026):** sim\n\n## "));

    // O arquivo que não é UTF-8 não é regravado, para não estragar o que não se leu.
    let mut bytes = arquivo().into_bytes();
    bytes.extend_from_slice(&[0xff, 0xfe, b'\n']);
    fs::write(perguntas(&raiz), &bytes).unwrap();
    assert!(responder_nas_raizes(std::slice::from_ref(&raiz), UMA, "sim", HOJE).is_err());
    assert_eq!(fs::read(perguntas(&raiz)).unwrap(), bytes);

    // O de mais de 1 MB também não.
    let grande = format!("{}{}", arquivo(), "x".repeat(1_100_000));
    fs::write(perguntas(&raiz), &grande).unwrap();
    assert!(responder_nas_raizes(std::slice::from_ref(&raiz), UMA, "sim", HOJE).is_err());
    assert_eq!(fs::read_to_string(perguntas(&raiz)).unwrap().len(), grande.len());

    // Sem arquivo de perguntas, ou sem quadro, nada é criado.
    fs::remove_file(perguntas(&raiz)).unwrap();
    assert!(responder_nas_raizes(std::slice::from_ref(&raiz), UMA, "sim", HOJE).is_err());
    assert!(!perguntas(&raiz).exists());
    assert!(responder_nas_raizes(&[raiz.join("construcao/tarefas")], UMA, "sim", HOJE).is_err());

    // A gravação não deixa arquivo a mais na pasta do quadro.
    fs::write(perguntas(&raiz), arquivo()).unwrap();
    responder_nas_raizes(std::slice::from_ref(&raiz), UMA, "sim", HOJE).expect("grava");
    let mut nomes: Vec<_> = fs::read_dir(raiz.join("construcao")).unwrap().flatten().map(|e| e.file_name().to_string_lossy().to_string()).collect();
    nomes.sort();
    assert_eq!(nomes, ["QUADRO.md", "perguntas.md", "tarefas"]);
    let _ = fs::remove_dir_all(&raiz);
}
