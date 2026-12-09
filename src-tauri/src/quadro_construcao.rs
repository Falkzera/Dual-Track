//! O quadro de construção do projeto (UC26, história H16.1 do mapa): o quadro de tarefas que um
//! projeto usa para coordenar várias sessões ao mesmo tempo, fora do git. É o Markdown, na raiz
//! ou numa pasta de primeiro nível, com uma tabela "ID", "Tarefa" e "Depende de", ao lado de uma
//! pasta `tarefas/`, com uma pasta por tarefa pega (`dono.txt`, `notas.txt`, `feito.txt`) e as
//! largadas em `tarefas/.largadas/`; ao lado dele, as perguntas ao dono (`perguntas.md`) e os
//! achados da supervisão (`supervisao/<ID>.md`), da história H16.2. Só se lê: quem escreve são
//! as sessões, pelos comandos do próprio projeto. O estado de cada tarefa é a tela que dá (RN-19).

use crate::{formato, git, worktree};
use serde::Serialize;
use std::collections::HashMap;
use std::fs;
use std::io::{Read, Seek, SeekFrom};
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};

/// O arquivo maior do que isto não é lido: o quadro e as notas são texto curto.
pub(crate) const TAMANHO_MAXIMO: u64 = 1_000_000;
/// Das notas, só o fim: a última nota é o que o cartão mostra.
const FIM_DAS_NOTAS: u64 = 64 * 1024;
/// A lista das worktrees muda pouco; o quadro é relido a cada poucos segundos.
const VALIDADE_DAS_RAIZES: Duration = Duration::from_secs(15);

/// A pasta principal de cada pasta lida, com a hora em que o git foi chamado.
type Principais = Mutex<HashMap<PathBuf, (Instant, Option<PathBuf>)>>;
/// O melhor candidato a quadro: a nota, o Markdown, a pasta de tarefas e as linhas.
type Candidato = ((usize, usize), PathBuf, PathBuf, Vec<TarefaDoQuadro>);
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
    /// A última linha de `notas.txt` que começa com a data e a hora; sem nenhuma, a última linha.
    pub ultima_nota: String,
    /// As notas do fim do arquivo (os últimos 64 KB).
    pub notas: u32,
    /// A linha `fim:` de `feito.txt`; vazia quando a tarefa não terminou.
    pub fim: String,
    pub resumo: String,
    pub largadas: u32,
}

/// Os achados que um agente supervisor deixou para uma tarefa, em `supervisao/<ID>.md`.
#[derive(Debug, Clone, Default, PartialEq, Serialize)]
pub struct AchadoDaSupervisao {
    pub id: String,
    /// O arquivo, relativo à raiz.
    pub arquivo: String,
    pub texto: String,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize)]
pub struct QuadroDeConstrucao {
    /// A pasta onde o quadro foi achado: a principal do repositório ou a lida.
    pub raiz: String,
    /// O Markdown do quadro, relativo à raiz.
    pub arquivo: String,
    pub tarefas: Vec<TarefaDoQuadro>,
    /// O texto de `perguntas.md`, ao lado do quadro; vazio quando não existe (H16.2).
    pub perguntas: String,
    /// O arquivo existe, mas não se deixa ler (passa de 1 MB, por exemplo): o que espera o dono
    /// fica desconhecido, e não vazio.
    pub perguntas_ilegiveis: bool,
    pub arquivo_de_perguntas: String,
    /// Os achados não vazios da supervisão, um por tarefa do quadro.
    pub supervisao: Vec<AchadoDaSupervisao>,
}

/// O ID vira nome de pasta: só letra, número, ponto, hífen e sublinhado, sem começar por ponto.
fn id_seguro(id: &str) -> bool {
    !id.is_empty() && !id.starts_with('.') && id.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_'))
}

fn limpa(celula: &str) -> String {
    celula.trim().trim_matches(|c| matches!(c, '*' | '`' | '_')).trim().to_string()
}

/// As células da linha, separadas pela barra que não está escapada (`\|` fica no texto).
fn celulas(linha: &str) -> Vec<String> {
    let miolo = linha.trim().trim_start_matches('|');
    let miolo = if miolo.ends_with('|') && !miolo.ends_with("\\|") { &miolo[..miolo.len() - 1] } else { miolo };
    let mut saida = vec![String::new()];
    let mut letras = miolo.chars().peekable();
    while let Some(c) = letras.next() {
        let atual = saida.last_mut().expect("começa com uma célula");
        match c {
            '\\' if letras.peek() == Some(&'|') => atual.push(letras.next().unwrap_or('|')),
            '|' => saida.push(String::new()),
            _ => atual.push(c),
        }
    }
    saida.iter().map(|c| limpa(c)).collect()
}

