//! Testes do quadro de construção (história H16.1 do mapa, UC26): as tarefas da tabela, o que
//! cada pasta de tarefa diz, o quadro que não existe, o ID que sairia da pasta e o quadro fora
//! do git, lido da pasta principal do repositório.

use super::*;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

fn pasta(nome: &str) -> PathBuf {
    let base = std::env::temp_dir().join(format!("dual-track-quadro-{}-{}", nome, std::process::id()));
    let _ = fs::remove_dir_all(&base);
    fs::create_dir_all(&base).unwrap();
    base
}

fn escreve(raiz: &Path, caminho: &str, texto: &str) {
    let completo = raiz.join(caminho);
    fs::create_dir_all(completo.parent().unwrap()).unwrap();
    fs::write(completo, texto).unwrap();
}

const QUADRO: &str = "# Quadro\n\nTexto antes da tabela.\n\n| ID | Tarefa | Depende de | Tipo | Ler antes |\n|---|---|---|---|---|\n\
| E1.1 | Ler os preços | nada | código | UC13 |\n\
| E1.2 | A lista | E1.1 | código | UC01 |\n\
| E1.3 | Escolher o lugar | `E1.1` | código | |\n\
| E1.4 | O detalhe | E1.1, E1.2 | código | |\n\
| E2.1 | Os produtos | E1.1 e E1.2 | código | |\n\
| REV | Revisão final | o PR #8 | revisão | |\n\nTexto depois.\n";

fn tarefa<'a>(q: &'a QuadroDeConstrucao, id: &str) -> &'a TarefaDoQuadro {
    q.tarefas.iter().find(|t| t.id == id).unwrap_or_else(|| panic!("sem {id}"))
}

/// Os cenários da tarefa feita, da pega com a última nota, da livre, da que espera e da largada.
#[test]
fn o_quadro_traz_cada_tarefa_com_os_arquivos_dela() {
    let raiz = pasta("tarefas");
    escreve(&raiz, "construcao/QUADRO.md", QUADRO);
    escreve(&raiz, "construcao/tarefas/E1.1/dono.txt", "quem: agente A\ninicio: 2026-12-08 12:33\n");
    escreve(&raiz, "construcao/tarefas/E1.1/feito.txt", "fim: 2026-12-08 15:51\nfeature/e1-1-precos, PR #12: os preços lidos\n");
    escreve(&raiz, "construcao/tarefas/E1.2/dono.txt", "quem: agente B\ninicio: 2026-12-09 08:00\n");
    escreve(&raiz, "construcao/tarefas/E1.2/notas.txt", "2026-12-09 09:00 começou pela API\n2026-12-09 12:29 PR #48 aberto, revisão rodando\n\n");
    escreve(&raiz, "construcao/tarefas/.largadas/E2.1-20261208-231142/dono.txt", "quem: agente C\n");
    escreve(&raiz, "construcao/tarefas/.largadas/E2.10-20261208-231142/dono.txt", "quem: agente C\n");

    let q = ler(std::slice::from_ref(&raiz)).expect("o quadro");
    assert_eq!(q.arquivo, "construcao/QUADRO.md");
    assert_eq!(q.raiz, raiz.canonicalize().unwrap().to_string_lossy());
    assert_eq!(q.tarefas.iter().map(|t| t.id.as_str()).collect::<Vec<_>>(), ["E1.1", "E1.2", "E1.3", "E1.4", "E2.1", "REV"]);

    let feita = tarefa(&q, "E1.1");
    assert_eq!((feita.titulo.as_str(), feita.tipo.as_str(), feita.pasta), ("Ler os preços", "código", true));
    assert!(feita.depende.is_empty());
    assert_eq!((feita.quem.as_str(), feita.inicio.as_str()), ("agente A", "2026-12-08 12:33"));
    assert_eq!((feita.fim.as_str(), feita.resumo.as_str()), ("2026-12-08 15:51", "feature/e1-1-precos, PR #12: os preços lidos"));

    let pega = tarefa(&q, "E1.2");
    assert_eq!((pega.quem.as_str(), pega.notas, pega.ultima_nota.as_str()), ("agente B", 2, "2026-12-09 12:29 PR #48 aberto, revisão rodando"));
    assert_eq!((pega.fim.as_str(), pega.depende.clone()), ("", vec!["E1.1".to_string()]));

    let livre = tarefa(&q, "E1.3");
    assert_eq!((livre.pasta, livre.quem.as_str(), livre.depende.clone()), (false, "", vec!["E1.1".to_string()]));
    assert_eq!(tarefa(&q, "E1.4").depende, ["E1.1", "E1.2"]);
    assert_eq!((tarefa(&q, "E2.1").depende.clone(), tarefa(&q, "E2.1").largadas), (vec!["E1.1".to_string(), "E1.2".to_string()], 1));
    // O texto que não é ID continua dependência, e a tarefa espera por ele: o painel não a solta.
    assert_eq!(tarefa(&q, "REV").depende, ["o PR #8"]);
}

