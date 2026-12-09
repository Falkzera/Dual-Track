//! Testes do andamento lido do git (história H15.1 do mapa).

use super::*;
use std::fs;
use std::path::PathBuf;
use std::process::Command;

#[test]
fn o_codigo_e_o_titulo_saem_do_nome_do_branch() {
    let casos = [
        ("feature/e6-1-cadastro-de-clientes", "E6.1", "cadastro de clientes"),
        ("feature/h15-1-andamento-pelo-git", "H15.1", "andamento pelo git"),
        ("docs/c46-leitores", "C46", "leitores"),
        ("claude/e6-4-busca", "E6.4", "busca"),
        ("fix/grafia-do-titulo", "grafia-do-titulo", "grafia do titulo"),
        ("feature/31-2-relatorio", "31-2-relatorio", "31 2 relatorio"),
        ("feature/c47", "C47", "C47"),
        ("feature/E6-1-Cadastro", "E6.1", "Cadastro"),
        ("minha-ideia", "minha-ideia", "minha ideia"),
        ("test/e2e-da-busca", "e2e-da-busca", "e2e da busca"),
    ];
    for (branch, codigo, titulo) in casos {
        assert_eq!(codigo_e_titulo(branch), (codigo.to_string(), titulo.to_string()), "{}", branch);
    }
}

#[test]
fn o_pr_que_entrou_por_squash_tem_o_commit_o_numero_o_codigo_e_o_titulo() {
    let log = "aaa\u{1f}feat(web): o relatório do mês (E7.3) (#41)\u{1f}1000\n\
               bbb\u{1f}docs: o guia de instalação (#10)\u{1f}900\n\
               ccc\u{1f}Merge pull request #7 from fulano/feature/e6-2-ajuste-do-menu\u{1f}800\n\
               ddd\u{1f}chore: commit direto, sem PR\u{1f}700\n\
               eee\u{1f}feat: a busca (parte 2) (#5)\u{1f}600\n\
               fff\u{1f}Merge pull request #3 from fulano/limpeza\u{1f}500\n";
    let prs = prs_do_log(log, 1100);
    let resumo: Vec<(&str, u32, &str, &str, u64)> =
        prs.iter().map(|p| (p.commit.as_str(), p.numero, p.codigo.as_str(), p.titulo.as_str(), p.segundos_atras)).collect();
    assert_eq!(
        resumo,
        vec![
            ("aaa", 41, "E7.3", "o relatório do mês", 100),
            ("bbb", 10, "", "o guia de instalação", 200),
            ("ccc", 7, "E6.2", "ajuste do menu", 300),
            ("eee", 5, "", "a busca (parte 2)", 500),
            ("fff", 3, "", "limpeza", 600),
        ]
    );
}

pub(super) fn rodar(pasta: &Path, args: &[&str]) -> String {
    let saida = Command::new("git")
        .arg("-C")
        .arg(pasta)
        .args(args)
        .output()
        .unwrap();
    assert!(
        saida.status.success(),
        "git {:?}: {}",
        args,
        String::from_utf8_lossy(&saida.stderr)
    );
    String::from_utf8_lossy(&saida.stdout).trim().to_string()
}

pub(super) fn commit(pasta: &Path, arquivo: &str, conteudo: &str, mensagem: &str) {
    fs::write(pasta.join(arquivo), conteudo).unwrap();
    rodar(pasta, &["add", "."]);
    rodar(pasta, &["commit", "-q", "-m", mensagem]);
}

