//! O andamento do projeto lido do git (UC24, história H15.1 do mapa): cada worktree num
//! branch de trabalho e os PRs que entraram na base. Vale para o projeto que não tem o diário
//! da onda e acompanha o trabalho com uma worktree por história ou tarefa.

use crate::git;
use crate::models::{AndamentoDoGit, BranchEmTrabalho, PrNaBase};
use std::collections::HashMap;
use std::path::Path;
use std::sync::{Mutex, OnceLock};

/// O código no começo do nome, como `e6-1`, `h15-1` ou `c46`: até 3 letras, um número e, se
/// houver, um segundo número, no fim do nome ou seguidos de um hífen. Maiúsculas valem.
fn codigo_no_comeco(nome: &str) -> Option<(String, &str)> {
    let minusculo = nome.to_ascii_lowercase();
    let letras = minusculo.chars().take_while(|c| c.is_ascii_lowercase()).count();
    if letras == 0 || letras > 3 {
        return None;
    }
    let mut partes = Vec::new();
    let mut i = letras;
    loop {
        let digitos = minusculo[i..].chars().take_while(|c| c.is_ascii_digit()).count();
        if digitos == 0 {
            return None;
        }
        partes.push(&minusculo[i..i + digitos]);
        i += digitos;
        if i == minusculo.len() {
            break;
        }
        if !minusculo[i..].starts_with('-') {
            return None;
        }
        i += 1;
        if partes.len() == 2 || !minusculo[i..].starts_with(|c: char| c.is_ascii_digit()) {
            break;
        }
    }
    Some((format!("{}{}", minusculo[..letras].to_uppercase(), partes.join(".")), &nome[i..]))
}

/// "E6.1" e "cadastro de clientes" de `feature/e6-1-cadastro-de-clientes`. Cai o que vem antes
/// da primeira `/` (o tipo, `claude/` ou o nome de alguém). Sem código no começo, o código é o
/// nome que sobra e o título é o mesmo nome com espaços.
pub fn codigo_e_titulo(branch: &str) -> (String, String) {
    let nome = branch.split_once('/').map(|(_, resto)| resto).unwrap_or(branch);
    match codigo_no_comeco(nome) {
        Some((codigo, "")) => (codigo.clone(), codigo),
        Some((codigo, resto)) => (codigo, resto.replace('-', " ")),
        None => (nome.to_string(), nome.replace('-', " ")),
    }
}

/// O título sem o tipo do Conventional Commits (`feat(web): `).
fn sem_tipo(titulo: &str) -> &str {
    match titulo.split_once(": ") {
        Some((tipo, resto))
            if !tipo.contains(' ')
                && tipo.chars().next().is_some_and(|c| c.is_ascii_lowercase()) =>
        {
            resto
        }
        _ => titulo,
    }
}

/// O número, o código e o título de um commit de PR, ou nada quando o commit não é de PR. O
/// "Merge pull request #N from dono/branch" do GitHub tira o código e o título do branch.
fn pr_do_titulo(titulo: &str) -> Option<(u32, String, String)> {
    let titulo = titulo.trim();
    if let Some(resto) = titulo.strip_prefix("Merge pull request #") {
        let numero: String = resto.chars().take_while(|c| c.is_ascii_digit()).collect();
        let origem = resto.split_once(" from ").map(|(_, o)| o.trim()).unwrap_or_default();
        let branch = origem.split_once('/').map(|(_, b)| b).unwrap_or(origem);
        let (codigo, titulo) = codigo_e_titulo(branch);
        let codigo = if codigo_no_comeco(&format!("{}-x", codigo.to_lowercase().replace('.', "-"))).is_some() {
            codigo
        } else {
            String::new()
        };
        return Some((numero.parse().ok()?, codigo, titulo));
    }
    let sem_fim = titulo.strip_suffix(')')?;
    let (antes, numero) = sem_fim.rsplit_once("(#")?;
    let numero: u32 = numero.parse().ok()?;
    let antes = antes.trim_end();
    let (antes, codigo) = match antes.strip_suffix(')').and_then(|a| a.rsplit_once('(')) {
        Some((a, c))
            if codigo_no_comeco(&format!("{}-x", c.to_lowercase().replace('.', "-"))).is_some() =>
        {
            (a.trim_end(), c.to_string())
        }
        _ => (antes, String::new()),
    };
    Some((numero, codigo, sem_tipo(antes).to_string()))
}

