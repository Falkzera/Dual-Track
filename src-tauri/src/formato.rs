//! O formato apontado na tela (UC28, história H16.3 do mapa): quando o painel não acha sozinho o
//! mapa de histórias ou o quadro de construção, o dono aponta o arquivo no diagnóstico. A escolha
//! fica na pasta de configuração do app, por projeto (a pasta principal do repositório), como o
//! caminho relativo à pasta do projeto, e vale em toda worktree dele. Nunca no projeto (RN-21).

use crate::{quadro_construcao, worktree};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Qual {
    Mapa,
    Quadro,
}

impl Qual {
    fn de(nome: &str) -> Result<Self, String> {
        match nome {
            "mapa" => Ok(Qual::Mapa),
            "quadro" => Ok(Qual::Quadro),
            _ => Err(format!("O painel não aponta \"{nome}\".")),
        }
    }
}

/// O que está apontado num projeto; vazio é o que o painel procura sozinho.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct Apontados {
    #[serde(default)]
    pub mapa: String,
    #[serde(default)]
    pub quadro: String,
}

impl Apontados {
    fn de_mut(&mut self, qual: Qual) -> &mut String {
        match qual {
            Qual::Mapa => &mut self.mapa,
            Qual::Quadro => &mut self.quadro,
        }
    }
}

/// O apontado e se ele existe na pasta lida (o quadro, também na principal).
#[derive(Debug, Clone, Default, PartialEq, Serialize)]
pub struct FormatoApontado {
    pub mapa: String,
    pub quadro: String,
    pub mapa_aqui: bool,
    pub quadro_aqui: bool,
}

#[derive(Default)]
struct Estado {
    /// Onde gravar; vazio quando o arquivo guardado não se deixou ler, para não apagar as escolhas.
    arquivo: Option<PathBuf>,
    projetos: BTreeMap<String, Apontados>,
}

fn estado() -> &'static Mutex<Estado> {
    static ESTADO: OnceLock<Mutex<Estado>> = OnceLock::new();
    ESTADO.get_or_init(Default::default)
}

/// Lê as escolhas guardadas em `arquivo`, ao subir o app. O arquivo que existe e não se deixa ler
/// não é sobrescrito: as escolhas novas valem até o app fechar.
pub fn carregar(arquivo: PathBuf) {
    let lidos = match fs::read_to_string(&arquivo) {
        Ok(t) => serde_json::from_str::<BTreeMap<String, Apontados>>(&t).ok(),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Some(BTreeMap::new()),
        Err(_) => None,
    };
    if let Ok(mut e) = estado().lock() {
        e.arquivo = lidos.is_some().then_some(arquivo);
        e.projetos.extend(lidos.unwrap_or_default());
    }
}

/// Grava num arquivo ao lado e troca de nome: o app que fecha no meio não deixa o arquivo pela metade.
fn gravar(e: &Estado) {
    if let Some(arquivo) = &e.arquivo {
        if let Some(pai) = arquivo.parent() {
            let _ = fs::create_dir_all(pai);
        }
        let novo = arquivo.with_extension("json.novo");
        if fs::write(&novo, serde_json::to_string_pretty(&e.projetos).unwrap_or_default()).is_ok() {
            let _ = fs::rename(&novo, arquivo);
        }
    }
}

/// A pasta principal do repositório, sem chamar o git: numa worktree, o `.git` é um arquivo que
/// aponta para `<principal>/.git/worktrees/<nome>`. Fora disso, a própria pasta: o submódulo, que
/// aponta para `.git/modules/<nome>` do projeto de cima, é um projeto à parte.
pub fn raiz_principal(pasta: &Path) -> PathBuf {
    let real = pasta.canonicalize().unwrap_or_else(|_| pasta.to_path_buf());
    let principal = fs::read_to_string(real.join(".git"))
        .ok()
        .and_then(|t| t.trim().strip_prefix("gitdir:").and_then(|d| real.join(d.trim()).canonicalize().ok()))
        .and_then(|d| {
            let worktrees = d.parent().filter(|w| w.file_name().is_some_and(|n| n == "worktrees"))?;
            worktrees.parent().filter(|g| g.file_name().is_some_and(|n| n == ".git"))?.parent().map(Path::to_path_buf)
        });
    principal.unwrap_or(real)
}

fn chave(pasta: &Path) -> String {
    raiz_principal(pasta).to_string_lossy().to_string()
}

pub fn apontados(pasta: &Path) -> Apontados {
    let chave = chave(pasta);
    estado().lock().ok().and_then(|e| e.projetos.get(&chave).cloned()).unwrap_or_default()
}

/// O arquivo apontado, quando existe como arquivo comum dentro da pasta.
pub fn apontado(pasta: &Path, qual: Qual) -> Option<PathBuf> {
    let mut a = apontados(pasta);
    let relativo = a.de_mut(qual).clone();
    if relativo.is_empty() {
        return None;
    }
    let raiz = pasta.canonicalize().ok()?;
    let real = raiz.join(relativo).canonicalize().ok()?;
    (real.starts_with(&raiz) && real.is_file()).then_some(real)
}

