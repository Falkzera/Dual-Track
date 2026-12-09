//! A resposta do dono a uma pergunta do quadro de construção (UC29, história H16.4 do mapa): a
//! linha "**Resposta do dono (dd/mm/aaaa):**" no fim da seção da pergunta, no arquivo de perguntas
//! ao lado do quadro que o painel lê. É a exceção da regra 2 do CLAUDE.md para esse arquivo: só a
//! linha da resposta entra, e só se a seção ainda está no arquivo como a janela a leu (RN-22).
//! As regras de seção e de bloco de código são as da tela (`src/lib/perguntas.ts`), para a
//! resposta gravada ser a que ela lê.

use crate::{quadro_construcao, worktree};
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

const MUDOU: &str = "A pergunta mudou desde a leitura: a janela mostra como ela está agora.";
const NAO_E_UMA: &str = "Só uma pergunta inteira recebe resposta.";

/// O espaço que o `trim` do JavaScript tira: o do Rust, menos o U+0085 e mais o U+FEFF.
fn espaco(c: char) -> bool {
    c != '\u{85}' && (c.is_whitespace() || c == '\u{FEFF}')
}

/// A cerca que abre um bloco de código: três crases ou três tis, como `cerca` da tela.
fn cerca(linha: &str) -> Option<(char, usize)> {
    let t = linha.trim_start_matches(espaco);
    let c = t.chars().next().filter(|c| *c == '`' || *c == '~')?;
    let n = t.chars().take_while(|x| *x == c).count();
    (n >= 3 && !(c == '`' && t[n..].contains('`'))).then_some((c, n))
}

fn fecha(linha: &str, (c, n): (char, usize)) -> bool {
    let t = linha.trim_matches(espaco);
    t.chars().count() >= n && t.chars().all(|x| x == c)
}

/// A seção é uma pergunta só: começa num título que não é a resposta geral, não tem outro título
/// fora dos blocos de código e fecha todo bloco que abre.
fn uma_pergunta(secao: &str) -> Result<(), String> {
    let mut linhas = secao.split('\n');
    let titulo = linhas.next().and_then(|l| l.strip_prefix("## ")).ok_or(NAO_E_UMA)?;
    let tem_data = titulo.as_bytes().windows(10).any(|w| w.iter().enumerate().all(|(i, b)| if i == 2 || i == 5 { *b == b'/' } else { b.is_ascii_digit() }));
    if titulo.trim().to_lowercase().starts_with("respostas") && tem_data {
        return Err(NAO_E_UMA.to_string());
    }
    let mut bloco = None;
    for linha in linhas {
        match bloco {
            Some(b) if fecha(linha, b) => bloco = None,
            Some(_) => {}
            None if cerca(linha).is_some() => bloco = cerca(linha),
            None if linha.starts_with("## ") => return Err(NAO_E_UMA.to_string()),
            None => {}
        }
    }
    if bloco.is_some() {
        return Err("O bloco de código desta pergunta não fecha: responda no arquivo de perguntas.".to_string());
    }
    Ok(())
}

/// A data do dia, como "09/12/2026", com dia e mês possíveis.
fn data_valida(data: &str) -> bool {
    let partes: Vec<&str> = data.split('/').collect();
    let numero = |s: &str, tamanho: usize| (s.len() == tamanho && s.bytes().all(|b| b.is_ascii_digit())).then(|| s.parse::<u32>().unwrap_or(0));
    match partes.as_slice() {
        [d, m, a] => numero(d, 2).is_some_and(|d| (1..=31).contains(&d)) && numero(m, 2).is_some_and(|m| (1..=12).contains(&m)) && numero(a, 4).is_some(),
        _ => false,
    }
}

/// A linha da resposta. Toda quebra de linha vira "\n" e o U+FEFF sai, porque a tela não lê a
/// resposta através deles; a linha que começa com "#", "```" ou "~~~" ganha uma barra invertida
/// na frente, para não abrir uma seção nova nem um bloco de código no arquivo.
fn linha_da_resposta(resposta: &str, data: &str) -> Result<String, String> {
    let resposta = resposta.replace("\r\n", "\n").replace(['\r', '\u{2028}', '\u{2029}'], "\n").replace('\u{FEFF}', "");
    let resposta = resposta.trim_matches(espaco);
    if resposta.is_empty() {
        return Err("A resposta está vazia.".to_string());
    }
    if !data_valida(data) {
        return Err(format!("A data \"{data}\" não está no formato dd/mm/aaaa."));
    }
    let linhas: Vec<String> = resposta
        .split('\n')
        .map(|l| {
            let sem_espaco = l.trim_start_matches(espaco);
            let abre = sem_espaco.starts_with('#') || sem_espaco.starts_with("```") || sem_espaco.starts_with("~~~");
            if abre { format!("\\{}", sem_espaco.trim_end()) } else { l.trim_end().to_string() }
        })
        .collect();
    Ok(format!("**Resposta do dono ({data}):** {}", linhas.join("\n")))
}

