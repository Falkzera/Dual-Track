//! As imagens da UML na tela (UC25, história H17.1 do mapa): as que o documento cita num link e
//! as que a pasta `imagens/` mais perto dele tem com o nome do arquivo, como o projeto gera pelo
//! Mermaid. Só se lê imagem de dentro do projeto, depois de resolvido todo link simbólico, com
//! extensão de imagem e até 10 MB (RN-18).

use crate::uml::{self, ListaDaUml};
use crate::worktree;
use std::fs;
use std::path::{Component, Path};

pub const TAMANHO_MAXIMO: u64 = 10_000_000;
const EXTENSOES: [&str; 6] = ["png", "jpg", "jpeg", "gif", "webp", "svg"];

fn e_imagem(caminho: &Path) -> bool {
    caminho.extension().and_then(|e| e.to_str()).is_some_and(|e| EXTENSOES.contains(&e.to_lowercase().as_str()))
}

/// Quantos blocos Mermaid o documento tem.
pub fn diagramas(texto: &str) -> usize {
    texto.lines().filter(|l| l.trim_start().starts_with("```mermaid")).count()
}

/// O caminho, relativo à raiz, do arquivo de imagem dentro do projeto, depois de resolvido todo
/// link simbólico; nada para o que sai dele, não existe, não é imagem ou passa do tamanho.
fn dentro(raiz: &Path, caminho: &Path) -> Option<String> {
    let raiz = raiz.canonicalize().ok()?;
    let real = caminho.canonicalize().ok()?;
    let meta = fs::metadata(&real).ok()?;
    if !real.starts_with(&raiz) || !meta.is_file() || meta.len() > TAMANHO_MAXIMO || !e_imagem(&real) {
        return None;
    }
    Some(real.strip_prefix(&raiz).ok()?.to_string_lossy().to_string())
}

/// Os alvos dos links do Markdown (`[texto](alvo)` e `![texto](alvo)`), sem o título, a âncora e
/// o endereço da internet.
fn links(texto: &str) -> Vec<String> {
    let mut alvos = Vec::new();
    let mut resto = texto;
    while let Some(i) = resto.find("](") {
        let depois = &resto[i + 2..];
        let Some(fim) = depois.find(')') else { break };
        let alvo = depois[..fim].trim().trim_start_matches('<');
        let alvo = alvo.split_whitespace().next().unwrap_or("").trim_end_matches('>');
        let alvo = alvo.split(['#', '?']).next().unwrap_or("");
        if !alvo.is_empty() && !alvo.contains(':') {
            alvos.push(alvo.replace("%20", " "));
        }
        resto = &depois[fim..];
    }
    alvos
}

/// As imagens geradas do Mermaid, na pasta `imagens/` mais perto do documento, subindo até
/// `docs/`: `<nome>.png` para um diagrama, `<nome>-1.png`, `<nome>-2.png`... para vários.
fn da_pasta_imagens(raiz: &Path, documento: &Path, texto: &str) -> Vec<String> {
    let quantos = diagramas(texto);
    let Some(nome) = documento.file_stem().and_then(|n| n.to_str()) else { return Vec::new() };
    let nomes: Vec<String> = match quantos {
        0 => return Vec::new(),
        1 => vec![nome.to_string(), format!("{nome}-1")],
        n => (1..=n).map(|i| format!("{nome}-{i}")).collect(),
    };
    let docs = raiz.join("docs");
    let mut pasta = documento.parent();
    while let Some(atual) = pasta.filter(|p| p.starts_with(&docs)) {
        let imagens = atual.join("imagens");
        let achadas: Vec<String> = nomes
            .iter()
            .flat_map(|n| ["png", "svg"].map(|e| imagens.join(format!("{n}.{e}"))))
            .filter_map(|c| dentro(raiz, &c))
            .collect();
        if !achadas.is_empty() {
            return achadas;
        }
        pasta = atual.parent();
    }
    Vec::new()
}

/// As imagens de um documento da UML, relativas à raiz: primeiro as que ele cita, depois as da
/// pasta `imagens/`, sem repetir.
pub fn do_documento(raiz: &Path, caminho: &str, texto: &str) -> Vec<String> {
    let documento = raiz.join(caminho);
    let pasta = documento.parent().unwrap_or(raiz);
    let citadas = links(texto).into_iter().filter_map(|alvo| {
        let alvo = match alvo.strip_prefix('/') {
            Some(da_raiz) => raiz.join(da_raiz),
            None => pasta.join(alvo),
        };
        if e_imagem(&alvo) { dentro(raiz, &alvo) } else { None }
    });
    let mut imagens: Vec<String> = Vec::new();
    for imagem in citadas.chain(da_pasta_imagens(raiz, &documento, texto)) {
        if !imagens.contains(&imagem) {
            imagens.push(imagem);
        }
    }
    imagens
}

/// Os bytes de uma imagem do projeto, pelo caminho relativo à raiz (RN-18).
pub fn ler(raiz: &Path, caminho: &str) -> Result<Vec<u8>, String> {
    let pedido = Path::new(caminho);
    if pedido.is_absolute() || pedido.components().any(|c| matches!(c, Component::ParentDir)) {
        return Err("A imagem precisa estar dentro do projeto.".into());
    }
    let relativo = dentro(raiz, &raiz.join(pedido)).ok_or("A imagem não está no projeto, não é imagem ou passa de 10 MB.")?;
    let raiz = raiz.canonicalize().map_err(|e| e.to_string())?;
    fs::read(raiz.join(relativo)).map_err(|e| format!("Não deu para ler a imagem: {e}"))
}

/// A UML do projeto, cada documento com o texto e as imagens (UC25).
#[tauri::command]
pub async fn list_uml_docs_command(repo_path: Option<String>) -> Result<ListaDaUml, String> {
    crate::bloqueante(move || Ok(uml::listar(&worktree::resolve_repo_root(repo_path)?))).await?
}

/// Os bytes de uma imagem da UML, que chegam à tela como `ArrayBuffer`, sem passar por JSON.
#[tauri::command]
pub async fn read_uml_image_command(repo_path: Option<String>, caminho: String) -> Result<tauri::ipc::Response, String> {
    let bytes = crate::bloqueante(move || ler(&worktree::resolve_repo_root(repo_path)?, &caminho)).await??;
    Ok(tauri::ipc::Response::new(bytes))
}