/// As dependências, separadas por vírgula, ponto e vírgula, barra ou "e". "Nada", "nenhum" e o
/// traço dizem que não há; o texto que não é ID fica como veio.
fn dependencias(celula: &str) -> Vec<String> {
    celula
        .replace(" e ", ",")
        .replace(" E ", ",")
        .split([',', ';', '/'])
        .map(limpa)
        .filter(|d| !d.is_empty() && !matches!(d.to_lowercase().as_str(), "nada" | "nenhuma" | "nenhum" | "-" | "—" | "–"))
        .collect()
}

/// As colunas do cabeçalho "ID", "Tarefa" (ou "Tarefas"), "Depende de" (ou "Dependências") e,
/// se houver, "Tipo".
fn cabecalho(c: &[String]) -> Option<(usize, usize, usize, Option<usize>)> {
    let achar = |f: &dyn Fn(&str) -> bool| c.iter().position(|x| f(&x.to_lowercase()));
    Some((achar(&|x| x == "id")?, achar(&|x| x.starts_with("tarefa"))?, achar(&|x| x.starts_with("depend"))?, achar(&|x| x == "tipo")))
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
        // O ID repetido, noutra tabela do mesmo arquivo, fica com a primeira linha.
        if !id_seguro(&id) || id.chars().all(|ch| ch == '-') || tarefas.iter().any(|t: &TarefaDoQuadro| t.id == id) {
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

/// O arquivo comum dentro de `dentro`, depois de resolvido todo link simbólico, e o tamanho dele.
pub(crate) fn arquivo_dentro(dentro: &Path, caminho: &Path) -> Option<(PathBuf, u64)> {
    let real = caminho.canonicalize().ok()?;
    let meta = fs::metadata(&real).ok()?;
    (real.starts_with(dentro) && meta.is_file()).then_some((real, meta.len()))
}

/// O texto tem a tabela do quadro, com ao menos uma linha: a conferência do quadro apontado.
pub fn tem_tabela(texto: &str) -> bool {
    !linhas_do_quadro(texto).is_empty()
}

/// O texto de um arquivo dentro de `dentro`, até o limite. O byte que não é UTF-8 vira "\u{fffd}".
pub(crate) fn texto_dentro(dentro: &Path, caminho: &Path) -> Option<String> {
    let (real, tamanho) = arquivo_dentro(dentro, caminho).filter(|(_, n)| *n <= TAMANHO_MAXIMO)?;
    let mut bytes = Vec::with_capacity(tamanho as usize);
    fs::File::open(real).ok()?.take(TAMANHO_MAXIMO).read_to_end(&mut bytes).ok()?;
    Some(String::from_utf8_lossy(&bytes).into_owned())
}

/// Os últimos `quanto` bytes do arquivo, a partir da primeira linha inteira.
fn fim_dentro(dentro: &Path, caminho: &Path, quanto: u64) -> Option<String> {
    let (real, tamanho) = arquivo_dentro(dentro, caminho)?;
    let mut arquivo = fs::File::open(real).ok()?;
    arquivo.seek(SeekFrom::Start(tamanho.saturating_sub(quanto))).ok()?;
    let mut bytes = Vec::new();
    arquivo.take(quanto).read_to_end(&mut bytes).ok()?;
    let texto = String::from_utf8_lossy(&bytes).into_owned();
    Some(if tamanho > quanto { texto.split_once('\n').map(|(_, r)| r.to_string()).unwrap_or_default() } else { texto })
}

fn comeca_com_data(linha: &str) -> bool {
    let b = linha.as_bytes();
    let digitos = |r: std::ops::Range<usize>| b[r].iter().all(u8::is_ascii_digit);
    b.len() >= 10 && b[4] == b'-' && b[7] == b'-' && digitos(0..4) && digitos(5..7) && digitos(8..10)
}

/// A pasta largada de uma tarefa: `<ID>-AAAAMMDD-HHMMSS`, como o comando de largar a nomeia.
fn largada_de(nome: &str, id: &str) -> bool {
    let Some(resto) = nome.strip_prefix(id).and_then(|r| r.strip_prefix('-')) else { return false };
    let b = resto.as_bytes();
    b.len() == 15 && b[8] == b'-' && b[..8].iter().chain(&b[9..]).all(u8::is_ascii_digit)
}

fn campo(texto: &str, nome: &str) -> String {
    texto.lines().find_map(|l| l.trim().strip_prefix(nome)).map(|v| v.trim().to_string()).unwrap_or_default()
}

/// O que a pasta `tarefas/<ID>/` diz da tarefa, e as vezes que ela foi largada.
fn ler_a_pasta(tarefas: &Path, largadas: &[String], t: &mut TarefaDoQuadro) {
    t.largadas = largadas.iter().filter(|n| largada_de(n, &t.id)).count() as u32;
    let Some(pasta) = tarefas.join(&t.id).canonicalize().ok().filter(|p| p.starts_with(tarefas) && p.is_dir()) else { return };
    t.pasta = true;
    if let Some(dono) = texto_dentro(tarefas, &pasta.join("dono.txt")) {
        t.quem = campo(&dono, "quem:");
        t.inicio = campo(&dono, "inicio:");
    }
    if let Some(notas) = fim_dentro(tarefas, &pasta.join("notas.txt"), FIM_DAS_NOTAS) {
        let linhas: Vec<&str> = notas.lines().map(str::trim).filter(|l| !l.is_empty()).collect();
        t.notas = linhas.len() as u32;
        let ultima = linhas.iter().rev().find(|l| comeca_com_data(l)).or(linhas.last());
        t.ultima_nota = ultima.map(|l| l.to_string()).unwrap_or_default();
    }
    // O `feito.txt` que existe diz que a tarefa terminou, mesmo quando não dá para lê-lo.
    let feito = pasta.join("feito.txt");
    if arquivo_dentro(tarefas, &feito).is_some() {
        let texto = texto_dentro(tarefas, &feito).unwrap_or_default();
        t.fim = campo(&texto, "fim:");
        t.resumo = texto.lines().map(str::trim).filter(|l| !l.is_empty() && !l.starts_with("fim:")).collect::<Vec<_>>().join(" ");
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

/// As pastas largadas, só quando `.largadas` é uma pasta de verdade, e não um link.
fn largadas_em(tarefas: &Path) -> Vec<String> {
    let pasta = tarefas.join(".largadas");
    if !fs::symlink_metadata(&pasta).is_ok_and(|m| m.is_dir()) {
        return Vec::new();
    }
    fs::read_dir(pasta).map(|itens| itens.flatten().filter_map(|e| e.file_name().to_str().map(String::from)).collect()).unwrap_or_default()
}

/// O quadro apontado na tela (UC28), com a pasta `tarefas/` de verdade ao lado.
fn o_apontado(raiz: &Path) -> Option<Candidato> {
    let md = formato::apontado(raiz, formato::Qual::Quadro)?;
    let ao_lado = md.parent()?.join("tarefas");
    if !fs::symlink_metadata(&ao_lado).is_ok_and(|m| m.is_dir()) {
        return None;
    }
    let tarefas = linhas_do_quadro(&texto_dentro(raiz, &md)?);
    (!tarefas.is_empty()).then(|| ((usize::MAX, 0), md, ao_lado.canonicalize().unwrap_or(ao_lado), tarefas))
}

/// O quadro que o painel acha sozinho numa raiz: o Markdown com mais tarefas pegas na pasta
/// `tarefas/` ao lado e, empatando, com mais linhas. O exemplo de um guia ao lado do quadro não
/// toma o lugar dele.
fn achado_na_raiz(raiz: &Path) -> Option<Candidato> {
    let mut melhor: Option<Candidato> = None;
    for pasta in pastas_com_tarefas(raiz) {
        let Some(tarefas_dir) = pasta.join("tarefas").canonicalize().ok().filter(|p| p.starts_with(raiz)) else { continue };
        let Ok(itens) = fs::read_dir(&pasta) else { continue };
        let mut mds: Vec<PathBuf> = itens.flatten().map(|e| e.path()).filter(|p| p.extension().is_some_and(|x| x == "md")).collect();
        mds.sort();
        for md in mds {
            let Some(texto) = texto_dentro(raiz, &md) else { continue };
            let tarefas = linhas_do_quadro(&texto);
            let pegas = tarefas.iter().filter(|t| tarefas_dir.join(&t.id).is_dir()).count();
            let nota = (pegas, tarefas.len());
            if !tarefas.is_empty() && melhor.as_ref().is_none_or(|(n, ..)| nota > *n) {
                melhor = Some((nota, md, tarefas_dir.clone(), tarefas));
            }
        }
    }
    melhor
}

/// O quadro escolhido, com o que se lê ao lado dele.
fn montar(raiz: &Path, (_, md, tarefas_dir, mut tarefas): Candidato) -> Option<QuadroDeConstrucao> {
    let largadas = largadas_em(&tarefas_dir);
    for t in &mut tarefas {
        ler_a_pasta(&tarefas_dir, &largadas, t);
    }
    // Ao lado do quadro, as perguntas ao dono e os achados da supervisão de cada tarefa (H16.2).
    let pasta = md.parent()?.to_path_buf();
    let relativo = |p: &Path| p.strip_prefix(raiz).map(|r| r.to_string_lossy().to_string()).unwrap_or_default();
    let caminho_das_perguntas = pasta.join("perguntas.md");
    let existe = arquivo_dentro(&pasta, &caminho_das_perguntas).is_some();
    let perguntas = if existe { texto_dentro(&pasta, &caminho_das_perguntas) } else { None };
    let perguntas_ilegiveis = existe && perguntas.is_none();
    let arquivo_de_perguntas = if existe { relativo(&caminho_das_perguntas) } else { String::new() };
    // Os achados somam no máximo o limite de um arquivo: a leitura se repete a cada poucos segundos.
    let mut total = 0;
    let mut supervisao = Vec::new();
    for t in &tarefas {
        let caminho = pasta.join("supervisao").join(format!("{}.md", t.id));
        let Some(texto) = texto_dentro(&pasta, &caminho).filter(|x| !x.trim().is_empty()) else { continue };
        total += texto.len() as u64;
        if total > TAMANHO_MAXIMO {
            break;
        }
        supervisao.push(AchadoDaSupervisao { id: t.id.clone(), arquivo: relativo(&caminho), texto });
    }
    Some(QuadroDeConstrucao {
        raiz: raiz.to_string_lossy().to_string(),
        arquivo: relativo(&md),
        tarefas,
        perguntas: perguntas.unwrap_or_default(),
        perguntas_ilegiveis,
        arquivo_de_perguntas,
        supervisao,
    })
}

/// O quadro apontado na tela vem antes, em qualquer das raízes (RN-21); sem ele, o primeiro
/// que o painel acha sozinho nas raízes, na ordem.
pub fn ler(raizes: &[PathBuf]) -> Option<QuadroDeConstrucao> {
    let raizes: Vec<PathBuf> = raizes.iter().filter_map(|r| r.canonicalize().ok()).collect();
    let apontado = raizes.iter().find_map(|r| Some((r, o_apontado(r)?)));
    let (raiz, escolhido) = apontado.or_else(|| raizes.iter().find_map(|r| Some((r, achado_na_raiz(r)?))))?;
    montar(raiz, escolhido)
}

/// A pasta principal do repositório, a primeira da lista das worktrees, e a pasta lida, sem
/// repetir: o quadro fica fora do git, só na pasta principal. A principal fica guardada 15 s,
/// para a releitura do quadro não chamar o git a cada vez.
pub fn raizes(pasta: &Path) -> Vec<PathBuf> {
    static GUARDADAS: OnceLock<Principais> = OnceLock::new();
    let guardadas = GUARDADAS.get_or_init(Default::default);
    let valida = |(quando, p): &(Instant, Option<PathBuf>)| (quando.elapsed() < VALIDADE_DAS_RAIZES).then(|| p.clone());
    let guardada = guardadas.lock().ok().and_then(|g| g.get(pasta).and_then(valida));
    let principal = guardada.unwrap_or_else(|| {
        let lida = git::worktrees(pasta).into_iter().next().map(|w| w.path);
        if let Ok(mut g) = guardadas.lock() {
            g.insert(pasta.to_path_buf(), (Instant::now(), lida.clone()));
        }
        lida
    });
    let mut saida: Vec<PathBuf> = Vec::new();
    let candidatas = principal.into_iter().chain([pasta.to_path_buf()]);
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
