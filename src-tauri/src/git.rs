//! Leitura do git sem travar o repositório de quem está trabalhando nele.
//! Todo comando usa `--no-optional-locks`, para não disputar o índice com o agente.

use crate::models::LiveWorktreeFileStatus;
use std::path::{Path, PathBuf};
use std::process::Command;

/// `git merge-tree --write-tree <args>` sem gravar no repositório observado. O merge-tree grava
/// a árvore e os blobs do resultado em `.git/objects`; aqui eles vão para uma pasta temporária,
/// com os objetos do repositório como alternativos, e a pasta some depois.
pub fn merge_tree(repositorio: &Path, args: &[&str]) -> Option<std::process::Output> {
    use std::sync::atomic::{AtomicU64, Ordering};
    static VEZ: AtomicU64 = AtomicU64::new(0);
    let comum = git(repositorio, &["rev-parse", "--path-format=absolute", "--git-common-dir"])?;
    let objetos = PathBuf::from(comum.trim()).join("objects");
    let temporaria = std::env::temp_dir().join(format!(
        "dual-track-merge-{}-{}",
        std::process::id(),
        VEZ.fetch_add(1, Ordering::Relaxed)
    ));
    std::fs::create_dir_all(&temporaria).ok()?;
    let saida = Command::new("git")
        .arg("-C")
        .arg(repositorio)
        .env("GIT_OBJECT_DIRECTORY", &temporaria)
        .env("GIT_ALTERNATE_OBJECT_DIRECTORIES", alternativo(&objetos))
        .env("GIT_NO_LAZY_FETCH", "1")
        .args(["--no-optional-locks", "merge-tree", "--write-tree"])
        .args(args)
        .output()
        .ok();
    let _ = std::fs::remove_dir_all(&temporaria);
    saida
}

/// O caminho na lista de alternativos do git, que é separada por `:`: com `:` ou aspas, ele vai
/// entre aspas, no estilo do C.
fn alternativo(caminho: &Path) -> String {
    let texto = caminho.to_string_lossy();
    if !texto.contains(':') && !texto.starts_with('"') {
        return texto.to_string();
    }
    format!("\"{}\"", texto.replace('\\', "\\\\").replace('"', "\\\""))
}

fn existe(pasta: &Path, referencia: &str) -> bool {
    git(pasta, &["rev-parse", "--verify", "--quiet", referencia]).is_some()
}

/// A base: a `main` (ou a `master` do legado), local ou no `origin`, a que tiver a outra
/// dentro dela. O agente costuma buscar o `origin/main` sem mexer na `main` local.
pub fn base_mais_nova(repositorio: &Path) -> Option<String> {
    for nome in ["main", "master"] {
        let local = existe(repositorio, &format!("refs/heads/{}", nome)).then(|| nome.to_string());
        let remota = format!("origin/{}", nome);
        let remota = existe(repositorio, &format!("refs/remotes/{}", remota)).then_some(remota);
        match (local, remota) {
            (Some(l), Some(r)) => {
                return Some(if ja_entrou(repositorio, &l, &r) {
                    r
                } else {
                    l
                })
            }
            (Some(l), None) => return Some(l),
            (None, Some(r)) => return Some(r),
            (None, None) => {}
        }
    }
    None
}

/// Roda `git -C <dir> --no-optional-locks <args>` e devolve a saída se o git terminou bem.
pub fn git(dir: &Path, args: &[&str]) -> Option<String> {
    let saida = Command::new("git")
        .arg("-C")
        .arg(dir)
        .arg("--no-optional-locks")
        .args(args)
        .output()
        .ok()?;
    if !saida.status.success() {
        return None;
    }
    Some(String::from_utf8_lossy(&saida.stdout).to_string())
}

