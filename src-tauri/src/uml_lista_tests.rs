//! Testes da UML na tela (história H17.1 do mapa, UC25): a lista dos documentos com o texto e as
//! imagens, achadas pelo link e pela pasta `imagens/`, e a imagem lida só de dentro do projeto.

use super::*;
use crate::uml_imagens;
use std::fs;
use std::path::{Path, PathBuf};

const MERMAID: &str = "```mermaid\nflowchart LR\n  a --> b\n```\n";

fn projeto(nome: &str) -> (PathBuf, PathBuf) {
    let base = std::env::temp_dir().join(format!("dual-track-uml-{}-{}", nome, std::process::id()));
    let _ = fs::remove_dir_all(&base);
    let raiz = base.join("projeto");
    fs::create_dir_all(&raiz).unwrap();
    (base, raiz)
}

fn escreve(raiz: &Path, caminho: &str, texto: &str) {
    let completo = raiz.join(caminho);
    fs::create_dir_all(completo.parent().unwrap()).unwrap();
    fs::write(completo, texto).unwrap();
}

fn imagens_de<'a>(lista: &'a ListaDaUml, caminho: &str) -> Vec<&'a str> {
    let doc = lista.documentos.iter().find(|d| d.caminho == caminho).unwrap_or_else(|| panic!("sem {caminho}"));
    doc.diagramas.iter().flatten().chain(&doc.outras).map(|i| i.caminho.as_str()).collect()
}

/// Os cenários da imagem citada, da pasta `imagens/` sem link, dos vários diagramas e do
/// diagrama sem imagem; a ficha sem Mermaid não pega a imagem de mesmo nome da sequência.
#[test]
fn a_lista_traz_o_texto_e_as_imagens_pelo_link_e_pela_pasta_imagens() {
    let (base, raiz) = projeto("lista");
    let pedidos = format!("# Diagrama · Pedidos\n\n{MERMAID}\nImagem para leitura: [diagrama-pedidos.png](../imagens/diagrama-pedidos.png)\n");
    escreve(&raiz, "docs/uml/casos-de-uso/diagrama-pedidos.md", &pedidos);
    escreve(&raiz, "docs/uml/casos-de-uso/UC01-abrir-o-pedido.md", "# UC01\n\n| **Sequência Típica de Eventos** | |\n");
    escreve(&raiz, "docs/uml/sequencia/UC01-abrir-o-pedido.md", &format!("# Sequência · UC01\n\n{MERMAID}"));
    escreve(&raiz, "docs/uml/classes.md", &format!("# Classes\n\n{MERMAID}\n{MERMAID}\n{MERMAID}"));
    escreve(&raiz, "docs/uml/objetos.md", &format!("# Objetos\n\n{MERMAID}\n[a nota](notas.txt) e [o que sumiu](imagens/sumiu.png)\n"));
    for imagem in ["diagrama-pedidos", "UC01-abrir-o-pedido", "classes-1", "classes-2", "classes-3"] {
        escreve(&raiz, &format!("docs/uml/imagens/{imagem}.png"), "png");
    }
    escreve(&raiz, "docs/uml/notas.txt", "texto");

    let lista = listar(&raiz);
    let caminhos: Vec<&str> = lista.documentos.iter().map(|d| d.caminho.as_str()).collect();
    assert_eq!(
        caminhos,
        vec![
            "docs/uml/casos-de-uso/UC01-abrir-o-pedido.md",
            "docs/uml/casos-de-uso/diagrama-pedidos.md",
            "docs/uml/classes.md",
            "docs/uml/objetos.md",
            "docs/uml/sequencia/UC01-abrir-o-pedido.md",
        ]
    );
    assert_eq!(lista.documentos[1].texto, pedidos);
    assert_eq!(imagens_de(&lista, "docs/uml/casos-de-uso/diagrama-pedidos.md"), vec!["docs/uml/imagens/diagrama-pedidos.png"]);
    assert_eq!(imagens_de(&lista, "docs/uml/sequencia/UC01-abrir-o-pedido.md"), vec!["docs/uml/imagens/UC01-abrir-o-pedido.png"]);
    assert_eq!(imagens_de(&lista, "docs/uml/casos-de-uso/UC01-abrir-o-pedido.md"), Vec::<&str>::new());
    assert_eq!(
        imagens_de(&lista, "docs/uml/classes.md"),
        vec!["docs/uml/imagens/classes-1.png", "docs/uml/imagens/classes-2.png", "docs/uml/imagens/classes-3.png"]
    );
    assert_eq!(imagens_de(&lista, "docs/uml/objetos.md"), Vec::<&str>::new());
    assert!(!lista.cortada);

    let uml = contar(&raiz);
    assert_eq!((uml.documentos, uml.sem_imagem), (5, 1));
    fs::remove_dir_all(&base).ok();
}

/// A imagem que sai do projeto, pelo link ou por um link simbólico, não entra (RN-18).
#[test]
fn a_imagem_de_fora_do_projeto_nao_entra_na_lista() {
    let (base, raiz) = projeto("fora");
    escreve(&base, "fora/segredo.png", "png");
    let texto = format!("# Diagrama\n\n{MERMAID}\n![a](../../../fora/segredo.png) ![b](imagens/atalho.png) ![c](/docs/uml/imagens/d.png)\n");
    escreve(&raiz, "docs/uml/d.md", &texto);
    escreve(&raiz, "docs/uml/imagens/d.png", "png");
    std::os::unix::fs::symlink(base.join("fora/segredo.png"), raiz.join("docs/uml/imagens/atalho.png")).unwrap();

    let lista = listar(&raiz);
    assert_eq!(imagens_de(&lista, "docs/uml/d.md"), vec!["docs/uml/imagens/d.png"]);
    fs::remove_dir_all(&base).ok();
}

/// A imagem só é lida de dentro do projeto, com extensão de imagem e até o tamanho máximo.
#[test]
fn a_imagem_so_e_lida_de_dentro_do_projeto() {
    let (base, raiz) = projeto("ler");
    escreve(&raiz, "docs/uml/imagens/d.png", "png de verdade");
    escreve(&raiz, "docs/uml/notas.txt", "texto");
    escreve(&base, "fora/segredo.png", "png");
    std::os::unix::fs::symlink(base.join("fora/segredo.png"), raiz.join("docs/uml/imagens/atalho.png")).unwrap();
    let grande = fs::File::create(raiz.join("docs/uml/imagens/grande.png")).unwrap();
    grande.set_len(uml_imagens::TAMANHO_MAXIMO + 1).unwrap();

    assert_eq!(uml_imagens::ler(&raiz, "docs/uml/imagens/d.png"), Ok(b"png de verdade".to_vec()));
    let fora = base.join("fora/segredo.png");
    for barrado in ["../fora/segredo.png", fora.to_str().unwrap(), "docs/uml/imagens/atalho.png", "docs/uml/notas.txt", "docs/uml/imagens/grande.png", "docs/uml/imagens/nao-existe.png"] {
        assert!(uml_imagens::ler(&raiz, barrado).is_err(), "leu {barrado}");
    }
    fs::remove_dir_all(&base).ok();
}
