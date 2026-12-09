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
| E1.1 | Ler o cadastro | nada | código | UC13 |\n\
| E1.2 | A lista | E1.1 | código | UC01 |\n\
| E1.3 | Escolher o plano | `E1.1` | código | |\n\
| E1.4 | O detalhe | E1.1, E1.2 | código | |\n\
| E2.1 | Os pedidos | E1.1 e E1.2 | código | |\n\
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
    escreve(&raiz, "construcao/tarefas/E1.1/feito.txt", "fim: 2026-12-08 15:51\nfeature/e1-1-cadastro, PR #12: o cadastro lido\n");
    escreve(&raiz, "construcao/tarefas/E1.2/dono.txt", "quem: agente B\ninicio: 2026-12-09 08:00\n");
    escreve(&raiz, "construcao/tarefas/E1.2/notas.txt", "2026-12-09 09:00 começou pela API\n2026-12-09 12:29 PR #48 aberto, revisão rodando\n\n");
    escreve(&raiz, "construcao/tarefas/.largadas/E2.1-20261208-231142/dono.txt", "quem: agente C\n");
    escreve(&raiz, "construcao/tarefas/.largadas/E2.10-20261208-231142/dono.txt", "quem: agente C\n");

    let q = ler(std::slice::from_ref(&raiz)).expect("o quadro");
    assert_eq!(q.arquivo, "construcao/QUADRO.md");
    assert_eq!(q.raiz, raiz.canonicalize().unwrap().to_string_lossy());
    assert_eq!(q.tarefas.iter().map(|t| t.id.as_str()).collect::<Vec<_>>(), ["E1.1", "E1.2", "E1.3", "E1.4", "E2.1", "REV"]);

    let feita = tarefa(&q, "E1.1");
    assert_eq!((feita.titulo.as_str(), feita.tipo.as_str(), feita.pasta), ("Ler o cadastro", "código", true));
    assert!(feita.depende.is_empty());
    assert_eq!((feita.quem.as_str(), feita.inicio.as_str()), ("agente A", "2026-12-08 12:33"));
    assert_eq!((feita.fim.as_str(), feita.resumo.as_str()), ("2026-12-08 15:51", "feature/e1-1-cadastro, PR #12: o cadastro lido"));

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

/// Regressão (revisão da H16.1): o `feito.txt` que não é UTF-8 ou passa do limite fazia a tarefa
/// feita parecer em andamento, com as 3 h sem nota; e a última linha sem data das notas fazia
/// contar as 3 h desde que a tarefa foi pega.
#[test]
fn a_feita_ilegivel_continua_feita_e_a_nota_e_a_ultima_com_data() {
    let raiz = pasta("ilegivel");
    escreve(&raiz, "construcao/QUADRO.md", QUADRO);
    fs::create_dir_all(raiz.join("construcao/tarefas/E1.1")).unwrap();
    fs::write(raiz.join("construcao/tarefas/E1.1/feito.txt"), b"fim: 2026-12-09 10:00\nconclu\xedda, PR #5\n").unwrap();
    escreve(&raiz, "construcao/tarefas/E1.2/feito.txt", &"x".repeat(1_100_000));
    escreve(&raiz, "construcao/tarefas/E1.3/notas.txt", "2026-12-09 12:00 PR aberto\ncontinua sem data\n");
    let longas = format!("{}2026-12-09 11:00 a última com data\n", "2026-12-08 09:00 nota antiga\n".repeat(60_000));
    escreve(&raiz, "construcao/tarefas/E1.4/notas.txt", &longas);

    let q = ler(std::slice::from_ref(&raiz)).expect("o quadro");
    assert_eq!((tarefa(&q, "E1.1").fim.as_str(), tarefa(&q, "E1.1").resumo.as_str()), ("2026-12-09 10:00", "conclu\u{fffd}da, PR #5"));
    assert_eq!(tarefa(&q, "E1.2").fim, "sem data", "o feito.txt grande demais ainda diz que a tarefa terminou");
    assert_eq!((tarefa(&q, "E1.3").ultima_nota.as_str(), tarefa(&q, "E1.3").notas), ("2026-12-09 12:00 PR aberto", 2));
    assert_eq!(tarefa(&q, "E1.4").ultima_nota, "2026-12-09 11:00 a última com data", "as notas longas são lidas pelo fim");
}

