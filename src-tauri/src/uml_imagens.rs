//! As imagens da UML na tela (UC25, história H17.1 do mapa): as que o documento cita num link e
//! as que a pasta `imagens/` mais perto dele tem com o nome do arquivo, como o projeto gera pelo
//! Mermaid. Só se lê imagem de dentro do projeto, depois de resolvido todo link simbólico, com
//! extensão de imagem e até 10 MB (RN-18).

use crate::uml::{self, ImagemDaUml, ListaDaUml};
use crate::worktree;
use std::fs;
use std::io::Read;
use std::path::{Component, Path};

pub const TAMANHO_MAXIMO: u64 = 10_000_000;
const EXTENSOES: [&str; 6] = ["png", "jpg", "jpeg", "gif", "webp", "svg"];

fn e_imagem(caminho: &Path) -> bool {
    caminho.extension().and_then(|e| e.to_str()).is_some_and(|e| EXTENSOES.contains(&e.to_lowercase().as_str()))
}

/// A cerca que abre um bloco de código: o caractere (crase ou til), quantos e a linguagem.
fn cerca(linha: &str) -> Option<(char, usize, String)> {
    let t = linha.trim_start();
    let c = t.chars().next().filter(|c| *c == '`' || *c == '~')?;
    let n = t.chars().take_while(|x| *x == c).count();
    let info = t[n..].trim();
    if n < 3 || (c == '`' && info.contains('`')) {
        return None;
    }
    Some((c, n, info.split_whitespace().next().unwrap_or("").to_lowercase()))
}

/// A linguagem de cada bloco de código, na ordem. O bloco fecha com o mesmo caractere, pelo menos
/// tantas vezes e nada mais na linha, e o que está dentro dele não abre outro. O bloco aberto até
/// o fim do texto conta, como a tela também conta.
pub fn linguagens_dos_blocos(texto: &str) -> Vec<String> {
    let mut linguagens = Vec::new();
    let mut aberta: Option<(char, usize)> = None;
    for linha in texto.lines() {
        match aberta {
            None => {
                if let Some((c, n, linguagem)) = cerca(linha) {
                    aberta = Some((c, n));
                    linguagens.push(linguagem);
                }
            }
            Some((c, n)) => {
                let t = linha.trim();
                if t.len() >= n && t.chars().all(|x| x == c) {
                    aberta = None;
                }
            }
        }
    }
    linguagens
}

/// Quantos blocos Mermaid o documento tem.
pub fn diagramas(texto: &str) -> usize {
    linguagens_dos_blocos(texto).iter().filter(|l| *l == "mermaid").count()
}

/// A marca da última gravação do arquivo: a data, em nanossegundos, e o tamanho.
fn marca(meta: &fs::Metadata) -> String {
    let quando = meta.modified().ok().and_then(|m| m.duration_since(std::time::UNIX_EPOCH).ok()).map(|d| d.as_nanos()).unwrap_or(0);
    format!("{}-{}", quando, meta.len())
}

/// A imagem, com o caminho relativo à raiz, quando o arquivo está dentro do projeto depois de
/// resolvido todo link simbólico, existe, é imagem e não passa do tamanho.
fn dentro(raiz: &Path, caminho: &Path) -> Option<ImagemDaUml> {
    let raiz = raiz.canonicalize().ok()?;
    let real = caminho.canonicalize().ok()?;
    let meta = fs::metadata(&real).ok()?;
    if !real.starts_with(&raiz) || !meta.is_file() || meta.len() > TAMANHO_MAXIMO || !e_imagem(&real) {
        return None;
    }
    Some(ImagemDaUml { caminho: real.strip_prefix(&raiz).ok()?.to_string_lossy().to_string(), marca: marca(&meta) })
}

/// O alvo de um link com os `%XX` decodificados; nada quando a decodificação não dá UTF-8.
fn decodificado(alvo: &str) -> Option<String> {
    let mut bytes = Vec::with_capacity(alvo.len());
    let mut i = 0;
    while i < alvo.len() {
        if alvo.as_bytes()[i] == b'%' {
            bytes.push(u8::from_str_radix(alvo.get(i + 1..i + 3)?, 16).ok()?);
            i += 3;
        } else {
            bytes.push(alvo.as_bytes()[i]);
            i += 1;
        }
    }
    String::from_utf8(bytes).ok()
}

/// Os alvos dos links do Markdown (`[texto](alvo)`, `![texto](alvo)` e `[texto](<alvo com espaço>)`),
/// sem o título, a âncora e o endereço da internet.
fn links(texto: &str) -> Vec<String> {
    let mut alvos = Vec::new();
    let mut resto = texto;
    while let Some(i) = resto.find("](") {
        let depois = &resto[i + 2..];
        let (bruto, lido) = if let Some(entre) = depois.strip_prefix('<') {
            let Some(fim) = entre.find('>') else { break };
            (&entre[..fim], fim + 2)
        } else {
            let Some(fim) = depois.find(')') else { break };
            (depois[..fim].split_whitespace().next().unwrap_or(""), fim)
        };
        let alvo = bruto.split(['#', '?']).next().unwrap_or("");
        if let Some(alvo) = decodificado(alvo).filter(|a| !a.is_empty() && !a.contains(':')) {
            alvos.push(alvo);
        }
        resto = &depois[lido..];
    }
    alvos
}

