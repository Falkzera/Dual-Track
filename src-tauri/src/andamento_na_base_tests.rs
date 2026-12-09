//! Testes de quando o trabalho de um branch já está na base (história H15.1 do mapa): o squash,
//! o rebase, o merge commit e o branch igual, cada um com o jeito de achar que só lê o que pode.

use super::tests::{commit, na_base, repositorio_vazio, rodar};
use super::*;
use std::fs;

/// O squash entrou depois de a main mudar uma linha perto, e outro PR mudou a mesma linha
/// depois: o contexto do diff mudou, e o teste de merge dá conflito.
#[test]
fn o_squash_e_achado_mesmo_com_o_contexto_mudado() {
    let (base, repo) = repositorio_vazio("contexto");
    commit(&repo, "f.md", "1\n2\n3\n4\n5\n6\n7\n8\n", "chore: começo");
    rodar(&repo, &["worktree", "add", "-q", "-b", "feature/e1-1-linha", base.join("E1.1").to_str().unwrap(), "main"]);
    commit(&base.join("E1.1"), "f.md", "1\n2\n3\n4\n5 do branch\n6\n7\n8\n", "feat: a linha 5");
    commit(&repo, "f.md", "1\n2\n3 de outro PR\n4\n5\n6\n7\n8\n", "feat: a linha 3 (#1)");
    commit(&repo, "f.md", "1\n2\n3 de outro PR\n4\n5 do branch\n6\n7\n8\n", "feat: a linha 5 (E1.1) (#2)");
    commit(&repo, "f.md", "1\n2\n3 de outro PR\n4\n5 de novo\n6\n7\n8\n", "feat: a linha 5 de novo (#3)");
    assert_eq!(na_base(&ler(&repo)), vec![("E1.1", true)]);
    fs::remove_dir_all(&base).ok();
}

/// Quem configurou uma ferramenta externa de diff (`diff.external`) continua com o squash achado.
#[test]
fn o_squash_e_achado_com_ferramenta_externa_de_diff() {
    let (base, repo) = repositorio_vazio("externo");
    rodar(&repo, &["config", "diff.external", "echo"]);
    commit(&repo, "f.md", "1\n", "chore: começo");
    rodar(&repo, &["worktree", "add", "-q", "-b", "feature/e1-2-x", base.join("E1.2").to_str().unwrap(), "main"]);
    commit(&base.join("E1.2"), "f.md", "1\n2\n", "feat: x");
    commit(&repo, "f.md", "1\n2\n", "feat: x (E1.2) (#1)");
    commit(&repo, "f.md", "1\n2 mudada\n", "feat: y (#2)");
    assert_eq!(na_base(&ler(&repo)), vec![("E1.2", true)]);
    fs::remove_dir_all(&base).ok();
}

/// O PR que entrou por rebase: os dois commits do branch viraram dois commits na main. Nenhum
/// commit da base tem o patch do branch inteiro, e quem decide é o teste de merge.
#[test]
fn o_branch_que_entrou_por_rebase_esta_na_base() {
    let (base, repo) = repositorio_vazio("rebase");
    commit(&repo, "f.md", "1\n", "chore: começo");
    rodar(&repo, &["worktree", "add", "-q", "-b", "feature/e1-3-duas", base.join("E1.3").to_str().unwrap(), "main"]);
    commit(&base.join("E1.3"), "a.md", "a\n", "feat: a");
    commit(&base.join("E1.3"), "b.md", "b\n", "feat: b");
    commit(&repo, "a.md", "a\n", "feat: a (#1)");
    commit(&repo, "b.md", "b\n", "feat: b (#1)");
    assert_eq!(na_base(&ler(&repo)), vec![("E1.3", true)]);
    fs::remove_dir_all(&base).ok();
}

/// O branch cujo conteúdo já está na base, igual, é achado só lendo, sem o teste de merge: o
/// merge-tree, quando o resultado já existe, ainda mexe na data de um objeto do repositório.
#[test]
fn o_branch_igual_na_base_e_achado_sem_o_teste_de_merge() {
    let (base, repo) = repositorio_vazio("igual");
    commit(&repo, "f.md", "1\n", "chore: começo");
    rodar(&repo, &["worktree", "add", "-q", "-b", "feature/e1-4-igual", base.join("E1.4").to_str().unwrap(), "main"]);
    commit(&base.join("E1.4"), "g.md", "g\n", "feat: g");
    commit(&repo, "g.md", "g\n", "feat: g, de outro jeito (#1)");
    let cabeca = rodar(&base.join("E1.4"), &["rev-parse", "HEAD"]);
    assert!(igual_na_base(&repo, "main", &cabeca));
    commit(&repo, "h.md", "h\n", "feat: h (#2)");
    assert!(igual_na_base(&repo, "main", &cabeca), "a base mudou outro arquivo, e o do branch continua igual");
    commit(&repo, "g.md", "g mudado\n", "feat: g mudado (#3)");
    assert!(!igual_na_base(&repo, "main", &cabeca));
    fs::remove_dir_all(&base).ok();
}

/// O PR que entrou por um merge commit deixa o branch sem commit fora da base, como o branch
/// recém-criado; o que separa os dois é a ponta estar fora da linha principal da base.
#[test]
fn o_branch_que_entrou_por_merge_commit_esta_na_base() {
    let (base, repo) = repositorio_vazio("merge-commit");
    commit(&repo, "f.md", "1\n", "chore: começo");
    rodar(&repo, &["worktree", "add", "-q", "-b", "feature/e3-1-x", base.join("E3.1").to_str().unwrap(), "main"]);
    commit(&base.join("E3.1"), "x.md", "x\n", "feat: x");
    rodar(&repo, &["merge", "-q", "--no-ff", "-m", "Merge pull request #7 from fulano/feature/e3-1-x", "feature/e3-1-x"]);
    rodar(&repo, &["worktree", "add", "-q", "-b", "feature/e3-2-nova", base.join("E3.2").to_str().unwrap(), "main"]);
    let andamento = ler(&repo);
    let resumo: Vec<(&str, u32, bool)> = andamento.branches.iter().map(|b| (b.codigo.as_str(), b.commits_fora_da_base, b.na_base)).collect();
    assert_eq!(resumo, vec![("E3.1", 0, true), ("E3.2", 0, false)]);
    fs::remove_dir_all(&base).ok();
}
