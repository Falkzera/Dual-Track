//! A UML do projeto, contada pelo conteúdo e não pelo nome da pasta (UC03, 4e; história H15.4
//! do mapa): os documentos em Markdown dentro de `docs/`, em qualquer subpasta, com um diagrama
//! Mermaid ou a ficha de um caso de uso. O painel ainda não desenha os diagramas (C53).

use crate::models::UmlDoProjeto;
use crate::uml_imagens;
use serde::Serialize;
use std::collections::BTreeSet;
use std::fs;
use std::path::Path;

/// Até onde a busca desce e quanto ela lê, para uma pasta docs/ enorme não travar a leitura.
const FUNDO: usize = 6;
const ARQUIVOS: usize = 3000;
const TAMANHO: u64 = 1_000_000;

/// O documento é UML quando tem um diagrama Mermaid ou a tabela da ficha de um caso de uso.
fn e_uml(texto: &str) -> bool {
    texto.contains("```mermaid") || texto.to_lowercase().contains("sequência típica de eventos")
}

/// O que a varredura já viu: os `.md` lidos, os de UML (caminho e texto) e se parou no limite.
#[derive(Default)]
struct Leitura {
    vistos: usize,
    achados: Vec<(String, String)>,
    cortada: bool,
}

/// Desce em `pasta` sem seguir link simbólico (o tipo da entrada não atravessa o link), para não
/// sair do repositório nem entrar em laço.
fn varrer(pasta: &Path, fundo: usize, leitura: &mut Leitura, raiz: &Path) {
    let Ok(entradas) = fs::read_dir(pasta) else { return };
    for entrada in entradas.flatten() {
        if leitura.cortada {
            return;
        }
        let nome = entrada.file_name().to_string_lossy().to_string();
        if nome.starts_with('.') || nome == "node_modules" {
            continue;
        }
        let caminho = entrada.path();
        let Ok(tipo) = entrada.file_type() else { continue };
        if tipo.is_dir() && fundo < FUNDO {
            varrer(&caminho, fundo + 1, leitura, raiz);
        } else if tipo.is_file() && nome.to_lowercase().ends_with(".md") {
            if leitura.vistos >= ARQUIVOS {
                leitura.cortada = true;
                return;
            }
            leitura.vistos += 1;
            let pequeno = entrada.metadata().map(|m| m.len() <= TAMANHO).unwrap_or(false);
            let texto = if pequeno { fs::read_to_string(&caminho).ok() } else { None };
            if let (Some(texto), Ok(relativo)) = (texto.filter(|t| e_uml(t)), caminho.strip_prefix(raiz)) {
                leitura.achados.push((relativo.to_string_lossy().to_string(), texto));
            }
        }
    }
}

/// Os documentos de UML em `docs/`, só lendo, e as pastas de primeiro nível onde eles estão. Um
/// `docs` que é link simbólico não é lido: ele pode apontar para fora do repositório.
pub fn contar(raiz: &Path) -> UmlDoProjeto {
    let lista = listar(raiz);
    let pastas: BTreeSet<String> = lista
        .documentos
        .iter()
        .map(|d| {
            let partes: Vec<&str> = d.caminho.split('/').collect();
            if partes.len() > 2 { format!("{}/{}", partes[0], partes[1]) } else { partes[0].to_string() }
        })
        .collect();
    let sem_imagem = lista.documentos.iter().filter(|d| d.imagens.is_empty() && uml_imagens::diagramas(&d.texto) > 0).count();
    UmlDoProjeto {
        documentos: lista.documentos.len() as u32,
        pastas: pastas.into_iter().collect(),
        cortada: lista.cortada,
        sem_imagem: sem_imagem as u32,
    }
}

/// Um documento da UML com o texto e as imagens dele, caminhos relativos à raiz (UC25).
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct DocumentoDaUml {
    pub caminho: String,
    pub texto: String,
    pub imagens: Vec<String>,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize)]
pub struct ListaDaUml {
    pub documentos: Vec<DocumentoDaUml>,
    pub cortada: bool,
}