/// Confere e guarda o arquivo escolhido (RN-21): um `.md` dentro da pasta lida ou da principal;
/// o quadro, com a tabela e a pasta `tarefas/` ao lado.
pub fn apontar(pasta: &Path, qual: Qual, escolhido: &Path) -> Result<Apontados, String> {
    let real = escolhido.canonicalize().map_err(|_| "O arquivo escolhido não existe.".to_string())?;
    if real.extension().is_none_or(|x| x != "md") {
        return Err("Só um arquivo .md pode ser apontado.".to_string());
    }
    let lida = pasta.canonicalize().map_err(|_| "A pasta lida não existe.".to_string())?;
    let mut raizes = [lida, raiz_principal(pasta)];
    raizes.sort_by_key(|r| std::cmp::Reverse(r.as_os_str().len()));
    let raiz = raizes.iter().find(|r| real.starts_with(r)).ok_or("O arquivo está fora do projeto.")?;
    let relativo = real.strip_prefix(raiz).map_err(|_| "O arquivo está fora do projeto.")?.to_string_lossy().to_string();
    // A pasta no meio do caminho com o próprio `.git` é outra worktree ou outro repositório.
    if real.ancestors().skip(1).take_while(|a| a != raiz).any(|a| a.join(".git").exists()) {
        return Err("O arquivo está dentro de outra worktree ou de outro repositório.".to_string());
    }
    if qual == Qual::Quadro {
        if fs::metadata(&real).is_ok_and(|m| m.len() > quadro_construcao::TAMANHO_MAXIMO) {
            return Err("O quadro passa de 1 MB, o limite que o painel lê.".to_string());
        }
        let texto = quadro_construcao::texto_dentro(raiz, &real).ok_or("O arquivo não se deixa ler.")?;
        if !quadro_construcao::tem_tabela(&texto) {
            return Err("Falta a tabela \"ID\", \"Tarefa\" e \"Depende de\" no arquivo.".to_string());
        }
        let tarefas = real.parent().map(|p| p.join("tarefas"));
        if !tarefas.is_some_and(|t| fs::symlink_metadata(t).is_ok_and(|m| m.is_dir())) {
            return Err("Falta a pasta tarefas/ ao lado do quadro.".to_string());
        }
    }
    let mut e = estado().lock().map_err(|_| "A escolha não pôde ser guardada.".to_string())?;
    let atual = e.projetos.entry(chave(pasta)).or_default();
    *atual.de_mut(qual) = relativo;
    let saida = atual.clone();
    gravar(&e);
    Ok(saida)
}

pub fn esquecer(pasta: &Path, qual: Qual) -> Apontados {
    let chave = chave(pasta);
    let Ok(mut e) = estado().lock() else { return Apontados::default() };
    let saida = e.projetos.get_mut(&chave).map(|a| {
        a.de_mut(qual).clear();
        a.clone()
    });
    if saida.as_ref().is_some_and(|a| a == &Apontados::default()) {
        e.projetos.remove(&chave);
    }
    gravar(&e);
    saida.unwrap_or_default()
}

/// O apontado e se ele está nesta pasta; o quadro, que fica fora do git, também na principal.
pub fn no_disco(pasta: &Path) -> FormatoApontado {
    let a = apontados(pasta);
    FormatoApontado {
        mapa_aqui: apontado(pasta, Qual::Mapa).is_some(),
        quadro_aqui: [pasta.to_path_buf(), raiz_principal(pasta)].iter().any(|r| apontado(r, Qual::Quadro).is_some()),
        mapa: a.mapa,
        quadro: a.quadro,
    }
}

#[tauri::command]
pub async fn read_pointed_format_command(repo_path: Option<String>) -> Result<FormatoApontado, String> {
    crate::bloqueante(move || worktree::resolve_repo_root(repo_path).map(|p| no_disco(&p))).await?
}

/// Abre a janela do macOS para escolher o arquivo, na pasta lida. Sem escolha, nada muda.
#[tauri::command]
pub async fn point_format_command(app: tauri::AppHandle, repo_path: Option<String>, qual: String) -> Result<Option<FormatoApontado>, String> {
    use tauri_plugin_dialog::DialogExt;
    let qual = Qual::de(&qual)?;
    let pasta = crate::bloqueante(move || worktree::resolve_repo_root(repo_path)).await??;
    let titulo = if qual == Qual::Mapa { "Apontar o mapa de histórias" } else { "Apontar o quadro de construção" };
    let inicio = pasta.clone();
    let escolhido = crate::bloqueante(move || app.dialog().file().set_title(titulo).set_directory(inicio).add_filter("Markdown", &["md"]).blocking_pick_file()).await?;
    let Some(arquivo) = escolhido.and_then(|p| p.into_path().ok()) else { return Ok(None) };
    crate::bloqueante(move || apontar(&pasta, qual, &arquivo).map(|_| Some(no_disco(&pasta)))).await?
}

#[tauri::command]
pub async fn forget_format_command(repo_path: Option<String>, qual: String) -> Result<FormatoApontado, String> {
    let qual = Qual::de(&qual)?;
    crate::bloqueante(move || {
        let pasta = worktree::resolve_repo_root(repo_path)?;
        esquecer(&pasta, qual);
        Ok(no_disco(&pasta))
    })
    .await?
}

#[cfg(test)]
#[path = "formato_tests.rs"]
mod tests;
