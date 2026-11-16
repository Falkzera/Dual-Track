//! O terminal da gaveta de baixo diz "somente leitura" e roda dentro da worktree em que um
//! agente pode estar trabalhando. Antes ele aceitava qualquer comando (`git checkout .`,
//! `rm -rf`), e um clique errado apagava o trabalho do agente.
//!
//! Agora não há shell: o comando é dividido aqui (aspas e `|`), os programas do pipe são
//! iniciados direto, e o que se valida é exatamente o que cada programa recebe. Sem shell não
//! há curinga, redirecionamento nem substituição de comando. Cada etapa roda no próprio grupo
//! de processos, e o tempo máximo derruba o pipe inteiro.

use std::io::Read;
use std::os::unix::process::CommandExt;
use std::path::Path;
use std::process::{Child, Command, Stdio};
use std::thread;
use std::time::{Duration, Instant};

const PROGRAMAS: [&str; 18] = [
    "git", "ls", "cat", "head", "tail", "wc", "pwd", "grep", "find", "du", "stat", "cut", "diff", "echo",
    "basename", "dirname", "sort", "uniq",
];

const SUBCOMANDOS_DO_GIT: [&str; 18] = [
    "status", "log", "diff", "show", "blame", "ls-files", "ls-tree", "rev-parse", "describe", "shortlog",
    "grep", "branch", "tag", "remote", "worktree", "stash", "reflog", "rev-list",
];

/// Opções longas que escrevem arquivo ou executam programa, em qualquer programa. Valem
/// também abreviadas a partir de três letras (o git aceita `--outp`, o sort aceita `--o`).
const LONGAS_PROIBIDAS: [&str; 7] = [
    "--output", "--ext-diff", "--textconv", "--open-files-in-pager", "--pre", "--compress-program", "--hostname-bin",
];

/// As ações do `find` que apagam, executam ou gravam arquivo.
const ACOES_DO_FIND: [&str; 9] = ["-delete", "-exec", "-execdir", "-ok", "-okdir", "-fprint", "-fprint0", "-fprintf", "-fls"];

/// Divide o comando em etapas do pipe e cada etapa em palavras, com as aspas como o shell
/// as trataria. Fora das aspas, os caracteres de encadear e redirecionar são recusados com
/// um aviso (sem shell eles não fariam nada, e a pessoa poderia achar que fizeram).
pub fn dividir_em_etapas(comando: &str) -> Result<Vec<Vec<String>>, String> {
    let mut etapas: Vec<Vec<String>> = Vec::new();
    let mut atual: Vec<String> = Vec::new();
    let mut palavra = String::new();
    let mut tem_palavra = false;
    let mut aspas: Option<char> = None;

    fn fechar(palavra: &mut String, tem: &mut bool, atual: &mut Vec<String>) {
        if *tem {
            atual.push(std::mem::take(palavra));
            *tem = false;
        }
    }

    for c in comando.chars() {
        if let Some(q) = aspas {
            if c == q {
                aspas = None;
            } else {
                palavra.push(c);
            }
            continue;
        }
        match c {
            '\'' | '"' => {
                aspas = Some(c);
                tem_palavra = true;
            }
            '|' => {
                fechar(&mut palavra, &mut tem_palavra, &mut atual);
                if atual.is_empty() {
                    return Err("Pipe sem comando de um dos lados.".into());
                }
                etapas.push(std::mem::take(&mut atual));
            }
            ';' | '&' | '>' | '<' | '`' | '$' | '\\' | '(' | ')' | '{' | '}' => {
                return Err(format!(
                    "O caractere `{}` não é aceito aqui: a leitura rápida não usa shell (sem encadear, redirecionar ou variável).",
                    c
                ));
            }
            c if c.is_whitespace() => fechar(&mut palavra, &mut tem_palavra, &mut atual),
            _ => {
                palavra.push(c);
                tem_palavra = true;
            }
        }
    }
    if aspas.is_some() {
        return Err("Faltou fechar as aspas.".into());
    }
    fechar(&mut palavra, &mut tem_palavra, &mut atual);
    if atual.is_empty() {
        return Err(if etapas.is_empty() { "Comando vazio.".into() } else { "Pipe sem comando de um dos lados.".into() });
    }
    etapas.push(atual);
    Ok(etapas)
}

fn opcao_proibida(programa: &str, arg: &str) -> bool {
    let nome = arg.split('=').next().unwrap_or(arg);
    let curta = arg.starts_with('-') && !arg.starts_with("--") && arg.len() > 1;
    // Opção curta pode vir grudada no valor ou junto de outras: `-ox.txt`, `-ro`, `-5f`.
    let tem_letra = |letras: &str| curta && arg[1..].chars().any(|c| letras.contains(c));
    let longa_de = |lista: &[&str]| nome.starts_with("--") && nome.len() >= 3 && lista.iter().any(|p| p.starts_with(nome));
    if longa_de(&LONGAS_PROIBIDAS) {
        return true;
    }
    match programa {
        "find" => ACOES_DO_FIND.contains(&nome),
        // `tail -f` nunca termina.
        "tail" => tem_letra("fF") || longa_de(&["--follow", "--retry"]),
        // `git grep -O<programa>` abre os arquivos achados com o programa (executa).
        "git" => tem_letra("O"),
        _ => false,
    }
}

