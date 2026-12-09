//! A resposta do dono a uma pergunta do quadro de construção (UC29, história H16.4 do mapa): a
//! linha "**Resposta do dono (dd/mm/aaaa):**" no fim da seção da pergunta, no arquivo de perguntas
//! ao lado do quadro que o painel lê. É a exceção da regra 2 do CLAUDE.md para esse arquivo: só a
//! linha da resposta entra, e só se a seção ainda está no arquivo como a janela a leu (RN-22).

use crate::{quadro_construcao, worktree};
use std::fs;
use std::path::{Path, PathBuf};

const MUDOU: &str = "A pergunta mudou desde a leitura: a janela mostra como ela está agora.";

/// A data do dia, como "09/12/2026", com dia e mês possíveis.
fn data_valida(data: &str) -> bool {
    let partes: Vec<&str> = data.split('/').collect();
    let numero = |s: &str, tamanho: usize| (s.len() == tamanho && s.bytes().all(|b| b.is_ascii_digit())).then(|| s.parse::<u32>().unwrap_or(0));
    match partes.as_slice() {
        [d, m, a] => numero(d, 2).is_some_and(|d| (1..=31).contains(&d)) && numero(m, 2).is_some_and(|m| (1..=12).contains(&m)) && numero(a, 4).is_some(),
        _ => false,
    }
}

/// A linha da resposta. A linha que começa com "#", "```" ou "~~~" ganha uma barra invertida na
/// frente, para não abrir uma seção nova nem um bloco de código no arquivo.
fn linha_da_resposta(resposta: &str, data: &str) -> Result<String, String> {
    let resposta = resposta.trim();
    if resposta.is_empty() {
        return Err("A resposta está vazia.".to_string());
    }
    if !data_valida(data) {
        return Err(format!("A data \"{data}\" não está no formato dd/mm/aaaa."));
    }
    let linhas: Vec<String> = resposta
        .lines()
        .map(|l| {
            let sem_espaco = l.trim_start();
            let abre = sem_espaco.starts_with('#') || sem_espaco.starts_with("```") || sem_espaco.starts_with("~~~");
            if abre { format!("\\{}", sem_espaco.trim_end()) } else { l.trim_end().to_string() }
        })
        .collect();
    Ok(format!("**Resposta do dono ({data}):** {}", linhas.join("\n")))
}

/// O arquivo com a resposta no fim da seção. A seção precisa estar no arquivo uma vez só, começando
/// uma linha e seguida do fim do arquivo ou da próxima seção: senão, ela mudou desde a leitura.
pub fn responder_no_texto(texto: &str, secao: &str, resposta: &str, data: &str) -> Result<String, String> {
    if !secao.starts_with("## ") {
        return Err("Só uma seção de pergunta recebe resposta.".to_string());
    }
    let linha = linha_da_resposta(resposta, data)?;
    let mut achadas = texto.match_indices(secao).map(|(i, _)| i);
    let (Some(inicio), None) = (achadas.next(), achadas.next()) else { return Err(MUDOU.to_string()) };
    let fim = inicio + secao.len();
    let depois = &texto[fim..];
    let comeca_linha = inicio == 0 || texto[..inicio].ends_with('\n');
    if !comeca_linha || !(depois.is_empty() || depois.starts_with("\n## ")) {
        return Err(MUDOU.to_string());
    }
    let corpo = secao.trim_end();
    let resto = &secao[corpo.len()..];
    let fecho = if resto.is_empty() { "\n" } else { resto };
    Ok(format!("{}{corpo}\n\n{linha}{fecho}{depois}", &texto[..inicio]))
}

/// Grava a resposta no arquivo de perguntas ao lado do quadro achado nas raízes, e só nele.
pub fn responder_nas_raizes(raizes: &[PathBuf], secao: &str, resposta: &str, data: &str) -> Result<(), String> {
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
    fs::write(&real, novo).map_err(|e| format!("A resposta não pôde ser gravada: {e}"))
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