/// Os PRs no log da base, com o formato `%H%x1f%s%x1f%ct` (um commit por linha).
pub fn prs_do_log(texto: &str, agora: u64) -> Vec<PrNaBase> {
    texto
        .lines()
        .filter_map(|linha| {
            let mut campos = linha.split('\u{1f}');
            let (commit, titulo, quando) = (campos.next()?, campos.next()?, campos.next()?);
            let (numero, codigo, titulo) = pr_do_titulo(titulo)?;
            let quando: u64 = quando.trim().parse().ok()?;
            Some(PrNaBase {
                commit: commit.to_string(),
                numero,
                codigo,
                titulo,
                segundos_atras: agora.saturating_sub(quando),
            })
        })
        .collect()
}

fn existe(pasta: &Path, referencia: &str) -> bool {
    git::git(pasta, &["rev-parse", "--verify", "--quiet", referencia]).is_some()
}

/// A base: a `main` (ou a `master` do legado), local ou no `origin`, a que tiver a outra
/// dentro dela. O agente costuma buscar o `origin/main` sem mexer na `main` local.
fn base_mais_nova(repositorio: &Path) -> Option<String> {
    for nome in ["main", "master"] {
        let local = existe(repositorio, &format!("refs/heads/{}", nome)).then(|| nome.to_string());
        let remota = format!("origin/{}", nome);
        let remota = existe(repositorio, &format!("refs/remotes/{}", remota)).then_some(remota);
        match (local, remota) {
            (Some(l), Some(r)) => {
                return Some(if git::ja_entrou(repositorio, &l, &r) {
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

/// O merge do commit na base não muda nenhum arquivo: a árvore do merge é a da base. O teste
/// não grava no repositório (`git::merge_tree`).
fn ja_na_base(repositorio: &Path, base: &str, commit: &str) -> bool {
    let Some(arvore_da_base) = git::git(repositorio, &["rev-parse", &format!("{}^{{tree}}", base)])
    else {
        return false;
    };
    let Some(saida) = git::merge_tree(repositorio, &["--no-messages", base, commit]) else {
        return false;
    };
    let arvore_do_merge = String::from_utf8_lossy(&saida.stdout)
        .lines()
        .next()
        .unwrap_or_default()
        .trim()
        .to_string();
    saida.status.success() && arvore_do_merge == arvore_da_base.trim()
}

/// O git do painel: sem trava (`--no-optional-locks`) e sem buscar nada no `origin` quando o
/// clone é parcial (RNF-10).
fn comando(repositorio: &Path) -> std::process::Command {
    let mut c = std::process::Command::new("git");
    c.arg("-C").arg(repositorio).arg("--no-optional-locks").env("GIT_NO_LAZY_FETCH", "1");
    c
}

/// Os `patch-id --stable` da saída de um diff do git, ligada direto ao `patch-id`, sem guardar
/// o diff inteiro na memória.
fn patch_ids(repositorio: &Path, args: &[&str]) -> Vec<String> {
    use std::process::Stdio;
    let Ok(mut fonte) = comando(repositorio)
        .args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
    else {
        return Vec::new();
    };
    let Some(diff) = fonte.stdout.take() else {
        return Vec::new();
    };
    let ids = comando(repositorio)
        .args(["patch-id", "--stable"])
        .stdin(Stdio::from(diff))
        .stderr(Stdio::null())
        .output();
    let _ = fonte.wait();
    ids.map(|s| {
        String::from_utf8_lossy(&s.stdout)
            .lines()
            .filter_map(|l| l.split_once(' ').map(|(id, _)| id.to_string()))
            .collect()
    })
    .unwrap_or_default()
}

/// O diff como o `patch-id` precisa: sem contexto (a base pode ter mudado as linhas perto),
/// sem a ferramenta externa de diff nem os filtros de quem configurou o git.
const DIFF_CRU: [&str; 5] = ["-U0", "--full-index", "--no-ext-diff", "--no-textconv", "--no-color"];

/// O trabalho do branch entrou na base num commit só, o squash, mesmo que a base tenha mudado os
/// mesmos arquivos depois: o diff do branch desde que saiu da base é o diff de um commit da base.
fn entrou_por_squash(repositorio: &Path, base: &str, commit: &str) -> bool {
    let Some(saida) = git::merge_base(repositorio, base, commit) else {
        return false;
    };
    let mut diff = vec!["diff"];
    diff.extend(DIFF_CRU);
    diff.extend([saida.as_str(), commit]);
    let Some(do_branch) = patch_ids(repositorio, &diff).pop() else {
        return false;
    };
    let faixa = format!("{}..{}", saida, base);
    let mut log = vec!["log", "-p", "--no-show-signature", "-n", "300", "--format=commit %H"];
    log.extend(DIFF_CRU);
    log.push(&faixa);
    patch_ids(repositorio, &log).contains(&do_branch)
}

/// O trabalho do branch já está na base: pelo teste de merge ou pelo squash.
/// Primeiro as perguntas que só leem; o teste de merge fica para o que elas não resolvem, como
/// o branch que entrou por rebase em vários commits.
fn trabalho_na_base(repositorio: &Path, base: &str, commit: &str) -> bool {
    igual_na_base(repositorio, base, commit)
        || entrou_por_squash(repositorio, base, commit)
        || ja_na_base(repositorio, base, commit)
}

/// O branch sem commit fora da base entrou por um merge commit quando a ponta dele está na
/// base, mas fora da linha principal dela; na linha principal, ele só saiu dali e não fez nada.
/// O fast-forward não se distingue do branch recém-criado.
fn entrou_por_merge(repositorio: &Path, base: &str, cabeca: &str) -> bool {
    git::git(repositorio, &["rev-list", "--first-parent", "-n", "5000", base])
        .is_some_and(|principal| !principal.lines().any(|c| c.trim() == cabeca))
}

/// Os arquivos que o branch mudou desde que saiu da base estão iguais na base. Só lê.
fn igual_na_base(repositorio: &Path, base: &str, commit: &str) -> bool {
    let Some(saida) = git::merge_base(repositorio, base, commit) else {
        return false;
    };
    let Some(mudados) = git::git(repositorio, &["diff", "--name-only", "--no-ext-diff", &saida, commit]) else {
        return false;
    };
    let mudados: Vec<&str> = mudados.lines().filter(|l| !l.is_empty()).collect();
    let mut args = vec!["diff", "--quiet", "--no-ext-diff", "--no-textconv", base, commit, "--"];
    args.extend(mudados.iter().copied());
    comando(repositorio).args(&args).stdout(std::process::Stdio::null()).status().is_ok_and(|s| s.success())
}

/// A resposta de cada par (ponta da base, ponta do branch), das duas formas: só muda quando
/// um dos dois anda. Fica só o que a última leitura viu, uma entrada por worktree.
type RespostasNaBase = HashMap<(String, String), bool>;

/// Os commits depois do fechamento que o diário da worktree registrou (`shaDepois`). Os commits
/// da onda nunca entram na base por squash, e contar desde a base os somaria ao trabalho novo.
fn commits_depois_do_fechamento(pasta: &Path) -> Option<u32> {
    let (_, sha, _) = crate::diary::diario_ativo(pasta)?.pr_do_fechamento()?;
    git::git(pasta, &["rev-list", "--count", &format!("{}..HEAD", sha?)])?.trim().parse().ok()
}

fn branch_da_worktree(
    pasta: &Path,
    branch: &str,
    base: &str,
    na_base: &mut dyn FnMut(&str, u32) -> bool,
) -> Option<BranchEmTrabalho> {
    let cabeca = git::git(pasta, &["rev-parse", "HEAD"])?.trim().to_string();
    let commits: u32 = git::git(pasta, &["rev-list", "--count", &format!("{}..HEAD", base)])?
        .trim()
        .parse()
        .ok()?;
    let no_origin = git::git(
        pasta,
        &[
            "rev-parse",
            "--verify",
            "--quiet",
            &format!("refs/remotes/origin/{}", branch),
        ],
    );
    let (codigo, titulo) = codigo_e_titulo(branch);
    Some(BranchEmTrabalho {
        worktree_path: pasta.to_string_lossy().to_string(),
        branch: branch.to_string(),
        codigo,
        titulo,
        commits_fora_da_base: commits,
        arquivos_sem_commit: git::status(pasta).len() as u32,
        enviado: no_origin.is_some_and(|r| r.trim() == cabeca),
        na_base: na_base(&cabeca, commits),
        commits_depois_da_onda: commits_depois_do_fechamento(pasta),
    })
}

fn ler_agora(repositorio: &Path) -> AndamentoDoGit {
    let Some(base) = base_mais_nova(repositorio) else {
        return AndamentoDoGit::default();
    };
    let nome_da_base = base.trim_start_matches("origin/");
    static RESPOSTAS: OnceLock<Mutex<RespostasNaBase>> = OnceLock::new();
    let respostas = RESPOSTAS.get_or_init(Default::default);
    let antes = respostas.lock().map(|r| r.clone()).unwrap_or_default();
    let ponta = git::git(repositorio, &["rev-parse", &base]).unwrap_or_default().trim().to_string();
    let mut vistas = RespostasNaBase::new();
    let mut na_base = |cabeca: &str, commits: u32| {
        let chave = (ponta.clone(), cabeca.to_string());
        let sim = antes.get(&chave).copied().unwrap_or_else(|| {
            if commits > 0 {
                trabalho_na_base(repositorio, &base, cabeca)
            } else {
                entrou_por_merge(repositorio, &base, cabeca)
            }
        });
        vistas.insert(chave, sim);
        sim
    };
    let branches = git::worktrees(repositorio)
        .into_iter()
        .filter(|w| w.branch != "(destacada)" && w.branch != nome_da_base && w.path.is_dir())
        .filter_map(|w| branch_da_worktree(&w.path, &w.branch, &base, &mut na_base))
        .collect();
    if let Ok(mut r) = respostas.lock() {
        *r = vistas;
    }
    let agora = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let log = git::git(
        repositorio,
        &[
            "log",
            "--first-parent",
            "--since=14.days",
            "-n",
            "60",
            "--format=%H%x1f%s%x1f%ct",
            &base,
        ],
    )
    .unwrap_or_default();
    AndamentoDoGit {
        prs: prs_do_log(&log, agora),
        base,
        branches,
    }
}

/// O andamento do repositório, guardado por 15 s: são umas dez chamadas ao git por worktree que
/// mudou, e o Kanban pergunta a cada 5 s.
pub fn ler(repositorio: &Path) -> AndamentoDoGit {
    use std::path::PathBuf;
    use std::time::{Duration, Instant};
    static CACHE: OnceLock<Mutex<HashMap<PathBuf, (Instant, AndamentoDoGit)>>> = OnceLock::new();
    let cache = CACHE.get_or_init(Default::default);
    if let Some((quando, guardado)) = cache.lock().ok().and_then(|c| c.get(repositorio).cloned()) {
        if quando.elapsed() < Duration::from_secs(15) {
            return guardado;
        }
    }
    let lido = ler_agora(repositorio);
    if let Ok(mut c) = cache.lock() {
        c.insert(repositorio.to_path_buf(), (Instant::now(), lido.clone()));
    }
    lido
}

#[cfg(test)]
#[path = "andamento_tests.rs"]
mod tests;

#[cfg(test)]
#[path = "andamento_na_base_tests.rs"]
mod tests_na_base;
