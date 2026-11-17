//! Qual pasta o painel lê: uma worktree do projeto aberto (ver `projeto`). Sem escolha na
//! tela, a sugerida é a worktree cujo diário de onda mudou por último.

use crate::diary;
use crate::git;
use crate::models::WorktreeEntry;
use crate::projeto;
use crate::telemetry::agora;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{Duration, Instant, UNIX_EPOCH};

fn mtime_do_diario(worktree: &Path) -> Option<(String, u64)> {
    let d = diary::diario_ativo(worktree)?;
    let mais_recente = fs::read_dir(&d.pasta)
        .ok()?
        .flatten()
        .filter_map(|e| e.metadata().ok()?.modified().ok())
        .filter_map(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_secs())
        .max()?;
    Some((d.onda, mais_recente))
}

fn nome(caminho: &Path) -> String {
    caminho.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default()
}

/// As worktrees do repositório, com a sugerida (a de diário mais recente) marcada. Uma pasta
/// fora do git é a única entrada da lista.
pub fn listar(repo: &Path) -> Vec<WorktreeEntry> {
    let repo_name = nome(repo);
    let agora = agora();
    let mut lista: Vec<WorktreeEntry> = git::worktrees(repo)
        .into_iter()
        .filter(|w| w.path.exists())
        .map(|w| {
            let diario = mtime_do_diario(&w.path);
            WorktreeEntry {
                name: nome(&w.path),
                path: w.path.to_string_lossy().to_string(),
                branch: w.branch,
                head: w.head,
                wave_id: diario.as_ref().map(|(o, _)| o.clone()).unwrap_or_default(),
                diary_updated_secs_ago: diario.map(|(_, t)| agora.saturating_sub(t)),
                suggested: false,
                repo_name: repo_name.clone(),
            }
        })
        .collect();
    if lista.is_empty() && repo.is_dir() {
        lista.push(WorktreeEntry {
            name: repo_name.clone(),
            path: repo.to_string_lossy().to_string(),
            branch: String::new(),
            head: String::new(),
            wave_id: String::new(),
            diary_updated_secs_ago: None,
            suggested: false,
            repo_name,
        });
    }
    let sugerida = lista
        .iter()
        .enumerate()
        .filter_map(|(i, w)| w.diary_updated_secs_ago.map(|idade| (idade, i)))
        .min()
        .map(|(_, i)| i)
        .unwrap_or(0);
    if let Some(w) = lista.get_mut(sugerida) {
        w.suggested = true;
    }
    lista
}

static CACHE: Mutex<Option<(Instant, Vec<WorktreeEntry>)>> = Mutex::new(None);

/// As worktrees do projeto aberto. Mudam pouco: guardadas por 10 s para não rodar o git a cada
/// comando, e esquecidas quando outro projeto abre.
pub fn pastas_conhecidas() -> Vec<WorktreeEntry> {
    let ler = || projeto::raiz_atual().map(|r| listar(&r)).unwrap_or_default();
    let Ok(mut guardada) = CACHE.lock() else { return ler() };
    if let Some((quando, lista)) = guardada.as_ref() {
        if quando.elapsed() < Duration::from_secs(10) {
            return lista.clone();
        }
    }
    let lista = ler();
    *guardada = Some((Instant::now(), lista.clone()));
    lista
}

pub fn esquecer_pastas() {
    if let Ok(mut guardada) = CACHE.lock() {
        *guardada = None;
    }
}

/// A escolhida na tela só vale se for uma worktree do projeto; qualquer outro caminho que
/// chegue pela ponte com a tela cai na sugerida, para nenhum comando ler fora dele.
pub fn escolher_pasta(escolhida: Option<&str>, conhecidas: &[WorktreeEntry]) -> Option<PathBuf> {
    if let Some(e) = escolhida {
        if conhecidas.iter().any(|w| w.path == e) {
            return Some(PathBuf::from(e));
        }
    }
    conhecidas.iter().find(|w| w.suggested).map(|w| PathBuf::from(&w.path))
}

/// A pasta que os comandos leem: a escolhida na tela, se for do projeto; senão a sugerida.
/// Sem projeto aberto, nenhuma.
pub fn resolve_repo_root(escolhida: Option<String>) -> Result<PathBuf, String> {
    escolher_pasta(escolhida.as_deref(), &pastas_conhecidas()).ok_or_else(|| "Nenhuma pasta aberta. Use Abrir pasta.".to_string())
}

/// Os caminhos de todas as worktrees do repositório da pasta (para separar os processos).
pub fn caminhos_das_worktrees(pasta: &Path) -> Vec<String> {
    git::worktrees(pasta)
        .into_iter()
        .map(|w| w.path.to_string_lossy().to_string())
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn entrada(path: &str, sugerida: bool) -> WorktreeEntry {
        WorktreeEntry {
            path: path.to_string(),
            name: path.rsplit('/').next().unwrap_or(path).to_string(),
            branch: String::new(),
            head: String::new(),
            wave_id: String::new(),
            diary_updated_secs_ago: None,
            suggested: sugerida,
            repo_name: "r".to_string(),
        }
    }

    #[test]
    fn so_aceita_worktree_do_repositorio() {
        let lista = vec![entrada("/r/main", false), entrada("/r/.claude/worktrees/x", true)];
        assert_eq!(escolher_pasta(Some("/r/main"), &lista), Some(PathBuf::from("/r/main")));
        assert_eq!(escolher_pasta(Some("/Users/outra/pasta"), &lista), Some(PathBuf::from("/r/.claude/worktrees/x")));
        assert_eq!(escolher_pasta(None, &lista), Some(PathBuf::from("/r/.claude/worktrees/x")));
        assert_eq!(escolher_pasta(Some("/r/main"), &[]), None);
    }
}
