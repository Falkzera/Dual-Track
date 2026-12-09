//! Testes das imagens da UML por diagrama (H17.1, UC25), os consertos da revisão independente:
//! cada bloco Mermaid tem a imagem dele ou nenhuma, a ficha pela estrutura e não pela frase, as
//! cercas do Markdown, o link com acento ou entre sinais e a imagem gerada de novo.

use crate::uml::{contar, listar, ListaDaUml};
use crate::uml_imagens::diagramas;
use std::fs;
use std::path::{Path, PathBuf};

const MERMAID: &str = "```mermaid\nflowchart LR\n  a --> b\n```\n";

fn projeto(nome: &str) -> PathBuf {
    let raiz = std::env::temp_dir().join(format!("dual-track-uml-img-{}-{}", nome, std::process::id()));
    let _ = fs::remove_dir_all(&raiz);
    fs::create_dir_all(&raiz).unwrap();
    raiz
}

fn escreve(raiz: &Path, caminho: &str, texto: &str) {
    let completo = raiz.join(caminho);
    fs::create_dir_all(completo.parent().unwrap()).unwrap();
    fs::write(completo, texto).unwrap();
}

fn doc<'a>(lista: &'a ListaDaUml, caminho: &str) -> &'a crate::uml::DocumentoDaUml {
    lista.documentos.iter().find(|d| d.caminho == caminho).unwrap_or_else(|| panic!("sem {caminho}"))
}

fn por_diagrama(lista: &ListaDaUml, caminho: &str) -> Vec<Option<String>> {
    doc(lista, caminho).diagramas.iter().map(|i| i.as_ref().map(|i| i.caminho.clone())).collect()
}

fn outras(lista: &ListaDaUml, caminho: &str) -> Vec<String> {
    doc(lista, caminho).outras.iter().map(|i| i.caminho.clone()).collect()
}

/// Antes, a imagem do primeiro diagrama, ou uma captura de tela citada, dava o documento todo
/// como desenhado, e o diagnóstico dizia pronto com diagramas sem imagem.
#[test]
fn cada_diagrama_tem_a_imagem_dele_ou_nenhuma() {
    let raiz = projeto("por-diagrama");
    escreve(&raiz, "docs/uml/classes.md", &format!("# Classes\n\n{MERMAID}{MERMAID}{MERMAID}"));
    escreve(&raiz, "docs/uml/imagens/classes-1.png", "png");
    escreve(&raiz, "docs/uml/tela.md", &format!("# Tela\n\n{MERMAID}\n![a tela](imagens/captura.png)\n"));
    escreve(&raiz, "docs/uml/imagens/captura.png", "png");
    escreve(&raiz, "docs/uml/a.md", &format!("# A\n\n{MERMAID}"));
    escreve(&raiz, "docs/uml/imagens/a.png", "png");
    escreve(&raiz, "docs/uml/imagens/a.svg", "<svg/>");
    escreve(&raiz, "docs/uml/casos-de-uso/b.md", &format!("# B\n\n{MERMAID}\nImagem: [b](../imagens/b.svg)\n"));
    escreve(&raiz, "docs/uml/imagens/b.svg", "<svg/>");

    let lista = listar(&raiz);
    assert_eq!(por_diagrama(&lista, "docs/uml/classes.md"), [Some("docs/uml/imagens/classes-1.png".to_string()), None, None]);
    assert_eq!((por_diagrama(&lista, "docs/uml/tela.md"), outras(&lista, "docs/uml/tela.md")), (vec![None], vec!["docs/uml/imagens/captura.png".to_string()]));
    assert_eq!((por_diagrama(&lista, "docs/uml/a.md"), outras(&lista, "docs/uml/a.md")), (vec![Some("docs/uml/imagens/a.png".to_string())], vec![]));
    assert_eq!(por_diagrama(&lista, "docs/uml/casos-de-uso/b.md"), [Some("docs/uml/imagens/b.svg".to_string())]);
    let uml = contar(&raiz);
    assert_eq!((uml.documentos, uml.sem_imagem), (4, 3));
    fs::remove_dir_all(&raiz).ok();
}

/// Antes, qualquer texto com a frase "sequência típica de eventos" virava ficha, inclusive um
/// cenário do mapa de histórias.
#[test]
fn a_ficha_e_pela_estrutura_e_nao_pela_frase() {
    let raiz = projeto("ficha");
    escreve(&raiz, "docs/mapa.md", "Cenário: a ficha\n  Dado a ficha com a \"Sequência Típica de Eventos\" em duas colunas\n");
    escreve(&raiz, "docs/uml/nota.md", "Este texto segue a sequência típica de eventos do UC01.\n");
    escreve(&raiz, "docs/uml/f1.md", "| **Sequência Típica de Eventos** | |\n");
    escreve(&raiz, "docs/uml/f2.md", "- **Sequência Típica de Eventos (Fluxo Básico):**\n");
    escreve(&raiz, "docs/uml/f3.md", "## Sequencia tipica de eventos\n");
    let caminhos: Vec<String> = listar(&raiz).documentos.into_iter().map(|d| d.caminho).collect();
    assert_eq!(caminhos, ["docs/uml/f1.md", "docs/uml/f2.md", "docs/uml/f3.md"]);
    fs::remove_dir_all(&raiz).ok();
}

/// Antes, o Mermaid de exemplo dentro de uma cerca de quatro crases contava como diagrama.
#[test]
fn os_diagramas_respeitam_as_cercas_do_markdown() {
    assert_eq!(diagramas("````markdown\n```mermaid\nflowchart LR\n```\n````\n"), 0);
    assert_eq!(diagramas("```\n```mermaid\n```\n"), 0);
    assert_eq!(diagramas("~~~mermaid\na\n~~~\n```Mermaid\nb\n```\n"), 2);
    // A cerca aberta até o fim conta, como a tela também conta.
    assert_eq!(diagramas("```mermaid\nflowchart LR\n"), 1);
}

/// Antes, só o `%20` era decodificado, e o link entre `<` e `>` era cortado no espaço.
#[test]
fn o_link_com_acento_ou_entre_sinais_acha_a_imagem() {
    let raiz = projeto("links");
    escreve(&raiz, "docs/uml/x.md", "# X\n\n| **Sequência Típica de Eventos** | |\n\n![a](imagens/sequ%C3%AAncia.png) ![b](<imagens/meu diagrama.png> \"o título\") ![c](imagens/ruim%E7.png)\n");
    escreve(&raiz, "docs/uml/imagens/sequência.png", "png");
    escreve(&raiz, "docs/uml/imagens/meu diagrama.png", "png");
    let lista = listar(&raiz);
    assert_eq!(outras(&lista, "docs/uml/x.md"), ["docs/uml/imagens/sequência.png", "docs/uml/imagens/meu diagrama.png"]);
    fs::remove_dir_all(&raiz).ok();
}

/// Antes, a imagem gerada de novo com o mesmo nome continuava a velha na tela.
#[test]
fn a_marca_muda_quando_a_imagem_e_gerada_de_novo() {
    let raiz = projeto("marca");
    escreve(&raiz, "docs/uml/a.md", &format!("# A\n\n{MERMAID}"));
    escreve(&raiz, "docs/uml/imagens/a.png", "png");
    let marca = |raiz: &Path| doc(&listar(raiz), "docs/uml/a.md").diagramas[0].clone().unwrap().marca;
    let antes = marca(&raiz);
    escreve(&raiz, "docs/uml/imagens/a.png", "png gerado de novo");
    assert_ne!(marca(&raiz), antes);
    fs::remove_dir_all(&raiz).ok();
}
