//! Testes do formato apontado na tela (história H16.3 do mapa, UC28): o mapa e o quadro que o
//! painel não acha sozinho, apontados num arquivo do projeto e guardados no app.

use super::*;
use crate::{quadro_construcao, story_map};
use std::fs;
use std::path::{Path, PathBuf};

fn pasta(nome: &str) -> PathBuf {
    let base = std::env::temp_dir().join(format!("dual-track-formato-{}-{}", nome, std::process::id()));
    let _ = fs::remove_dir_all(&base);
    fs::create_dir_all(&base).unwrap();
    base.canonicalize().unwrap()
}

fn escreve(raiz: &Path, caminho: &str, texto: &str) {
    let completo = raiz.join(caminho);
    fs::create_dir_all(completo.parent().unwrap()).unwrap();
    fs::write(completo, texto).unwrap();
}

/// A pasta principal, com `.git/`, e uma worktree ao lado, com o `.git` que aponta para ela.
fn projeto_com_worktree(nome: &str) -> (PathBuf, PathBuf) {
    let base = pasta(nome);
    let principal = base.join("projeto");
    let outra = base.join("projeto-wt/E1");
    fs::create_dir_all(principal.join(".git/worktrees/E1")).unwrap();
    escreve(&outra, ".git", &format!("gitdir: {}\n", principal.join(".git/worktrees/E1").display()));
    (principal, outra)
}

const QUADRO: &str = "| ID | Tarefa | Depende de |\n|---|---|---|\n| E1 | Uma | nada |\n";

/// "o mapa noutro lugar é apontado na tela" e "a escolha fica no app, e não no projeto".
#[test]
fn o_mapa_apontado_vale_em_toda_worktree_e_nada_muda_no_projeto() {
    let (principal, outra) = projeto_com_worktree("mapa");
    for raiz in [&principal, &outra] {
        escreve(raiz, "planejamento/historias.md", "# Mapa\n");
    }
    escreve(&outra, "docs/mapa-de-historias.md", "# O de nome conhecido\n");
    assert_eq!(raiz_principal(&outra), principal);
    assert_eq!(story_map::caminho_do_mapa(&principal), None, "sozinho, o painel não acha");
    let antes: Vec<_> = fs::read_dir(principal.join("planejamento")).unwrap().flatten().map(|e| e.file_name()).collect();

    let feito = apontar(&principal, Qual::Mapa, &principal.join("planejamento/historias.md")).expect("aponta");
    assert_eq!(feito.mapa, "planejamento/historias.md");
    assert_eq!(story_map::caminho_do_mapa(&outra), Some(outra.join("planejamento/historias.md")));
    assert_eq!(story_map::caminho_do_mapa(&principal), Some(principal.join("planejamento/historias.md")));
    let depois: Vec<_> = fs::read_dir(principal.join("planejamento")).unwrap().flatten().map(|e| e.file_name()).collect();
    assert_eq!(antes, depois, "nenhum arquivo do projeto muda");

    // "o apontado que sumiu não vale"
    fs::remove_file(outra.join("planejamento/historias.md")).unwrap();
    assert_eq!(story_map::caminho_do_mapa(&outra), Some(outra.join("docs/mapa-de-historias.md")), "volta ao de nome conhecido");
    assert!(!no_disco(&outra).mapa_aqui);

    // "esquecer a escolha"
    assert_eq!(esquecer(&outra, Qual::Mapa).mapa, "");
    assert_eq!(story_map::caminho_do_mapa(&principal), None);
    assert_eq!(story_map::caminho_do_mapa(&outra), Some(outra.join("docs/mapa-de-historias.md")));
}

/// "o quadro noutro lugar é apontado na tela", "o arquivo fora do projeto não vale" e "o quadro
/// sem a tabela não vale".
#[test]
fn o_quadro_apontado_e_lido_e_o_que_nao_vale_e_recusado() {
    let base = pasta("quadro");
    let raiz = base.join("projeto");
    fs::create_dir_all(raiz.join(".git")).unwrap();
    escreve(&raiz, "gestao/obra/QUADRO.md", QUADRO);
    fs::create_dir_all(raiz.join("gestao/obra/tarefas/E1")).unwrap();
    assert_eq!(quadro_construcao::ler(std::slice::from_ref(&raiz)), None, "fundo demais para achar sozinho");

    escreve(&base, "fora/QUADRO.md", QUADRO);
    let fora = apontar(&raiz, Qual::Quadro, &base.join("fora/QUADRO.md")).unwrap_err();
    assert!(fora.contains("fora do projeto"), "{fora}");
    escreve(&raiz, "gestao/notas.txt", "x");
    assert!(apontar(&raiz, Qual::Mapa, &raiz.join("gestao/notas.txt")).unwrap_err().contains(".md"));
    escreve(&raiz, "gestao/LEIA.md", "# Sem tabela\n");
    assert!(apontar(&raiz, Qual::Quadro, &raiz.join("gestao/LEIA.md")).unwrap_err().contains("tabela"));
    escreve(&raiz, "outra/QUADRO.md", QUADRO);
    assert!(apontar(&raiz, Qual::Quadro, &raiz.join("outra/QUADRO.md")).unwrap_err().contains("tarefas/"));
    assert_eq!(apontados(&raiz), Apontados::default(), "o que não vale não é guardado");

    apontar(&raiz, Qual::Quadro, &raiz.join("gestao/obra/QUADRO.md")).expect("aponta");
    let q = quadro_construcao::ler(std::slice::from_ref(&raiz)).expect("o quadro apontado");
    assert_eq!((q.arquivo.as_str(), q.tarefas.len(), q.tarefas[0].pasta), ("gestao/obra/QUADRO.md", 1, true));
    assert!(no_disco(&raiz).quadro_aqui);
}