/// O cenário "sem quadro, o Kanban fica como era".
#[test]
fn sem_a_tabela_ou_sem_a_pasta_de_tarefas_nao_ha_quadro() {
    let sem_tarefas = pasta("sem-tarefas");
    escreve(&sem_tarefas, "construcao/QUADRO.md", QUADRO);
    assert_eq!(ler(&[sem_tarefas]), None);

    let sem_tabela = pasta("sem-tabela");
    escreve(&sem_tabela, "construcao/QUADRO.md", "| ID | Tarefa | Tipo |\n|---|---|---|\n| E1.1 | x | y |\n");
    fs::create_dir_all(sem_tabela.join("construcao/tarefas")).unwrap();
    assert_eq!(ler(&[sem_tabela]), None);

    // Na pasta escondida, nas de dependência e em segundo nível, o quadro não é procurado.
    let longe = pasta("longe");
    for p in [".claude", "node_modules", "docs/fundo"] {
        escreve(&longe, &format!("{p}/QUADRO.md"), QUADRO);
        fs::create_dir_all(longe.join(p).join("tarefas")).unwrap();
    }
    assert_eq!(ler(std::slice::from_ref(&longe)), None);

    // Na raiz, ao lado de tarefas/, vale.
    escreve(&longe, "QUADRO.md", QUADRO);
    fs::create_dir_all(longe.join("tarefas")).unwrap();
    assert_eq!(ler(&[longe]).map(|q| q.arquivo), Some("QUADRO.md".to_string()));
}

/// O cenário "o ID que sai da pasta não é lido", e o link simbólico que sai do quadro.
#[test]
fn o_id_ou_o_link_que_sai_da_pasta_nao_e_lido() {
    let base = pasta("fora");
    let raiz = base.join("projeto");
    escreve(&raiz, "construcao/QUADRO.md", "| ID | Tarefa | Depende de |\n|---|---|---|\n| ../segredo | a | nada |\n| .. | b | nada |\n| . | c | nada |\n| a/b | d | nada |\n| E9.9 | e | nada |\n| E9.8 | f | nada |\n");
    fs::create_dir_all(raiz.join("construcao/tarefas/E9.8")).unwrap();
    escreve(&base, "segredo/feito.txt", "fim: 2026-12-08 15:51\nnão era para ler\n");
    escreve(&base, "outra/feito.txt", "fim: 2026-12-08 15:51\nnão era para ler\n");
    #[cfg(unix)]
    {
        std::os::unix::fs::symlink(base.join("outra"), raiz.join("construcao/tarefas/E9.9")).unwrap();
        std::os::unix::fs::symlink(base.join("outra/feito.txt"), raiz.join("construcao/tarefas/E9.8/feito.txt")).unwrap();
    }

    let q = ler(&[raiz]).expect("o quadro");
    assert_eq!(q.tarefas.iter().map(|t| t.id.as_str()).collect::<Vec<_>>(), ["E9.9", "E9.8"]);
    let link_da_pasta = tarefa(&q, "E9.9");
    assert_eq!((link_da_pasta.pasta, link_da_pasta.fim.as_str()), (false, ""));
    let link_do_arquivo = tarefa(&q, "E9.8");
    assert_eq!((link_do_arquivo.pasta, link_do_arquivo.fim.as_str()), (true, ""));
}

fn git(dir: &Path, args: &[&str]) {
    let ok = Command::new("git").arg("-C").arg(dir).args(["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false"]).args(args).output().unwrap();
    assert!(ok.status.success(), "{:?}: {}", args, String::from_utf8_lossy(&ok.stderr));
}

/// O cenário "o quadro fora do git é lido da pasta principal".
#[test]
fn o_quadro_da_pasta_principal_vale_para_outra_worktree() {
    let base = pasta("worktree");
    let principal = base.join("projeto");
    fs::create_dir_all(&principal).unwrap();
    git(&principal, &["init", "-q", "-b", "main"]);
    escreve(&principal, ".gitignore", "construcao/\n");
    git(&principal, &["add", "."]);
    git(&principal, &["commit", "-q", "-m", "inicio"]);
    escreve(&principal, "construcao/QUADRO.md", QUADRO);
    fs::create_dir_all(principal.join("construcao/tarefas")).unwrap();
    let outra = base.join("projeto-wt");
    git(&principal, &["worktree", "add", "-q", "-b", "feature/e1-2-lista", outra.to_str().unwrap()]);

    let lidas = raizes(&outra);
    assert_eq!(lidas.first().map(|p| p.canonicalize().unwrap()), Some(principal.canonicalize().unwrap()));
    assert_eq!(ler(&lidas).map(|q| q.tarefas.len()), Some(6));
}