/// Cenários da H15.1: o branch em construção, o enviado, o que já entrou por squash, a
/// worktree da main, a destacada e a que sumiu do disco.
#[test]
fn o_andamento_le_cada_worktree_e_os_prs_da_base() {
    let base = std::env::temp_dir().join(format!("dual-track-andamento-{}", std::process::id()));
    let _ = fs::remove_dir_all(&base);
    let repo = base.join("repo");
    fs::create_dir_all(&repo).unwrap();
    rodar(&repo, &["init", "-q", "-b", "main"]);
    rodar(&repo, &["config", "user.email", "teste@exemplo.com"]);
    rodar(&repo, &["config", "user.name", "Teste"]);
    commit(&repo, "leia.md", "projeto\n", "chore: começo");

    let wt = |nome: &str| base.join(nome);
    let caminho = |nome: &str| wt(nome).to_string_lossy().to_string();
    // E6.1: 3 commits fora da main e 2 arquivos sem commit.
    rodar(
        &repo,
        &[
            "worktree",
            "add",
            "-q",
            "-b",
            "feature/e6-1-cadastro-de-clientes",
            &caminho("E6.1"),
            "main",
        ],
    );
    for n in 1..=3 {
        commit(
            &wt("E6.1"),
            &format!("cliente{}.ts", n),
            "x\n",
            &format!("feat: parte {}", n),
        );
    }
    fs::write(wt("E6.1").join("leia.md"), "projeto mudado\n").unwrap();
    fs::write(wt("E6.1").join("novo.ts"), "novo\n").unwrap();
    // E7.3: entrou na main por squash, com o mesmo conteúdo num commit novo.
    rodar(
        &repo,
        &[
            "worktree",
            "add",
            "-q",
            "-b",
            "feature/e7-3-relatorio",
            &caminho("E7.3"),
            "main",
        ],
    );
    commit(&wt("E7.3"), "relatorio.ts", "relatorio\n", "feat: o relatório");
    commit(
        &repo,
        "relatorio.ts",
        "relatorio\n",
        "feat(web): o relatório do mês (E7.3) (#41)",
    );
    // E0.3: entrou por squash há tempo, e a main mudou o mesmo arquivo depois. O teste de
    // merge não basta: o merge do branch velho na main nova mudaria o arquivo de volta.
    rodar(
        &repo,
        &[
            "worktree",
            "add",
            "-q",
            "-b",
            "docs/e0-3-documentos-iniciais",
            &caminho("E0.3"),
            "main",
        ],
    );
    commit(&wt("E0.3"), "visao.md", "visao 1\n", "docs: a visão");
    commit(&wt("E0.3"), "classes.md", "classes 1\n", "docs: as classes");
    fs::write(repo.join("classes.md"), "classes 1\n").unwrap();
    commit(
        &repo,
        "visao.md",
        "visao 1\n",
        "docs(uml): os documentos iniciais (E0.3) (#12)",
    );
    commit(
        &repo,
        "visao.md",
        "visao 2, mudada depois\n",
        "docs: a visão mudada por outra tarefa (#13)",
    );
    // fix-grafia: enviado ao remoto, sem código no nome.
    rodar(
        &repo,
        &[
            "worktree",
            "add",
            "-q",
            "-b",
            "fix/grafia-do-titulo",
            &caminho("fix-grafia"),
            "main",
        ],
    );
    commit(&wt("fix-grafia"), "titulo.ts", "titulo\n", "fix: a grafia");
    rodar(
        &wt("fix-grafia"),
        &[
            "update-ref",
            "refs/remotes/origin/fix/grafia-do-titulo",
            "HEAD",
        ],
    );
    // A destacada, a vazia e a que sumiu do disco.
    rodar(
        &repo,
        &[
            "worktree",
            "add",
            "-q",
            "--detach",
            &caminho("destacada"),
            "main",
        ],
    );
    rodar(
        &repo,
        &[
            "worktree",
            "add",
            "-q",
            "-b",
            "feature/e9-9-vazia",
            &caminho("vazia"),
            "main",
        ],
    );
    rodar(
        &repo,
        &[
            "worktree",
            "add",
            "-q",
            "-b",
            "feature/e8-8-sumiu",
            &caminho("sumiu"),
            "main",
        ],
    );
    fs::remove_dir_all(wt("sumiu")).unwrap();
    // Um PR com merge do GitHub: o "(#99)" de dentro dele não é um PR da base.
    rodar(&repo, &["checkout", "-q", "-b", "feature/e5-1-filtro"]);
    commit(&repo, "filtro.ts", "filtro\n", "feat: o filtro (#99)");
    rodar(&repo, &["checkout", "-q", "main"]);
    rodar(&repo, &["merge", "-q", "--no-ff", "-m", "Merge pull request #50 from fulano/feature/e5-1-filtro", "feature/e5-1-filtro"]);

    // O teste de merge só lê o repositório observado: nenhum objeto novo em .git/objects.
    let antes = objetos_soltos(&repo);
    let andamento = ler(&repo);
    assert_eq!(objetos_soltos(&repo), antes, "o andamento gravou objetos no repositório observado");
    assert_eq!(andamento.base, "main");
    let resumo: Vec<(&str, &str, u32, u32, bool, bool)> = andamento
        .branches
        .iter()
        .map(|b| {
            (
                b.codigo.as_str(),
                b.titulo.as_str(),
                b.commits_fora_da_base,
                b.arquivos_sem_commit,
                b.enviado,
                b.na_base,
            )
        })
        .collect();
    assert_eq!(
        resumo,
        vec![
            ("E0.3", "documentos iniciais", 2, 0, false, true),
            ("E6.1", "cadastro de clientes", 3, 2, false, false),
            ("E7.3", "relatorio", 1, 0, false, true),
            ("grafia-do-titulo", "grafia do titulo", 1, 0, true, false),
            ("E9.9", "vazia", 0, 0, false, false),
        ]
    );
    // O git dá o caminho canônico (no macOS, /var é um link para /private/var).
    assert_eq!(
        andamento.branches[1].worktree_path,
        fs::canonicalize(wt("E6.1")).unwrap().to_string_lossy()
    );
    let prs: Vec<(u32, &str)> = andamento
        .prs
        .iter()
        .map(|p| (p.numero, p.codigo.as_str()))
        .collect();
    assert_eq!(prs, vec![(50, "E5.1"), (13, ""), (12, "E0.3"), (41, "E7.3")]);
    fs::remove_dir_all(&base).ok();
}