/// O arquivo com a resposta no fim da seção. A seção precisa estar no arquivo uma vez só,
/// começando uma linha e seguida do fim do arquivo ou da próxima seção: senão, ela mudou.
pub fn responder_no_texto(texto: &str, secao: &str, resposta: &str, data: &str) -> Result<String, String> {
    uma_pergunta(secao)?;
    if texto.contains("\r\n") {
        return Err("O arquivo de perguntas usa quebras de linha do Windows (CRLF): responda nele mesmo.".to_string());
    }
    let linha = linha_da_resposta(resposta, data)?;
    let inteira = |i: usize| {
        let depois = &texto[i + secao.len()..];
        (i == 0 || texto[..i].ends_with('\n')) && (depois.is_empty() || depois.starts_with("\n## "))
    };
    let mut achadas = Vec::new();
    let mut desde = 0;
    while let Some(k) = texto[desde..].find(secao) {
        let i = desde + k;
        if inteira(i) {
            achadas.push(i);
        }
        desde = i + secao.chars().next().map_or(1, char::len_utf8);
    }
    let [inicio] = achadas[..] else { return Err(MUDOU.to_string()) };
    let corpo = secao.trim_end_matches('\n');
    let fecho = if corpo.len() == secao.len() { "\n" } else { &secao[corpo.len()..] };
    let novo = format!("{}{corpo}\n\n{linha}{fecho}{}", &texto[..inicio], &texto[inicio + secao.len()..]);
    if novo.len() as u64 > quadro_construcao::TAMANHO_MAXIMO {
        return Err("Com a resposta, o arquivo de perguntas passaria de 1 MB, e o painel deixaria de lê-lo: responda nele mesmo.".to_string());
    }
    Ok(novo)
}

/// Grava num arquivo novo ao lado, criado só se não existe, e troca de nome: o disco cheio no meio
/// não deixa o arquivo de perguntas pela metade, e um link deixado no caminho não é seguido.
fn gravar_por_cima(real: &Path, texto: &str) -> Result<(), String> {
    let erro = |_| "A resposta não pôde ser gravada: confira o espaço no disco e a permissão do arquivo de perguntas.".to_string();
    let pasta = real.parent().ok_or("O arquivo de perguntas não tem pasta.")?;
    let nome = real.file_name().ok_or("O arquivo de perguntas não tem nome.")?.to_string_lossy();
    let quando = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_nanos());
    let novo = pasta.join(format!(".{nome}.dual-track-{}-{quando}", std::process::id()));
    let mut arquivo = fs::OpenOptions::new().write(true).create_new(true).open(&novo).map_err(erro)?;
    let feito = arquivo.write_all(texto.as_bytes()).and_then(|_| arquivo.sync_all());
    if let Ok(m) = fs::metadata(real) {
        let _ = fs::set_permissions(&novo, m.permissions());
    }
    let feito = feito.and_then(|_| fs::rename(&novo, real));
    if feito.is_err() {
        let _ = fs::remove_file(&novo);
    }
    feito.map_err(erro)
}

/// Uma resposta de cada vez: duas caixas não leem o mesmo arquivo e gravam uma por cima da outra.
static GRAVANDO: Mutex<()> = Mutex::new(());

/// Grava a resposta no arquivo de perguntas ao lado do quadro achado nas raízes, e só nele.
pub fn responder_nas_raizes(raizes: &[PathBuf], secao: &str, resposta: &str, data: &str) -> Result<(), String> {
    let _vez = GRAVANDO.lock().unwrap_or_else(|e| e.into_inner());
    let quadro = quadro_construcao::ler(raizes).ok_or("O projeto não tem mais o quadro de construção.")?;
    if quadro.arquivo_de_perguntas.is_empty() {
        return Err("O quadro não tem mais o arquivo de perguntas.".to_string());
    }
    let caminho = Path::new(&quadro.raiz).join(&quadro.arquivo_de_perguntas);
    let pasta = caminho.parent().ok_or("O arquivo de perguntas não tem pasta.")?;
    let (real, tamanho) = quadro_construcao::arquivo_dentro(pasta, &caminho).ok_or("O arquivo de perguntas não está mais ao lado do quadro.")?;
    if tamanho > quadro_construcao::TAMANHO_MAXIMO {
        return Err("O arquivo de perguntas passa de 1 MB: responda nele mesmo.".to_string());
    }
    let bytes = fs::read(&real).map_err(|_| "O arquivo de perguntas não se deixa ler.".to_string())?;
    let texto = String::from_utf8(bytes).map_err(|_| "O arquivo de perguntas não é UTF-8: responda nele mesmo.".to_string())?;
    let novo = responder_no_texto(&texto, secao, resposta, data)?;
    gravar_por_cima(&real, &novo)
}

/// Grava a resposta da pergunta que a janela "Esperando você" leu (UC29).
#[tauri::command]
pub async fn answer_question_command(repo_path: Option<String>, secao: String, resposta: String, data: String) -> Result<(), String> {
    crate::bloqueante(move || {
        let pasta = worktree::resolve_repo_root(repo_path)?;
        responder_nas_raizes(&quadro_construcao::raizes(&pasta), &secao, &resposta, &data)
    })
    .await?
}

#[cfg(test)]
#[path = "responder_tests.rs"]
mod tests;
