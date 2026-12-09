//! O quadro de construção do projeto (UC26, história H16.1 do mapa): o quadro de tarefas que um
//! projeto usa para coordenar várias sessões ao mesmo tempo, fora do git. É o Markdown, na raiz
//! ou numa pasta de primeiro nível, com uma tabela "ID", "Tarefa" e "Depende de", ao lado de uma
//! pasta `tarefas/`, com uma pasta por tarefa pega (`dono.txt`, `notas.txt`, `feito.txt`) e as
//! largadas em `tarefas/.largadas/`. Só se lê: quem escreve são as sessões, pelos comandos do
//! próprio projeto. O estado de cada tarefa é a tela que dá, a partir do que vem daqui (RN-19).

use crate::{git, worktree};
use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};

/// O arquivo maior do que isto não é lido: o quadro e as notas são texto curto.
const TAMANHO_MAXIMO: u64 = 1_000_000;
/// As pastas de primeiro nível onde o quadro não é procurado, além das escondidas.
const IGNORADAS: &[&str] = &["node_modules", "target", "dist", "build", "vendor"];

#[derive(Debug, Clone, Default, PartialEq, Serialize)]
pub struct TarefaDoQuadro {
    pub id: String,
    pub titulo: String,
    /// As dependências, na ordem do quadro. O texto que não é ID fica como veio.
    pub depende: Vec<String>,
    pub tipo: String,
    /// A pasta da tarefa existe dentro de `tarefas/`: alguém pegou a tarefa.
    pub pasta: bool,
    pub quem: String,
    pub inicio: String,
    /// A última linha de `notas.txt`, com a data e a hora no começo.
    pub ultima_nota: String,
    pub notas: u32,
    /// A linha `fim:` de `feito.txt`; vazia quando a tarefa não terminou.
    pub fim: String,
    pub resumo: String,
    pub largadas: u32,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize)]
pub struct QuadroDeConstrucao {
    /// A pasta onde o quadro foi achado: a principal do repositório ou a lida.
    pub raiz: String,
    /// O Markdown do quadro, relativo à raiz.
    pub arquivo: String,
    pub tarefas: Vec<TarefaDoQuadro>,
}

/// O ID vira nome de pasta: só letra, número, ponto, hífen e sublinhado, e nunca "." ou "..".
fn id_seguro(id: &str) -> bool {
    !id.is_empty() && id != "." && id != ".." && id.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_'))
}

fn limpa(celula: &str) -> String {
    celula.trim().trim_matches(|c| c == '*' || c == '`').trim().to_string()
}

fn celulas(linha: &str) -> Vec<String> {
    linha.trim().trim_start_matches('|').trim_end_matches('|').split('|').map(limpa).collect()
}

fn dependencias(celula: &str) -> Vec<String> {
    celula
        .replace(" e ", ",")
        .split([',', ';'])
        .map(limpa)
        .filter(|d| !d.is_empty() && !matches!(d.to_lowercase().as_str(), "nada" | "nenhuma" | "-"))
        .collect()
}

/// As colunas do cabeçalho "ID", "Tarefa", "Depende de" e, se houver, "Tipo".
fn cabecalho(c: &[String]) -> Option<(usize, usize, usize, Option<usize>)> {
    let achar = |f: &dyn Fn(&str) -> bool| c.iter().position(|x| f(&x.to_lowercase()));
    Some((achar(&|x| x == "id")?, achar(&|x| x == "tarefa")?, achar(&|x| x.starts_with("depende"))?, achar(&|x| x == "tipo")))
}

/// As linhas das tabelas cujo cabeçalho tem "ID", "Tarefa" e "Depende de".
fn linhas_do_quadro(texto: &str) -> Vec<TarefaDoQuadro> {
    let mut tarefas = Vec::new();
    let mut colunas = None;
    for linha in texto.lines() {
        if !linha.trim_start().starts_with('|') {
            colunas = None;
            continue;
        }
        let c = celulas(linha);
        if let Some(cab) = cabecalho(&c) {
            colunas = Some(cab);
            continue;
        }
        let Some((i, t, d, tipo)) = colunas else { continue };
        let celula = |n: usize| c.get(n).cloned().unwrap_or_default();
        let id = celula(i);
        if !id_seguro(&id) || id.chars().all(|ch| ch == '-') {
            continue;
        }
        tarefas.push(TarefaDoQuadro {
            titulo: celula(t),
            depende: dependencias(&celula(d)),
            tipo: tipo.map(celula).unwrap_or_default(),
            id,
            ..Default::default()
        });
    }
    tarefas
}

/// O texto de um arquivo dentro de `dentro`, depois de resolvido todo link simbólico.
fn texto_dentro(dentro: &Path, caminho: &Path) -> Option<String> {
    let real = caminho.canonicalize().ok()?;
    let meta = fs::metadata(&real).ok()?;
    if !real.starts_with(dentro) || !meta.is_file() || meta.len() > TAMANHO_MAXIMO {
        return None;
    }
    fs::read_to_string(real).ok()
}

fn campo(texto: &str, nome: &str) -> String {
    texto.lines().find_map(|l| l.trim().strip_prefix(nome)).map(|v| v.trim().to_string()).unwrap_or_default()
}