/// Regressão (revisão da H16.1): o primeiro Markdown com a tabela virava o quadro, mesmo sendo o
/// exemplo de um guia ao lado; o ID repetido em duas tabelas dava dois cartões; o ID com hífen
/// contava como suas as largadas de outro; o ID começando com ponto era lido como pasta.
#[test]
fn o_quadro_e_o_que_tem_as_tarefas_pegas_e_cada_id_conta_uma_vez() {
    let raiz = pasta("escolha");
    escreve(&raiz, "construcao/COMO-USAR.md", "| ID | Tarefa | Depende de |\n|---|---|---|\n| E0.1 | exemplo | nada |\n");
    escreve(&raiz, "construcao/QUADRO.md", &format!("{QUADRO}\n| ID | Tarefa | Depende de |\n|---|---|---|\n| E1.1 | de novo | nada |\n| API | A interface | nada |\n| .largadas | x | nada |\n"));
    escreve(&raiz, "construcao/tarefas/E1.1/dono.txt", "quem: agente A\n");
    escreve(&raiz, "construcao/tarefas/.largadas/API-2-20261208-231142/dono.txt", "quem: agente C\n");
    escreve(&raiz, "construcao/tarefas/.largadas/API-20261208-231142/dono.txt", "quem: agente C\n");

    let q = ler(std::slice::from_ref(&raiz)).expect("o quadro");
    assert_eq!(q.arquivo, "construcao/QUADRO.md");
    assert_eq!(q.tarefas.iter().map(|t| t.id.as_str()).collect::<Vec<_>>(), ["E1.1", "E1.2", "E1.3", "E1.4", "E2.1", "REV", "API"]);
    assert_eq!((tarefa(&q, "E1.1").titulo.as_str(), tarefa(&q, "API").largadas), ("Ler o cadastro", 1));
}

/// Regressão (revisão da H16.1): o traço, "nenhum", a barra e o "E" maiúsculo nas dependências,
/// a barra escapada no título, e os cabeçalhos "Tarefas", "Dependências" e "__ID__".
#[test]
fn as_variacoes_da_tabela() {
    let raiz = pasta("variacoes");
    escreve(&raiz, "construcao/QUADRO.md", "| __ID__ | Tarefas | Dependências |\n|---|---|---|\n\
| A1 | Um título com \\| barra | — |\n| A2 | Outra | nenhum |\n| A3 | Mais uma | A1 / A2 |\n| A4 | E outra | A1 E A2 |\n");
    fs::create_dir_all(raiz.join("construcao/tarefas")).unwrap();
    let q = ler(std::slice::from_ref(&raiz)).expect("o quadro");
    assert_eq!(tarefa(&q, "A1").titulo, "Um título com | barra");
    assert!(tarefa(&q, "A1").depende.is_empty() && tarefa(&q, "A2").depende.is_empty());
    assert_eq!((tarefa(&q, "A3").depende.clone(), tarefa(&q, "A4").depende.clone()), (vec!["A1".to_string(), "A2".to_string()], vec!["A1".to_string(), "A2".to_string()]));
}