/// Lê a saída de `git status --porcelain=v1 -z`. Com `-z` não há aspas nem escapes, e o
/// renomeado vem como "XY novo\0antigo\0" (o caminho que vale é o novo).
pub fn parse_status_porcelain_z(texto: &str) -> Vec<LiveWorktreeFileStatus> {
    let mut saida = Vec::new();
    let mut partes = texto.split('\0').filter(|p| !p.is_empty());
    while let Some(entrada) = partes.next() {
        if entrada.len() < 4 {
            continue;
        }
        let codigo = entrada[..2].trim().to_string();
        let caminho = entrada[3..].to_string();
        if codigo.starts_with('R') || codigo.starts_with('C') {
            partes.next();
        }
        saida.push(LiveWorktreeFileStatus {
            status_code: if codigo.is_empty() { "M".into() } else { codigo },
            path: caminho,
        });
    }
    saida
}

/// Lê a saída de `git diff --name-status -z`: "M\0caminho\0" ou "R100\0antigo\0novo\0".
pub fn parse_name_status_z(texto: &str) -> Vec<LiveWorktreeFileStatus> {
    let mut saida = Vec::new();
    let mut partes = texto.split('\0').filter(|p| !p.is_empty());
    while let Some(codigo) = partes.next() {
        let renomeia = codigo.starts_with('R') || codigo.starts_with('C');
        let mut caminho = match partes.next() {
            Some(c) => c.to_string(),
            None => break,
        };
        if renomeia {
            if let Some(novo) = partes.next() {
                caminho = novo.to_string();
            }
        }
        saida.push(LiveWorktreeFileStatus {
            status_code: codigo.chars().next().map(|c| c.to_string()).unwrap_or_default(),
            path: caminho,
        });
    }
    saida
}

pub fn status(dir: &Path) -> Vec<LiveWorktreeFileStatus> {
    git(dir, &["status", "--porcelain=v1", "-z", "--untracked-files=all"])
        .map(|s| parse_status_porcelain_z(&s))
        .unwrap_or_default()
}

pub fn diff_name_status(dir: &Path, de: &str, ate: &str) -> Vec<LiveWorktreeFileStatus> {
    let intervalo = format!("{}..{}", de, ate);
    git(dir, &["diff", "--name-status", "-z", &intervalo])
        .map(|s| parse_name_status_z(&s))
        .unwrap_or_default()
}

pub fn branch_atual(dir: &Path) -> String {
    git(dir, &["rev-parse", "--abbrev-ref", "HEAD"])
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "(sem branch)".to_string())
}

pub fn commits_recentes(dir: &Path, quantos: usize) -> Vec<String> {
    let n = quantos.to_string();
    git(dir, &["log", "-n", &n, "--oneline"])
        .map(|s| {
            s.lines()
                .map(|l| l.trim().to_string())
                .filter(|l| !l.is_empty())
                .collect()
        })
        .unwrap_or_default()
}

/// A branch de produção do repositório: `main`, ou `master` no legado.
pub fn branch_base(dir: &Path) -> Option<String> {
    for candidata in ["main", "master", "origin/main", "origin/master"] {
        let referencia = format!("refs/heads/{}", candidata);
        let existe = if candidata.starts_with("origin/") {
            git(dir, &["rev-parse", "--verify", "--quiet", candidata]).is_some()
        } else {
            git(dir, &["rev-parse", "--verify", "--quiet", &referencia]).is_some()
        };
        if existe {
            return Some(candidata.to_string());
        }
    }
    None
}

pub fn merge_base(dir: &Path, a: &str, b: &str) -> Option<String> {
    git(dir, &["merge-base", a, b])
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
}

/// Diz se `commit` já está dentro de `referencia` (por exemplo, se o PR já entrou na main).
pub fn ja_entrou(dir: &Path, commit: &str, referencia: &str) -> bool {
    Command::new("git")
        .arg("-C")
        .arg(dir)
        .args(["--no-optional-locks", "merge-base", "--is-ancestor", commit, referencia])
        .status()
        .map(|s| s.success())
        .unwrap_or(false)
}

fn tem_commit_com_titulo(dir: &Path, referencia: &str, trecho: &str) -> bool {
    let filtro = format!("--grep={}", trecho);
    git(dir, &["log", "--format=%s", "--fixed-strings", &filtro, "-n", "50", referencia])
        .map(|s| s.lines().any(|l| l.contains(trecho)))
        .unwrap_or(false)
}

