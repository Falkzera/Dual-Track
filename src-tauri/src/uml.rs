//! A UML do projeto, achada pelo conteúdo e não pelo nome da pasta (UC03, 4e, e UC25; histórias
//! H15.4 e H17.1 do mapa): os documentos em Markdown dentro de `docs/`, em qualquer subpasta, com
//! um diagrama Mermaid ou a ficha de um caso de uso, e a imagem que o projeto gerou de cada
//! diagrama. O diagrama sem imagem o painel ainda não desenha (C55).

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

/// A ficha de um caso de uso tem a "Sequência Típica de Eventos" como título, item ou célula de
/// tabela, e não só a frase no meio de um texto.
fn e_ficha(texto: &str) -> bool {
    texto.lines().any(|linha| {
        let t = linha.trim_start_matches(|c: char| c.is_whitespace() || matches!(c, '|' | '-' | '*' | '#' | '>')).to_lowercase();
        t.starts_with("sequência típica de eventos") || t.starts_with("sequencia tipica de eventos")
    })
}

/// O documento é UML quando tem um diagrama Mermaid ou é a ficha de um caso de uso.
fn e_uml(texto: &str) -> bool {
    uml_imagens::diagramas(texto) > 0 || e_ficha(texto)
}

/// O que a varredura já viu: os `.md` lidos e se parou no limite.
#[derive(Default)]
struct Leitura {
    vistos: usize,
    cortada: bool,
}

/// Desce em `pasta` sem seguir link simbólico (o tipo da entrada não atravessa o link), para não
/// sair do repositório nem entrar em laço, e entrega cada documento de UML com o texto dele.
fn varrer(pasta: &Path, fundo: usize, leitura: &mut Leitura, raiz: &Path, achou: &mut dyn FnMut(String, String)) {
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
            varrer(&caminho, fundo + 1, leitura, raiz, achou);
        } else if tipo.is_file() && nome.to_lowercase().ends_with(".md") {
            if leitura.vistos >= ARQUIVOS {
                leitura.cortada = true;
                return;
            }
            leitura.vistos += 1;
            let pequeno = entrada.metadata().map(|m| m.len() <= TAMANHO).unwrap_or(false);
            let texto = if pequeno { fs::read_to_string(&caminho).ok() } else { None };
            if let (Some(texto), Ok(relativo)) = (texto.filter(|t| e_uml(t)), caminho.strip_prefix(raiz)) {
                achou(relativo.to_string_lossy().to_string(), texto);
            }
        }
    }
}

/// Varre `docs/`. Um `docs` que é link simbólico não é lido: ele pode apontar para fora do repositório.
fn varrer_docs(raiz: &Path, achou: &mut dyn FnMut(String, String)) -> bool {
    let docs = raiz.join("docs");
    if !fs::symlink_metadata(&docs).is_ok_and(|m| m.is_dir()) {
        return false;
    }
    let mut leitura = Leitura::default();
    varrer(&docs, 0, &mut leitura, raiz, achou);
    leitura.cortada
}

/// Os documentos de UML em `docs/`, só lendo, as pastas de primeiro nível onde eles estão e
/// quantos diagramas ficaram sem imagem.
pub fn contar(raiz: &Path) -> UmlDoProjeto {
    let (mut documentos, mut sem_imagem) = (0u32, 0u32);
    let mut pastas = BTreeSet::new();
    let cortada = varrer_docs(raiz, &mut |caminho, texto| {
        documentos += 1;
        let partes: Vec<&str> = caminho.split('/').collect();
        pastas.insert(if partes.len() > 2 { format!("{}/{}", partes[0], partes[1]) } else { partes[0].to_string() });
        sem_imagem += uml_imagens::do_documento(raiz, &caminho, &texto).0.iter().filter(|i| i.is_none()).count() as u32;
    });
    UmlDoProjeto { documentos, pastas: pastas.into_iter().collect(), cortada, sem_imagem }
}

/// Uma imagem do projeto, pelo caminho relativo à raiz, com a marca da última gravação (a data e
/// o tamanho), que muda quando o projeto gera a imagem de novo.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct ImagemDaUml {
    pub caminho: String,
    pub marca: String,
}

/// Um documento da UML com o texto e as imagens dele (UC25).
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct DocumentoDaUml {
    pub caminho: String,
    pub texto: String,
    /// A imagem de cada bloco Mermaid, na ordem; nada no diagrama de que o projeto não gerou imagem.
    pub diagramas: Vec<Option<ImagemDaUml>>,
    /// As outras imagens que o documento cita.
    pub outras: Vec<ImagemDaUml>,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize)]
pub struct ListaDaUml {
    pub documentos: Vec<DocumentoDaUml>,
    pub cortada: bool,
}

/// Os documentos de UML em `docs/`, na ordem do caminho, cada um com o texto e as imagens (H17.1).
pub fn listar(raiz: &Path) -> ListaDaUml {
    let mut documentos = Vec::new();
    let cortada = varrer_docs(raiz, &mut |caminho, texto| {
        let (diagramas, outras) = uml_imagens::do_documento(raiz, &caminho, &texto);
        documentos.push(DocumentoDaUml { caminho, texto, diagramas, outras });
    });
    documentos.sort_by(|a, b| a.caminho.cmp(&b.caminho));
    ListaDaUml { documentos, cortada }
}

#[cfg(test)]
#[path = "uml_lista_tests.rs"]
mod lista_tests;

#[cfg(test)]
#[path = "uml_imagens_tests.rs"]
mod imagens_tests;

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