/// A escolha fica guardada no arquivo do app. Regressão (revisão da H16.3): o arquivo que não
/// se deixava ler era sobrescrito, e todas as escolhas se perdiam.
#[test]
fn a_escolha_fica_guardada_no_app() {
    let base = pasta("guardada");
    let raiz = base.join("projeto");
    fs::create_dir_all(raiz.join(".git")).unwrap();
    escreve(&raiz, "planejamento/historias.md", "# Mapa\n");
    let estragado = base.join("config/estragado.json");
    escreve(&base, "config/estragado.json", "{ \"x\": { \"mapa\": null ");
    carregar(estragado.clone());
    apontar(&raiz, Qual::Mapa, &raiz.join("planejamento/historias.md")).expect("aponta");
    assert_eq!(fs::read_to_string(&estragado).unwrap(), "{ \"x\": { \"mapa\": null ", "o arquivo que não se lê não é sobrescrito");

    let arquivo = base.join("config/formatos.json");
    carregar(arquivo.clone());
    apontar(&raiz, Qual::Mapa, &raiz.join("planejamento/historias.md")).expect("aponta");
    let guardado = fs::read_to_string(&arquivo).expect("gravado na pasta do app");
    assert!(guardado.contains("planejamento/historias.md"), "{guardado}");
    assert!(!raiz.join("formatos.json").exists());
}

/// Regressão (revisão da H16.3): o quadro apontado numa worktree perdia para o quadro que o
/// painel acha sozinho na pasta principal.
#[test]
fn o_quadro_apontado_vem_antes_do_achado_em_qualquer_raiz() {
    let (principal, outra) = projeto_com_worktree("antes");
    escreve(&principal, "QUADRO.md", QUADRO);
    fs::create_dir_all(principal.join("tarefas")).unwrap();
    escreve(&outra, "gestao/obra/QUADRO.md", "| ID | Tarefa | Depende de |\n|---|---|---|\n| X9 | Outra | nada |\n");
    fs::create_dir_all(outra.join("gestao/obra/tarefas")).unwrap();
    apontar(&outra, Qual::Quadro, &outra.join("gestao/obra/QUADRO.md")).expect("aponta");
    let q = quadro_construcao::ler(&[principal.clone(), outra.clone()]).expect("o quadro");
    assert_eq!((q.arquivo.as_str(), q.tarefas[0].id.as_str()), ("gestao/obra/QUADRO.md", "X9"));
}

/// Regressão (revisão da H16.3): o submódulo virava o projeto de cima; o arquivo dentro de outra
/// worktree, o link para um arquivo que não é .md e o quadro grande demais eram aceitos.
#[cfg(unix)]
#[test]
fn o_que_nao_e_deste_projeto_nao_vale() {
    let base = pasta("recusas");
    let acima = base.join("acima");
    fs::create_dir_all(acima.join(".git/modules/lib")).unwrap();
    escreve(&acima, "lib/.git", "gitdir: ../.git/modules/lib\n");
    assert_eq!(raiz_principal(&acima.join("lib")), acima.join("lib"), "o submódulo é ele mesmo");

    let raiz = base.join("app");
    fs::create_dir_all(raiz.join(".git")).unwrap();
    escreve(&raiz, ".claude/worktrees/E1/.git", "gitdir: x\n");
    escreve(&raiz, ".claude/worktrees/E1/docs/mapa-de-historias.md", "# Mapa\n");
    let outra = apontar(&raiz, Qual::Mapa, &raiz.join(".claude/worktrees/E1/docs/mapa-de-historias.md")).unwrap_err();
    assert!(outra.contains("outra worktree"), "{outra}");

    escreve(&raiz, "gestao/notas.txt", "x");
    std::os::unix::fs::symlink(raiz.join("gestao/notas.txt"), raiz.join("gestao/mapa.md")).unwrap();
    assert!(apontar(&raiz, Qual::Mapa, &raiz.join("gestao/mapa.md")).unwrap_err().contains(".md"));

    escreve(&raiz, "obra/QUADRO.md", &format!("{QUADRO}{}", "| Z | z | nada |\n".repeat(80_000)));
    fs::create_dir_all(raiz.join("obra/tarefas")).unwrap();
    assert!(apontar(&raiz, Qual::Quadro, &raiz.join("obra/QUADRO.md")).unwrap_err().contains("1 MB"));
    assert_eq!(apontados(&raiz), Apontados::default());
}