/// Os nomes da imagem do diagrama `i` (a contar do zero) de `n`, como o projeto gera do Mermaid:
/// `<nome>` ou `<nome>-1` para um diagrama só, `<nome>-<i + 1>` para vários.
fn nomes(nome: &str, i: usize, n: usize) -> Vec<String> {
    if n == 1 { vec![nome.to_string(), format!("{nome}-1")] } else { vec![format!("{nome}-{}", i + 1)] }
}

/// A imagem com um dos nomes na pasta `imagens/` mais perto do documento, subindo até `docs/`,
/// o PNG antes do SVG.
fn da_pasta_imagens(raiz: &Path, documento: &Path, nomes: &[String]) -> Option<ImagemDaUml> {
    let docs = raiz.join("docs");
    let mut pasta = documento.parent();
    while let Some(atual) = pasta.filter(|p| p.starts_with(&docs)) {
        let imagens = atual.join("imagens");
        let achada = nomes.iter().flat_map(|n| ["png", "svg"].map(|e| imagens.join(format!("{n}.{e}")))).find_map(|c| dentro(raiz, &c));
        if achada.is_some() {
            return achada;
        }
        pasta = atual.parent();
    }
    None
}

/// As imagens de um documento da UML: a de cada bloco Mermaid, citada com o nome dele ou achada
/// na pasta `imagens/`, e as outras que ele cita, sem repetir.
pub fn do_documento(raiz: &Path, caminho: &str, texto: &str) -> (Vec<Option<ImagemDaUml>>, Vec<ImagemDaUml>) {
    let documento = raiz.join(caminho);
    let pasta = documento.parent().unwrap_or(raiz);
    let mut citadas: Vec<ImagemDaUml> = Vec::new();
    for alvo in links(texto) {
        let alvo = match alvo.strip_prefix('/') {
            Some(da_raiz) => raiz.join(da_raiz),
            None => pasta.join(alvo),
        };
        if let Some(imagem) = dentro(raiz, &alvo).filter(|i| !citadas.iter().any(|c| c.caminho == i.caminho)) {
            citadas.push(imagem);
        }
    }
    let n = diagramas(texto);
    let nome = documento.file_stem().and_then(|n| n.to_str()).unwrap_or("");
    let por_diagrama: Vec<Option<ImagemDaUml>> = (0..n)
        .map(|i| {
            let nomes = nomes(nome, i, n);
            let do_nome = |c: &&ImagemDaUml| Path::new(&c.caminho).file_stem().and_then(|s| s.to_str()).is_some_and(|s| nomes.iter().any(|x| x == s));
            citadas.iter().find(do_nome).cloned().or_else(|| da_pasta_imagens(raiz, &documento, &nomes))
        })
        .collect();
    let outras = citadas.into_iter().filter(|c| !por_diagrama.iter().flatten().any(|d| d.caminho == c.caminho)).collect();
    (por_diagrama, outras)
}

/// Os bytes de uma imagem do projeto, pelo caminho relativo à raiz (RN-18). O arquivo é aberto
/// uma vez, sem seguir link no último nome, e o tamanho é conferido no que se lê.
pub fn ler(raiz: &Path, caminho: &str) -> Result<Vec<u8>, String> {
    let pedido = Path::new(caminho);
    if pedido.is_absolute() || pedido.components().any(|c| matches!(c, Component::ParentDir)) {
        return Err("A imagem precisa estar dentro do projeto.".into());
    }
    let fora = "A imagem não está no projeto, não é imagem ou passa de 10 MB.";
    let imagem = dentro(raiz, &raiz.join(pedido)).ok_or(fora)?;
    let raiz = raiz.canonicalize().map_err(|e| e.to_string())?;
    let mut abrir = fs::OpenOptions::new();
    abrir.read(true);
    #[cfg(unix)]
    std::os::unix::fs::OpenOptionsExt::custom_flags(&mut abrir, libc::O_NOFOLLOW);
    let arquivo = abrir.open(raiz.join(&imagem.caminho)).map_err(|e| format!("Não deu para ler a imagem: {e}"))?;
    if !arquivo.metadata().is_ok_and(|m| m.is_file() && m.len() <= TAMANHO_MAXIMO) {
        return Err(fora.into());
    }
    let mut bytes = Vec::new();
    arquivo.take(TAMANHO_MAXIMO + 1).read_to_end(&mut bytes).map_err(|e| format!("Não deu para ler a imagem: {e}"))?;
    if bytes.len() as u64 > TAMANHO_MAXIMO {
        return Err(fora.into());
    }
    Ok(bytes)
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