/// Diz se o PR já entrou na base. O squash do GitHub cria um commit novo, que não tem o
/// último commit do PR como ancestral; ele é achado pelo "(#N)" no título. E quem faz o
/// merge pelo GitHub só vê a main nova no `origin/main`, então as duas são olhadas.
/// Antes só valia `merge-base --is-ancestor` na main local, e o PR #148, que entrou por
/// squash, continuava "aguardando você".
pub fn pr_entrou(dir: &Path, numero: Option<&str>, sha: Option<&str>, base: &str) -> bool {
    let mut referencias = vec![base.to_string()];
    if let Some(local) = base.strip_prefix("origin/") {
        referencias.push(local.to_string());
    } else {
        referencias.push(format!("origin/{}", base));
    }
    referencias
        .iter()
        .filter(|r| git(dir, &["rev-parse", "--verify", "--quiet", r.as_str()]).is_some())
        .any(|r| {
            sha.map(|s| ja_entrou(dir, s, r)).unwrap_or(false)
                || numero.map(|n| tem_commit_com_titulo(dir, r, &format!("(#{})", n))).unwrap_or(false)
        })
}

#[derive(Debug, Clone, PartialEq)]
pub struct WorktreeGit {
    pub path: PathBuf,
    pub branch: String,
    pub head: String,
}

/// Lê `git worktree list --porcelain`.
pub fn parse_worktree_list(texto: &str) -> Vec<WorktreeGit> {
    let mut saida = Vec::new();
    for bloco in texto.split("\n\n") {
        let mut path = None;
        let mut branch = String::from("(destacada)");
        let mut head = String::new();
        for linha in bloco.lines() {
            if let Some(p) = linha.strip_prefix("worktree ") {
                path = Some(PathBuf::from(p));
            } else if let Some(h) = linha.strip_prefix("HEAD ") {
                head = h.chars().take(7).collect();
            } else if let Some(b) = linha.strip_prefix("branch ") {
                branch = b.trim_start_matches("refs/heads/").to_string();
            }
        }
        if let Some(path) = path {
            saida.push(WorktreeGit { path, branch, head });
        }
    }
    saida
}