/// Os documentos de UML em `docs/`, na ordem do caminho, cada um com o texto e as imagens que
/// ele cita ou que a pasta `imagens/` tem com o nome dele (H17.1).
pub fn listar(raiz: &Path) -> ListaDaUml {
    let docs = raiz.join("docs");
    if !fs::symlink_metadata(&docs).is_ok_and(|m| m.is_dir()) {
        return ListaDaUml::default();
    }
    let mut leitura = Leitura::default();
    varrer(&docs, 0, &mut leitura, raiz);
    leitura.achados.sort();
    let documentos = leitura
        .achados
        .into_iter()
        .map(|(caminho, texto)| DocumentoDaUml { imagens: uml_imagens::do_documento(raiz, &caminho, &texto), caminho, texto })
        .collect();
    ListaDaUml { documentos, cortada: leitura.cortada }
}

#[cfg(test)]
#[path = "uml_lista_tests.rs"]
mod lista_tests;

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn conta_os_documentos_com_diagrama_ou_ficha_em_qualquer_subpasta_de_docs() {
        let raiz = std::env::temp_dir().join(format!("dual-track-uml-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        let escreve = |caminho: &str, texto: &str| {
            let completo = raiz.join(caminho);
            fs::create_dir_all(completo.parent().unwrap()).unwrap();
            fs::write(completo, texto).unwrap();
        };
        escreve("docs/uml/casos-de-uso/UC01-abrir.md", "| **Sequência Típica de Eventos** | |\n");
        escreve("docs/uml/classes.md", "```mermaid\nclassDiagram\n```\n");
        escreve("docs/arquitetura/contexto.md", "```mermaid\nflowchart LR\n```\n");
        escreve("docs/produto.md", "# O produto\n");
        escreve("docs/uml/notas.txt", "```mermaid\n");
        escreve("docs/.rascunho/x.md", "```mermaid\n");
        escreve("leia.md", "```mermaid\n");

        let uml = contar(&raiz);
        assert_eq!(uml.documentos, 3);
        assert_eq!(uml.pastas, vec!["docs/arquitetura".to_string(), "docs/uml".to_string()]);
        assert_eq!(contar(&raiz.join("nao-existe")), UmlDoProjeto::default());
        fs::remove_dir_all(&raiz).ok();
    }

    /// O painel só lê o repositório observado: um `docs` que é link para fora não é seguido, nem
    /// um link dentro dele, que poderia fechar um laço.
    #[test]
    fn nao_segue_link_simbolico_nem_le_fora_do_repositorio() {
        let base = std::env::temp_dir().join(format!("dual-track-uml-link-{}", std::process::id()));
        let _ = fs::remove_dir_all(&base);
        let (repo, fora) = (base.join("repo"), base.join("fora"));
        fs::create_dir_all(fora.join("uml")).unwrap();
        fs::write(fora.join("uml/classes.md"), "```mermaid\n").unwrap();
        fs::create_dir_all(&repo).unwrap();
        std::os::unix::fs::symlink(&fora, repo.join("docs")).unwrap();
        assert_eq!(contar(&repo).documentos, 0);

        fs::remove_file(repo.join("docs")).unwrap();
        fs::create_dir_all(repo.join("docs")).unwrap();
        fs::write(repo.join("docs/CASOS.MD"), "```mermaid\n").unwrap();
        std::os::unix::fs::symlink(&fora, repo.join("docs/fora")).unwrap();
        std::os::unix::fs::symlink(repo.join("docs"), repo.join("docs/laco")).unwrap();
        assert_eq!(contar(&repo).documentos, 1);
        fs::remove_dir_all(&base).ok();
    }

    /// Acima do limite de arquivos, a leitura para e o número vem marcado como o mínimo.
    #[test]
    fn a_leitura_cortada_pelo_limite_diz_que_foi_cortada() {
        let raiz = std::env::temp_dir().join(format!("dual-track-uml-limite-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        fs::create_dir_all(raiz.join("docs/uml")).unwrap();
        for n in 0..=ARQUIVOS {
            fs::write(raiz.join(format!("docs/uml/d{n}.md")), "```mermaid\n").unwrap();
        }
        let uml = contar(&raiz);
        assert_eq!((uml.documentos, uml.cortada), (ARQUIVOS as u32, true));
        fs::write(raiz.join("docs/uml/d0.md"), "nada\n").unwrap();
        fs::remove_file(raiz.join("docs/uml/d1.md")).unwrap();
        let uml = contar(&raiz);
        assert_eq!((uml.documentos, uml.cortada), (ARQUIVOS as u32 - 1, false));
        fs::remove_dir_all(&raiz).ok();
    }
}
