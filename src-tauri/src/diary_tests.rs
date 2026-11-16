//! Testes do diário do workflow (em arquivo à parte para o diary.rs caber em 400 linhas).

use super::*;
use std::time::{Duration, SystemTime};

pub fn pasta_temporaria(nome: &str) -> PathBuf {
    let pasta = std::env::temp_dir().join(format!(
        "dual-track-teste-{}-{}-{}",
        nome,
        std::process::id(),
        SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_nanos()
    ));
    fs::create_dir_all(&pasta).unwrap();
    pasta
}

pub fn grava(pasta: &Path, arquivo: &str, conteudo: &str, segundos: u64) {
    let caminho = pasta.join(arquivo);
    fs::write(&caminho, conteudo).unwrap();
    let quando = UNIX_EPOCH + Duration::from_secs(1_800_000_000 + segundos);
    fs::File::options()
        .write(true)
        .open(&caminho)
        .unwrap()
        .set_modified(quando)
        .unwrap();
}

#[test]
fn o_passo_em_andamento_e_o_ultimo_que_comecou_e_a_onda_fechada_nao_tem_nenhum() {
    let raiz = pasta_temporaria("diario");
    let pasta = raiz.join("coverage/onda-31");
    fs::create_dir_all(&pasta).unwrap();
    grava(&pasta, "31.1-1-teste.inicio", "aaa111", 1);
    grava(&pasta, "31.1-1-teste.json", r#"{"shaDepois":"bbb222","cenarios":[{"cenario":"Dado x, então y","estado":"vermelho","motivo":"m","testes":["t"]}]}"#, 2);
    grava(&pasta, "31.1-2-construcao.inicio", "bbb222", 3);

    let diario = diario_ativo(&raiz).expect("diário");
    assert_eq!(diario.onda, "31");
    assert_eq!(diario.passo_em_andamento().unwrap().nome, "31.1-2-construcao");
    assert_eq!(diario.historias(), vec!["31.1"]);
    assert_eq!(diario.inicio_da_historia("31.1").as_deref(), Some("aaa111"));
    assert_eq!(diario.fim_da_historia("31.1").as_deref(), Some("bbb222"));
    assert_eq!(diario.cenarios_da_historia("31.1")[0].estado, "vermelho");
    assert!(!diario.historia_verde("31.1"));

    // "final" termina antes de "fechamento": a ordem que vale é a do tempo, não a do nome.
    grava(&pasta, "31.1-2-construcao.json", r#"{"verde":true,"shaDepois":"ccc333"}"#, 4);
    grava(&pasta, "final.inicio", "ccc333", 5);
    grava(&pasta, "final.json", r#"{"verifyPassou":true}"#, 6);
    grava(&pasta, "fechamento.inicio", "ccc333", 7);
    grava(&pasta, "fechamento.json", r#"{"prUrl":"https://x/pull/9","shaDepois":"ddd444"}"#, 8);
    let diario = ler_diario(&pasta).unwrap();
    assert!(diario.passo_em_andamento().is_none());
    assert_eq!(diario.ultimo_terminado().unwrap().nome, "fechamento");
    assert!(diario.historia_verde("31.1"));
    assert_eq!(diario.passos_de_historia_terminados(), 2);
    assert_eq!(diario.pr_do_fechamento().unwrap().0, "https://x/pull/9");
    assert_eq!(diario.pr_do_fechamento().unwrap().2.as_deref(), Some("9"));
    fs::remove_dir_all(&raiz).ok();
}

#[test]
fn o_conserto_pulado_e_o_conserto_repetido_contam_certo() {
    let raiz = pasta_temporaria("retentativa");
    let pasta = raiz.join("coverage/onda-32");
    fs::create_dir_all(&pasta).unwrap();
    // 32.1: a revisão não achou nada e o workflow pulou o conserto; a 32.2 começou depois.
    grava(&pasta, "32.1-1-teste.inicio", "a1", 1);
    grava(&pasta, "32.1-1-teste.json", r#"{"cenarios":[{"cenario":"Dado x, então y","estado":"vermelho"}]}"#, 2);
    grava(&pasta, "32.1-2-construcao.inicio", "a2", 3);
    grava(&pasta, "32.1-2-construcao.json", r#"{"verde":true,"shaDepois":"a3"}"#, 4);
    grava(&pasta, "32.1-3-revisao.inicio", "a3", 5);
    grava(&pasta, "32.1-3-revisao.json", r#"{"verificacaoPassou":true,"achados":[]}"#, 6);
    // 32.2: o primeiro conserto ficou vermelho e o segundo, verde.
    grava(&pasta, "32.2-1-teste.inicio", "b1", 7);
    grava(&pasta, "32.2-1-teste.json", r#"{"cenarios":[]}"#, 8);
    grava(&pasta, "32.2-2-construcao.inicio", "b2", 9);
    grava(&pasta, "32.2-2-construcao.json", r#"{"verde":true,"shaDepois":"b3"}"#, 10);
    grava(&pasta, "32.2-3-revisao.inicio", "b3", 11);
    grava(&pasta, "32.2-3-revisao.json", r#"{"verificacaoPassou":false,"achados":[{"gravidade":"alta"}]}"#, 12);
    grava(&pasta, "32.2-4-conserto.inicio", "b4", 13);
    grava(&pasta, "32.2-4-conserto.json", r#"{"verde":false,"shaDepois":"b5"}"#, 14);
    grava(&pasta, "32.2-4-conserto-2.inicio", "b5", 15);
    grava(&pasta, "32.2-4-conserto-2.json", r#"{"verde":true,"shaDepois":"b6"}"#, 16);

    let d = ler_diario(&pasta).unwrap();
    assert!(d.historia_completa("32.1"), "conserto pulado conta como terminado");
    assert_eq!(d.fases_previstas("32.1"), 3);
    assert_eq!(d.nome_do_passo("32.2", "4").as_deref(), Some("32.2-4-conserto-2"));
    assert!(d.historia_verde("32.2"), "vale o conserto mais recente");
    assert_eq!(d.fim_da_historia("32.2").as_deref(), Some("b6"));
    assert!(d.historia_completa("32.2"));
    assert_eq!(d.passos_de_historia_terminados(), 7, "3 fases da 32.1 e 4 da 32.2, sem contar a repetição");
    fs::remove_dir_all(&raiz).ok();
}

#[test]
fn os_passos_das_ondas_31_a_35_cenarios_continuacao_e_revisor_de_seguranca() {
    let raiz = pasta_temporaria("ondas-31-35");
    let pasta = raiz.join("coverage/onda-31");
    fs::create_dir_all(&pasta).unwrap();
    // A onda começa escrevendo os cenários no mapa: é um passo da onda, não de uma história.
    grava(&pasta, "cenarios.inicio", "s0", 1);
    let d = ler_diario(&pasta).unwrap();
    assert_eq!(d.passo_em_andamento().unwrap().nome, "cenarios");
    assert!(d.historias().is_empty());

    grava(&pasta, "cenarios.json", r#"{"shaDepois":"s1","secoes":[]}"#, 2);
    // A construção da 31.1 parou no limite de uso e voltou como continuação.
    grava(&pasta, "31.1-1-teste.inicio", "s1", 3);
    grava(&pasta, "31.1-1-teste.json", r#"{"shaAntes":"s1","shaDepois":"s2","cenarios":[]}"#, 4);
    grava(&pasta, "31.1-2-construcao.inicio", "s2", 5);
    grava(&pasta, "31.1-2-construcao.json", r#"{"verde":false,"shaDepois":"s3"}"#, 6);
    grava(&pasta, "31.1-2-construcao-continuacao-1.inicio", "s3", 7);
    let d = ler_diario(&pasta).unwrap();
    let passo = d.passo_em_andamento().unwrap().nome.clone();
    assert_eq!(passo, "31.1-2-construcao-continuacao-1");
    assert_eq!(partes_do_passo(&passo), Some(("31.1".into(), "2".into(), "construcao-continuacao-1".into())));

    // A 31.3 (C96) tem dois revisores na fase 3; os dois contam como uma fase só.
    grava(&pasta, "31.1-2-construcao-continuacao-1.json", r#"{"verde":true,"shaDepois":"s4"}"#, 8);
    grava(&pasta, "31.3-1-teste.inicio", "s4", 9);
    grava(&pasta, "31.3-1-teste.json", r#"{"cenarios":[]}"#, 10);
    grava(&pasta, "31.3-2-construcao.inicio", "s5", 11);
    grava(&pasta, "31.3-2-construcao.json", r#"{"verde":true,"shaDepois":"s6"}"#, 12);
    grava(&pasta, "31.3-3-revisao.inicio", "s6", 13);
    grava(&pasta, "31.3-3-revisao.json", r#"{"verificacaoPassou":true,"achados":[]}"#, 14);
    grava(&pasta, "31.3-3-revisao-seguranca.inicio", "s6", 15);
    let d = ler_diario(&pasta).unwrap();
    assert_eq!(d.passo_em_andamento().unwrap().nome, "31.3-3-revisao-seguranca");
    assert!(d.historia_verde("31.1"), "vale a continuação, a construção mais recente");
    assert!(!d.historia_completa("31.3"), "o revisor de segurança ainda está rodando");
    grava(&pasta, "31.3-3-revisao-seguranca.json", r#"{"verificacaoPassou":true,"achados":[]}"#, 16);
    let d = ler_diario(&pasta).unwrap();
    assert_eq!(d.passos_de_historia_terminados(), 5, "31.1 com teste e construção, 31.3 com teste, construção e revisão");
    fs::remove_dir_all(&raiz).ok();
}

#[test]
fn nomes_de_passo() {
    assert_eq!(
        partes_do_passo("30.2-1-teste"),
        Some(("30.2".into(), "1".into(), "teste".into()))
    );
    assert_eq!(partes_do_passo("final"), None);
    assert_eq!(partes_do_passo("final-2"), None);
    assert_eq!(partes_do_passo("fechamento"), None);
}