/// O link simbólico que sai do projeto não é seguido: o quadro, a pasta de tarefas e as largadas.
#[cfg(unix)]
#[test]
fn o_link_simbolico_para_fora_nao_e_seguido() {
    use std::os::unix::fs::symlink;
    let base = pasta("links");
    let raiz = base.join("projeto");
    escreve(&base, "fora/QUADRO.md", QUADRO);
    escreve(&base, "fora/.largadas/E1.1-20261208-231142/dono.txt", "quem: x\n");
    fs::create_dir_all(raiz.join("construcao/tarefas")).unwrap();
    symlink(base.join("fora/QUADRO.md"), raiz.join("construcao/QUADRO.md")).unwrap();
    assert_eq!(ler(std::slice::from_ref(&raiz)), None, "o quadro de fora não é lido");

    fs::remove_file(raiz.join("construcao/QUADRO.md")).unwrap();
    escreve(&raiz, "construcao/QUADRO.md", QUADRO);
    symlink(base.join("fora/.largadas"), raiz.join("construcao/tarefas/.largadas")).unwrap();
    let q = ler(std::slice::from_ref(&raiz)).expect("o quadro");
    assert_eq!(tarefa(&q, "E1.1").largadas, 0, "as largadas de fora não contam");

    let outro = base.join("outro");
    escreve(&outro, "construcao/QUADRO.md", QUADRO);
    symlink(base.join("fora"), outro.join("construcao/tarefas")).unwrap();
    assert_eq!(ler(&[outro]), None, "a pasta de tarefas que é link não vale");
}

/// Os cenários da H16.2: as perguntas ao lado do quadro e os achados da supervisão de cada tarefa.
#[test]
fn as_perguntas_e_a_supervisao_vem_com_o_quadro() {
    let base = pasta("perguntas");
    let raiz = base.join("projeto");
    escreve(&raiz, "construcao/QUADRO.md", QUADRO);
    fs::create_dir_all(raiz.join("construcao/tarefas")).unwrap();
    escreve(&raiz, "construcao/perguntas.md", "## 09/12/2026 · E2.4 · O atalho\n\n**A pergunta.** Fica?\n");
    escreve(&raiz, "construcao/supervisao/E1.2.md", "# Supervisão da E1.2\n\n1. Falta o teste.\n");
    escreve(&raiz, "construcao/supervisao/E1.1.md", "  \n");
    escreve(&raiz, "construcao/supervisao/AVALIACAO.md", "# Avaliação geral\n");
    escreve(&base, "fora/E1.3.md", "não era para ler\n");
    #[cfg(unix)]
    std::os::unix::fs::symlink(base.join("fora/E1.3.md"), raiz.join("construcao/supervisao/E1.3.md")).unwrap();

    let q = ler(std::slice::from_ref(&raiz)).expect("o quadro");
    assert_eq!((q.arquivo_de_perguntas.as_str(), q.perguntas.as_str()), ("construcao/perguntas.md", "## 09/12/2026 · E2.4 · O atalho\n\n**A pergunta.** Fica?\n"));
    assert_eq!(q.supervisao, [AchadoDaSupervisao { id: "E1.2".into(), arquivo: "construcao/supervisao/E1.2.md".into(), texto: "# Supervisão da E1.2\n\n1. Falta o teste.\n".into() }]);

    // Regressão (revisão da H16.2): as perguntas grandes demais voltavam vazias, como se nada
    // esperasse o dono; agora voltam marcadas como ilegíveis.
    escreve(&raiz, "construcao/perguntas.md", &"x".repeat(1_100_000));
    let q = ler(std::slice::from_ref(&raiz)).expect("o quadro");
    assert_eq!((q.arquivo_de_perguntas.as_str(), q.perguntas.as_str(), q.perguntas_ilegiveis), ("construcao/perguntas.md", "", true));

    fs::remove_file(raiz.join("construcao/perguntas.md")).unwrap();
    fs::create_dir_all(raiz.join("construcao/perguntas.md")).unwrap();
    let q = ler(&[raiz]).expect("o quadro");
    assert_eq!((q.arquivo_de_perguntas.as_str(), q.perguntas.as_str(), q.perguntas_ilegiveis), ("", "", false), "a pasta com o nome não é o arquivo");
}