/// O `sort` e o `uniq` têm opções que gravam arquivo (`-o`, `uniq entrada saida`) e que
/// executam programa (`--compress-program`). Para eles vale uma lista do que pode, e não do
/// que não pode: `sort` com ordenação e chave, `uniq` só com as letras de contar e filtrar.
fn valida_sort_e_uniq(programa: &str, args: &[String]) -> Result<(), String> {
    let (letras, longas): (&str, &[&str]) = match programa {
        "sort" => (
            "rnufbhVMgs",
            &["--reverse", "--numeric-sort", "--unique", "--ignore-case", "--human-numeric-sort", "--version-sort", "--key", "--field-separator", "--stable"],
        ),
        _ => ("cdui", &["--count", "--repeated", "--unique", "--ignore-case"]),
    };
    for a in args {
        let ok = if let Some(longa) = a.strip_prefix("--") {
            let nome = format!("--{}", longa.split('=').next().unwrap_or(longa));
            longas.contains(&nome.as_str())
        } else if let Some(curta) = a.strip_prefix('-') {
            // `-k2,2` e `-t:` levam o valor grudado; o resto são letras da lista.
            (programa == "sort" && (curta.starts_with('k') || curta.starts_with('t')))
                || (!curta.is_empty() && curta.chars().all(|c| letras.contains(c)))
        } else {
            // Posicional: no sort é arquivo de entrada; no uniq o segundo seria o de saída.
            programa == "sort"
        };
        if !ok {
            return Err(format!(
                "`{} {}` não é aceito: no {} só passam {}.",
                programa,
                a,
                programa,
                if programa == "sort" { "as opções de ordenar e de chave" } else { "-c, -d, -u e -i, num pipe" }
            ));
        }
    }
    Ok(())
}

fn valida_git(args: &[String]) -> Result<(), String> {
    let mut resto = args.iter().map(String::as_str).peekable();
    while let Some(a) = resto.peek() {
        match *a {
            "--no-pager" | "-P" | "--no-optional-locks" => {
                resto.next();
            }
            _ if a.starts_with('-') => {
                return Err(format!("A opção global `{}` do git não é liberada aqui.", a));
            }
            _ => break,
        }
    }
    let sub = resto.next().ok_or("Diga qual subcomando do git (status, log, diff...).")?;
    if !SUBCOMANDOS_DO_GIT.contains(&sub) {
        return Err(format!("`git {}` muda o repositório ou não é uma leitura conhecida.", sub));
    }
    let depois: Vec<&str> = resto.collect();
    let so_opcoes_de_lista = |permitidas: &[&str]| {
        depois.iter().all(|a| permitidas.iter().any(|p| a == p || a.starts_with(&format!("{}=", p))))
    };
    // Com `--list`, o resto só pode ser padrão de nome ou opção de listagem.
    let lista_com_padroes = |permitidas: &[&str]| {
        depois.iter().all(|a| !a.starts_with('-') || permitidas.iter().any(|p| a == p || a.starts_with(&format!("{}=", p))))
    };
    const LISTAGEM_DE_BRANCH: [&str; 14] = [
        "-a", "-r", "-v", "-vv", "--all", "--remotes", "--show-current", "--merged", "--no-merged", "--contains",
        "--sort", "--format", "--no-color", "--list",
    ];
    const LISTAGEM_DE_TAG: [&str; 9] =
        ["-l", "--list", "-n", "--sort", "--format", "--contains", "--merged", "--no-merged", "--points-at"];
    let ok = match sub {
        "branch" => so_opcoes_de_lista(&LISTAGEM_DE_BRANCH) || (depois.contains(&"--list") && lista_com_padroes(&LISTAGEM_DE_BRANCH)),
        "tag" => depois.is_empty() || (matches!(depois.first(), Some(&"-l") | Some(&"--list")) && lista_com_padroes(&LISTAGEM_DE_TAG)),
        "remote" => depois.is_empty() || depois == ["-v"],
        "worktree" => depois.first() == Some(&"list"),
        "stash" => matches!(depois.first(), Some(&"list") | Some(&"show")),
        "reflog" => depois.is_empty() || depois.first() == Some(&"show"),
        _ => true,
    };
    if ok {
        Ok(())
    } else {
        Err(format!("Esse uso de `git {}` pode mudar o repositório.", sub))
    }
}

fn validar_etapas(etapas: &[Vec<String>]) -> Result<(), String> {
    for (i, etapa) in etapas.iter().enumerate() {
        let programa = etapa[0].as_str();
        if !PROGRAMAS.contains(&programa) {
            return Err(format!(
                "`{}` não está entre as leituras liberadas ({}). Para conversar com o Claude, use o terminal integrado.",
                programa,
                PROGRAMAS.join(", ")
            ));
        }
        let args = &etapa[1..];
        if let Some(a) = args.iter().find(|a| opcao_proibida(programa, a)) {
            return Err(format!("`{} {}` escreve arquivo, executa programa ou não termina.", programa, a));
        }
        match programa {
            "git" => valida_git(args)?,
            "sort" | "uniq" => valida_sort_e_uniq(programa, args)?,
            _ => {}
        }
        if programa == "uniq" && i == 0 {
            return Err("`uniq` só é aceito depois de um pipe (ex: git log | sort | uniq -c).".into());
        }
    }
    Ok(())
}