pub fn worktrees(dir: &Path) -> Vec<WorktreeGit> {
    git(dir, &["worktree", "list", "--porcelain"])
        .map(|s| parse_worktree_list(&s))
        .unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn status_com_renomeado_usa_o_caminho_novo() {
        // Antes, "R  antigo -> novo" virava o caminho "antigo -> novo", que não existe no disco.
        let saida = parse_status_porcelain_z("R  docs/novo.md\0docs/antigo.md\0 M src/a b.ts\0?? x.txt\0");
        assert_eq!(saida.len(), 3);
        assert_eq!(saida[0].path, "docs/novo.md");
        assert_eq!(saida[0].status_code, "R");
        assert_eq!(saida[1].path, "src/a b.ts");
        assert_eq!(saida[1].status_code, "M");
        assert_eq!(saida[2].status_code, "??");
    }

    #[test]
    fn name_status_com_renomeado_usa_o_caminho_novo() {
        let saida = parse_name_status_z("M\0a.ts\0R100\0velho.ts\0novo.ts\0A\0c.ts\0");
        let caminhos: Vec<_> = saida.iter().map(|s| (s.status_code.as_str(), s.path.as_str())).collect();
        assert_eq!(caminhos, vec![("M", "a.ts"), ("R", "novo.ts"), ("A", "c.ts")]);
    }

    fn repo_de_teste(nome: &str) -> PathBuf {
        let pasta = std::env::temp_dir().join(format!("dual-track-git-{}-{}", nome, std::process::id()));
        let _ = std::fs::remove_dir_all(&pasta);
        std::fs::create_dir_all(&pasta).unwrap();
        let rodar = |args: &[&str]| {
            let ok = Command::new("git").arg("-C").arg(&pasta).args(args).output().unwrap();
            assert!(ok.status.success(), "git {:?}: {}", args, String::from_utf8_lossy(&ok.stderr));
        };
        rodar(&["init", "-q", "-b", "main"]);
        rodar(&["config", "user.email", "teste@exemplo.com"]);
        rodar(&["config", "user.name", "Teste"]);
        rodar(&["commit", "-q", "--allow-empty", "-m", "base"]);
        pasta
    }

    fn sha(pasta: &Path, referencia: &str) -> String {
        git(pasta, &["rev-parse", referencia]).unwrap().trim().to_string()
    }

    #[test]
    fn o_pr_que_entrou_por_squash_conta_como_feito() {
        let pasta = repo_de_teste("squash");
        let rodar = |args: &[&str]| {
            Command::new("git").arg("-C").arg(&pasta).args(args).output().unwrap();
        };
        rodar(&["checkout", "-q", "-b", "onda"]);
        rodar(&["commit", "-q", "--allow-empty", "-m", "historia 1"]);
        let fim_do_pr = sha(&pasta, "HEAD");
        rodar(&["checkout", "-q", "main"]);
        assert!(!pr_entrou(&pasta, Some("148"), Some(&fim_do_pr), "main"));

        // O squash cria um commit novo na main, com o número do PR no título.
        rodar(&["commit", "-q", "--allow-empty", "-m", "feat: a onda inteira (#148)"]);
        assert!(!ja_entrou(&pasta, &fim_do_pr, "main"));
        assert!(pr_entrou(&pasta, Some("148"), Some(&fim_do_pr), "main"));
        assert!(!pr_entrou(&pasta, Some("14"), Some(&fim_do_pr), "main"));
        std::fs::remove_dir_all(&pasta).ok();
    }

    #[test]
    fn lista_de_worktrees() {
        let texto = "worktree /repo\nHEAD adbd8b9c75d9\nbranch refs/heads/main\n\nworktree /repo/.claude/worktrees/x\nHEAD 7a8e888aaaa\nbranch refs/heads/worktree-x\nlocked\n\nworktree /repo-solta\nHEAD 6fab2bd0000\ndetached\n";
        let lista = parse_worktree_list(texto);
        assert_eq!(lista.len(), 3);
        assert_eq!(lista[0].branch, "main");
        assert_eq!(lista[1].path, PathBuf::from("/repo/.claude/worktrees/x"));
        assert_eq!(lista[2].branch, "(destacada)");
        assert_eq!(lista[2].head, "6fab2bd");
    }

    /// Um repositório num caminho com dois-pontos: a lista de alternativos do git é separada por
    /// `:`, e o caminho dos objetos precisa ir entre aspas para o teste de merge funcionar.
    #[test]
    fn o_teste_de_merge_funciona_num_caminho_com_dois_pontos() {
        let base = std::env::temp_dir().join(format!("dual-track-merge:{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&base);
        std::fs::create_dir_all(&base).unwrap();
        let rodar = |args: &[&str]| {
            let saida = Command::new("git").arg("-C").arg(&base).args(args).output().unwrap();
            assert!(saida.status.success(), "git {:?}: {}", args, String::from_utf8_lossy(&saida.stderr));
        };
        rodar(&["init", "-q", "-b", "main"]);
        rodar(&["config", "user.email", "teste@exemplo.com"]);
        rodar(&["config", "user.name", "Teste"]);
        std::fs::write(base.join("a.md"), "a\n").unwrap();
        rodar(&["add", "."]);
        rodar(&["commit", "-q", "-m", "a"]);
        rodar(&["checkout", "-q", "-b", "outro"]);
        std::fs::write(base.join("b.md"), "b\n").unwrap();
        rodar(&["add", "."]);
        rodar(&["commit", "-q", "-m", "b"]);
        let saida = merge_tree(&base, &["--no-messages", "main", "outro"]).expect("o git rodou");
        assert!(saida.status.success(), "{}", String::from_utf8_lossy(&saida.stderr));
        std::fs::remove_dir_all(&base).ok();
    }
}
