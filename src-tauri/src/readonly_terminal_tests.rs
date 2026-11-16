//! Testes da leitura rápida: o que passa, o que é barrado, o pipe sem shell e o tempo máximo.

use super::*;

#[test]
fn leituras_passam() {
    for c in [
        "git status -s",
        "git log --oneline -n 5 | head -3",
        "git diff HEAD -- apps/web/src/lib/som.ts",
        "git branch -a",
        "git worktree list",
        "ls -la apps/web",
        "grep -rn \"useSossego\" apps/web/src",
        "grep -f padroes.txt arquivo.ts",
        "grep \"a;b|c\" x.ts",
        "tail -n 50 coverage/onda-30/final.json",
        "git log --follow --oneline -- apps/web/src/lib/som.ts",
        "git log --pretty=format:%h",
        "git branch --list 'feature*'",
        "git tag -l --sort=-creatordate",
        "git log --oneline | sort | uniq -c",
        "sort -k2 -rn lista.txt",
    ] {
        assert!(validar_comando_somente_leitura(c).is_ok(), "{} devia passar: {:?}", c, validar_comando_somente_leitura(c));
    }
}

#[test]
fn o_que_muda_a_worktree_ou_executa_programa_e_barrado() {
    for c in [
        "rm -rf apps",
        "git checkout .",
        "git reset --hard",
        "git status; rm -rf apps",
        "git status && git clean -fd",
        "git log > saida.txt",
        "git diff --output=x.patch",
        "git diff --outp=x.patch",
        "git -c core.pager=sh log",
        "git branch -D main",
        "git branch nova-branch",
        "git branch --list -D main",
        "git stash",
        "git tag -l -d v1",
        "git reflog --expire=now",
        "git grep -Osh -l .",
        "git grep --open-files-in-pager=vim x",
        "find . -name '*.ts' -delete",
        "find . -del''ete",
        "tail -f log.txt",
        "tail -5f log.txt",
        "echo $(rm -rf x)",
        "pnpm install",
        "claude -p oi",
        "sed -i s/a/b/ x.ts",
        "cat x | sh",
        "sort -ox.txt a.txt",
        "sort -ro saida.txt a.txt",
        "sort -\"o\"x.txt a.txt",
        "sort --o=saida.txt a.txt",
        "sort --compress-program=./x.sh grande.txt",
        "sort -T . grande.txt",
        "uniq a.txt b.txt",
        "cat a.txt | uniq - alvo.ts",
        "uniq lib/som*",
        "rg --hostname-bin=./x.sh x",
        "tree -R -H . -L 1",
        "file -C -m magia",
        "grep 'aspas sem fechar",
    ] {
        assert!(validar_comando_somente_leitura(c).is_err(), "{} devia ser barrado", c);
    }
}

#[test]
fn sem_shell_o_curinga_chega_literal_e_o_pipe_funciona() {
    let pasta = std::env::temp_dir().join(format!("dual-track-leitura-{}", std::process::id()));
    std::fs::create_dir_all(&pasta).unwrap();
    std::fs::write(pasta.join("a.txt"), "b\na\nb\n").unwrap();
    let saida = executar(&pasta, "cat a.txt | sort | uniq -c", Duration::from_secs(5));
    assert_eq!(saida.codigo, 0, "{}", saida.stderr);
    assert!(saida.stdout.contains("2 b"));
    // Sem shell, `*.txt` não vira a lista de arquivos.
    let saida = executar(&pasta, "cat *.txt", Duration::from_secs(5));
    assert_ne!(saida.codigo, 0);
    std::fs::remove_dir_all(&pasta).ok();
}

#[test]
fn o_tempo_maximo_derruba_o_pipe_inteiro() {
    // Antes só o /bin/sh morria; o `cat` e o `wc` seguiam vivos e a leitura nunca voltava.
    let pasta = std::env::temp_dir();
    let inicio = Instant::now();
    let saida = executar(&pasta, "cat /dev/zero | wc -c", Duration::from_millis(400));
    assert_eq!(saida.codigo, 124);
    assert!(inicio.elapsed() < Duration::from_secs(5), "demorou {:?}", inicio.elapsed());
    assert!(saida.stderr.contains("tempo esgotado"));

    let saida = executar(&pasta, "echo ola", Duration::from_secs(5));
    assert_eq!(saida.codigo, 0);
    assert_eq!(saida.stdout.trim(), "ola");
}