pub(super) fn repositorio_vazio(nome: &str) -> (PathBuf, PathBuf) {
    let base = std::env::temp_dir().join(format!("dual-track-andamento-{}-{}", nome, std::process::id()));
    let _ = fs::remove_dir_all(&base);
    let repo = base.join("repo");
    fs::create_dir_all(&repo).unwrap();
    rodar(&repo, &["init", "-q", "-b", "main"]);
    rodar(&repo, &["config", "user.email", "teste@exemplo.com"]);
    rodar(&repo, &["config", "user.name", "Teste"]);
    (base, repo)
}

pub(super) fn na_base(andamento: &AndamentoDoGit) -> Vec<(&str, bool)> {
    andamento.branches.iter().map(|b| (b.codigo.as_str(), b.na_base)).collect()
}

/// O projeto do legado usa a `master`: ela é a base, e o cartão do PR diz o nome dela.
#[test]
fn a_base_pode_ser_a_master() {
    let base = std::env::temp_dir().join(format!("dual-track-andamento-master-{}", std::process::id()));
    let _ = fs::remove_dir_all(&base);
    let repo = base.join("repo");
    fs::create_dir_all(&repo).unwrap();
    rodar(&repo, &["init", "-q", "-b", "master"]);
    rodar(&repo, &["config", "user.email", "teste@exemplo.com"]);
    rodar(&repo, &["config", "user.name", "Teste"]);
    commit(&repo, "leia.md", "projeto\n", "chore: começo (#1)");
    rodar(&repo, &["worktree", "add", "-q", "-b", "feature/e2-1-x", base.join("E2.1").to_str().unwrap(), "master"]);
    commit(&base.join("E2.1"), "x.md", "x\n", "feat: x");
    let andamento = ler(&repo);
    assert_eq!(andamento.base, "master");
    assert_eq!(na_base(&andamento), vec![("E2.1", false)]);
    assert_eq!(andamento.prs.iter().map(|p| p.numero).collect::<Vec<_>>(), vec![1]);
    fs::remove_dir_all(&base).ok();
}