/// Confere se o comando é uma leitura. Aceita pipe (`git log | head`); não aceita encadear,
/// redirecionar, substituir comando nem variável.
pub fn validar_comando_somente_leitura(comando: &str) -> Result<(), String> {
    validar_etapas(&dividir_em_etapas(comando.trim())?)
}

pub struct SaidaDoComando {
    pub stdout: String,
    pub stderr: String,
    pub codigo: i32,
}

const LIMITE_DE_SAIDA: usize = 256 * 1024;

fn ler_tudo(mut leitor: impl Read + Send + 'static) -> thread::JoinHandle<String> {
    thread::spawn(move || {
        let mut bytes = Vec::new();
        let mut bloco = [0u8; 8192];
        while let Ok(n) = leitor.read(&mut bloco) {
            if n == 0 {
                break;
            }
            if bytes.len() < LIMITE_DE_SAIDA {
                bytes.extend_from_slice(&bloco[..n]);
            }
        }
        let mut texto = String::from_utf8_lossy(&bytes).to_string();
        if bytes.len() >= LIMITE_DE_SAIDA {
            texto.push_str("\n[saída cortada em 256 KB]");
        }
        texto
    })
}

/// Mata cada etapa e o grupo de processos dela (o que ela tiver aberto também morre).
fn derrubar(filhos: &mut [Child]) {
    for filho in filhos.iter_mut() {
        let _ = Command::new("/bin/kill").args(["-KILL", "--", &format!("-{}", filho.id())]).status();
        let _ = filho.kill();
    }
    for filho in filhos.iter_mut() {
        let _ = filho.wait();
    }
}

/// Valida e roda o comando na pasta, sem shell, com tempo máximo.
pub fn executar(pasta: &Path, comando: &str, limite: Duration) -> SaidaDoComando {
    let falha = |motivo: String| SaidaDoComando { stdout: String::new(), stderr: motivo, codigo: 126 };
    let etapas = match dividir_em_etapas(comando.trim()) {
        Ok(e) => e,
        Err(m) => return falha(m),
    };
    if let Err(m) = validar_etapas(&etapas) {
        return falha(m);
    }
    let caminho = format!("/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:{}", std::env::var("PATH").unwrap_or_default());
    let mut filhos: Vec<Child> = Vec::new();
    let mut erros = Vec::new();
    let mut saida = None;
    let mut entrada_da_proxima = None;
    for (i, etapa) in etapas.iter().enumerate() {
        let mut cmd = Command::new(&etapa[0]);
        cmd.args(&etapa[1..])
            .current_dir(pasta)
            .env("PATH", &caminho)
            .env("GIT_OPTIONAL_LOCKS", "0")
            .env("GIT_PAGER", "cat")
            .env("PAGER", "cat")
            .process_group(0)
            .stdin(entrada_da_proxima.take().map(Stdio::from).unwrap_or_else(Stdio::null))
            .stdout(Stdio::piped())
            .stderr(Stdio::piped());
        let mut filho = match cmd.spawn() {
            Ok(f) => f,
            Err(e) => {
                derrubar(&mut filhos);
                return SaidaDoComando { stdout: String::new(), stderr: format!("Falha ao iniciar `{}`: {}", etapa[0], e), codigo: 127 };
            }
        };
        erros.push(ler_tudo(filho.stderr.take().expect("stderr")));
        if i + 1 < etapas.len() {
            entrada_da_proxima = filho.stdout.take();
        } else {
            saida = Some(ler_tudo(filho.stdout.take().expect("stdout")));
        }
        filhos.push(filho);
    }

    let inicio = Instant::now();
    let codigo = loop {
        let mut todos = true;
        let mut ultimo = None;
        for (i, filho) in filhos.iter_mut().enumerate() {
            match filho.try_wait() {
                Ok(Some(status)) if i + 1 == etapas.len() => ultimo = Some(status.code().unwrap_or(1)),
                Ok(Some(_)) => {}
                _ => todos = false,
            }
        }
        if todos {
            break ultimo.unwrap_or(1);
        }
        if inicio.elapsed() >= limite {
            derrubar(&mut filhos);
            break 124;
        }
        thread::sleep(Duration::from_millis(25));
    };
    let mut stderr: String = erros.into_iter().map(|e| e.join().unwrap_or_default()).collect::<Vec<_>>().join("");
    if codigo == 124 {
        stderr.push_str(&format!("\n[tempo esgotado: o comando passou de {}s e foi encerrado]", limite.as_secs()));
    }
    SaidaDoComando {
        stdout: saida.map(|s| s.join().unwrap_or_default()).unwrap_or_default(),
        stderr,
        codigo,
    }
}

#[cfg(test)]
#[path = "readonly_terminal_tests.rs"]
mod tests;