/// O que a pasta `tarefas/<ID>/` diz da tarefa, e as vezes que ela foi largada.
fn ler_a_pasta(tarefas: &Path, largadas: &[String], t: &mut TarefaDoQuadro) {
    let prefixo = format!("{}-", t.id);
    t.largadas = largadas.iter().filter(|n| n.strip_prefix(&prefixo).is_some_and(|r| r.starts_with(|c: char| c.is_ascii_digit()))).count() as u32;
    let Some(pasta) = tarefas.join(&t.id).canonicalize().ok().filter(|p| p.starts_with(tarefas) && p.is_dir()) else { return };
    t.pasta = true;
    if let Some(dono) = texto_dentro(tarefas, &pasta.join("dono.txt")) {
        t.quem = campo(&dono, "quem:");
        t.inicio = campo(&dono, "inicio:");
    }
    if let Some(notas) = texto_dentro(tarefas, &pasta.join("notas.txt")) {
        let linhas: Vec<&str> = notas.lines().map(str::trim).filter(|l| !l.is_empty()).collect();
        t.notas = linhas.len() as u32;
        t.ultima_nota = linhas.last().map(|l| l.to_string()).unwrap_or_default();
    }
    if let Some(feito) = texto_dentro(tarefas, &pasta.join("feito.txt")) {
        t.fim = campo(&feito, "fim:");
        t.resumo = feito.lines().map(str::trim).filter(|l| !l.is_empty() && !l.starts_with("fim:")).collect::<Vec<_>>().join(" ");
        if t.fim.is_empty() {
            t.fim = "sem data".to_string();
        }
    }
}

/// As pastas onde o quadro pode estar: a raiz e as de primeiro nível, sem as escondidas e as
/// de dependência ou de build, cada uma só se tem `tarefas/` dentro dela.
fn pastas_com_tarefas(raiz: &Path) -> Vec<PathBuf> {
    let mut pastas = vec![raiz.to_path_buf()];
    if let Ok(itens) = fs::read_dir(raiz) {
        let mut filhas: Vec<PathBuf> = itens
            .flatten()
            .filter(|e| e.file_type().is_ok_and(|t| t.is_dir()))
            .filter(|e| e.file_name().to_str().is_some_and(|n| !n.starts_with('.') && !IGNORADAS.contains(&n)))
            .map(|e| e.path())
            .collect();
        filhas.sort();
        pastas.extend(filhas);
    }
    pastas.into_iter().filter(|p| fs::symlink_metadata(p.join("tarefas")).is_ok_and(|m| m.is_dir())).collect()
}

fn quadro_na_raiz(raiz: &Path) -> Option<QuadroDeConstrucao> {
    let raiz = raiz.canonicalize().ok()?;
    for pasta in pastas_com_tarefas(&raiz) {
        let Some(tarefas_dir) = pasta.join("tarefas").canonicalize().ok().filter(|p| p.starts_with(&raiz)) else { continue };
        let Ok(itens) = fs::read_dir(&pasta) else { continue };
        let mut mds: Vec<PathBuf> = itens.flatten().map(|e| e.path()).filter(|p| p.extension().is_some_and(|x| x == "md")).collect();
        mds.sort();
        for md in mds {
            let Some(texto) = texto_dentro(&raiz, &md) else { continue };
            let mut tarefas = linhas_do_quadro(&texto);
            if tarefas.is_empty() {
                continue;
            }
            let largadas: Vec<String> = fs::read_dir(tarefas_dir.join(".largadas"))
                .map(|itens| itens.flatten().filter_map(|e| e.file_name().to_str().map(String::from)).collect())
                .unwrap_or_default();
            for t in &mut tarefas {
                ler_a_pasta(&tarefas_dir, &largadas, t);
            }
            return Some(QuadroDeConstrucao {
                raiz: raiz.to_string_lossy().to_string(),
                arquivo: md.strip_prefix(&raiz).ok()?.to_string_lossy().to_string(),
                tarefas,
            });
        }
    }
    None
}

/// O primeiro quadro achado nas raízes, na ordem.
pub fn ler(raizes: &[PathBuf]) -> Option<QuadroDeConstrucao> {
    raizes.iter().find_map(|r| quadro_na_raiz(r))
}

/// A pasta principal do repositório, a primeira da lista das worktrees, e a pasta lida, sem
/// repetir: o quadro fica fora do git, só na pasta principal.
pub fn raizes(pasta: &Path) -> Vec<PathBuf> {
    let mut saida: Vec<PathBuf> = Vec::new();
    let candidatas = git::worktrees(pasta).into_iter().take(1).map(|w| w.path).chain([pasta.to_path_buf()]);
    for c in candidatas {
        let real = c.canonicalize().unwrap_or(c);
        if !saida.contains(&real) {
            saida.push(real);
        }
    }
    saida
}

#[tauri::command]
pub async fn read_build_board_command(repo_path: Option<String>) -> Result<Option<QuadroDeConstrucao>, String> {
    crate::bloqueante(move || Ok(ler(&raizes(&worktree::resolve_repo_root(repo_path)?)))).await?
}

#[cfg(test)]
#[path = "quadro_construcao_tests.rs"]
mod tests;