/// Os objetos soltos do repositório, os que um `merge-tree --write-tree` gravaria.
pub(super) fn objetos_soltos(repo: &Path) -> usize {
    fs::read_dir(repo.join(".git/objects"))
        .unwrap()
        .flatten()
        .filter(|d| d.file_name().len() == 2)
        .map(|d| fs::read_dir(d.path()).map(|it| it.count()).unwrap_or(0))
        .sum()
}

/// Onda 15 do mapa, H15.2: o trabalho depois da onda fechada conta desde o commit do fechamento
/// que o diário registrou, e não desde a main, onde os commits da onda nunca entram por squash.
#[test]
fn o_trabalho_depois_da_onda_conta_desde_o_fechamento() {
    let (base, repo) = repositorio_vazio("depois-da-onda");
    commit(&repo, ".gitignore", "coverage/\n", "chore: começo");
    let wt = base.join("onda-31");
    rodar(&repo, &["worktree", "add", "-q", "-b", "feature/onda-31", wt.to_str().unwrap(), "main"]);
    commit(&wt, "a.md", "a\n", "feat: a");
    commit(&wt, "b.md", "b\n", "feat: b");
    let fechamento = rodar(&wt, &["rev-parse", "HEAD"]);
    let diario = wt.join("coverage/onda-31");
    fs::create_dir_all(&diario).unwrap();
    fs::write(diario.join("fechamento.json"), format!(r#"{{"prUrl":"https://exemplo.com/p/pull/12","shaDepois":"{}"}}"#, fechamento)).unwrap();
    commit(&wt, "c.md", "c\n", "feat: c, depois da onda");
    let sem_diario = base.join("E6.1");
    rodar(&repo, &["worktree", "add", "-q", "-b", "feature/e6-1-x", sem_diario.to_str().unwrap(), "main"]);
    commit(&sem_diario, "x.md", "x\n", "feat: x");

    let andamento = ler(&repo);
    let resumo: Vec<(&str, u32, u32, Option<u32>)> = andamento
        .branches
        .iter()
        .map(|b| (b.codigo.as_str(), b.commits_fora_da_base, b.arquivos_sem_commit, b.commits_depois_da_onda))
        .collect();
    assert_eq!(resumo, vec![("E6.1", 1, 0, None), ("onda-31", 3, 0, Some(1))]);
    fs::remove_dir_all(&base).ok();
}

/// O `origin/main` que o agente buscou é mais novo que a `main` local: a base é ele.
#[test]
fn a_base_e_a_main_mais_nova_entre_a_local_e_a_do_origin() {
    let base =
        std::env::temp_dir().join(format!("dual-track-andamento-base-{}", std::process::id()));
    let _ = fs::remove_dir_all(&base);
    let repo = base.join("repo");
    fs::create_dir_all(&repo).unwrap();
    rodar(&repo, &["init", "-q", "-b", "main"]);
    rodar(&repo, &["config", "user.email", "teste@exemplo.com"]);
    rodar(&repo, &["config", "user.name", "Teste"]);
    commit(&repo, "leia.md", "projeto\n", "chore: começo");
    rodar(&repo, &["checkout", "-q", "-b", "outra"]);
    commit(&repo, "pr.ts", "pr\n", "feat: o PR de outra pessoa (#2)");
    rodar(&repo, &["update-ref", "refs/remotes/origin/main", "HEAD"]);
    rodar(&repo, &["checkout", "-q", "main"]);
    let andamento = ler(&repo);
    assert_eq!(andamento.base, "origin/main");
    assert_eq!(
        andamento.prs.iter().map(|p| p.numero).collect::<Vec<_>>(),
        vec![2]
    );
    fs::remove_dir_all(&base).ok();
}
