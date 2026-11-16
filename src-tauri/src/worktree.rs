//! Qual pasta o painel lê. O padrão é o repositório do produto de teste (o Falcão Questões),
//! trocável pela variável DUAL_TRACK_REPO, e dentro dele a worktree cujo diário de onda
//! mudou por último. A tela pode escolher outra worktree da lista, que também traz as
//! worktrees de todo repositório em que há uma sessão do Claude Code aberta.

use crate::diary;
use crate::git;
use crate::sessoes;
use crate::models::WorktreeEntry;
use crate::telemetry::agora;
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant, UNIX_EPOCH};

pub const REPOSITORIO_PADRAO: &str = "/Users/voce/Projects/falcao-questoes-v2";

fn repositorio_padrao() -> PathBuf {
    std::env::var("DUAL_TRACK_REPO")
        .ok()
        .filter(|p| !p.trim().is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from(REPOSITORIO_PADRAO))
}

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

/// As worktrees do repositório, com a sugerida (a de diário mais recente) marcada.
pub fn listar(repositorio: Option<&Path>) -> Vec<WorktreeEntry> {
    let repo = repositorio.map(Path::to_path_buf).unwrap_or_else(repositorio_padrao);
    let repo_name = nome(&repo);
    let agora = agora();
    let mut lista: Vec<WorktreeEntry> = git::worktrees(&repo)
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

/// As worktrees do repositório padrão e as dos repositórios em que há uma sessão do Claude
/// aberta, mais a pasta da sessão que fica fora do git. É tudo o que a tela pode ler.
pub fn listar_tudo() -> Vec<WorktreeEntry> {
    let mut lista = listar(None);
    let mut vistas: HashSet<String> = lista.iter().map(|w| w.path.clone()).collect();
    let registros = sessoes::registros(&sessoes::pastas_de_config());
    let mut repositorios_lidos = HashSet::new();
    for (_, r) in &registros {
        let (raiz, repositorio, branch) = sessoes::info_da_pasta(Path::new(&r.cwd));
        if repositorios_lidos.insert(repositorio.clone()) {
            for mut w in listar(Some(&repositorio)) {
                if vistas.insert(w.path.clone()) {
                    w.suggested = false;
                    lista.push(w);
                }
            }
        }
        let caminho = raiz.to_string_lossy().to_string();
        if raiz.is_dir() && vistas.insert(caminho.clone()) {
            lista.push(WorktreeEntry {
                name: nome(&raiz),
                path: caminho,
                branch,
                head: String::new(),
                wave_id: String::new(),
                diary_updated_secs_ago: None,
                suggested: false,
                repo_name: nome(&repositorio),
            });
        }
    }
    if !lista.iter().any(|w| w.suggested) {
        // Sem o repositório padrão, a sugerida é a pasta da sessão que está trabalhando.
        let ativa = registros.iter().find(|(_, r)| r.status == "busy").or(registros.first());
        if let Some((_, r)) = ativa {
            let raiz = sessoes::info_da_pasta(Path::new(&r.cwd)).0.to_string_lossy().to_string();
            if let Some(w) = lista.iter_mut().find(|w| w.path == raiz) {
                w.suggested = true;
            }
        }
    }
    lista
}

/// A lista de pastas muda pouco; guardada por 10 s para não rodar o git a cada comando.
pub fn pastas_conhecidas() -> Vec<WorktreeEntry> {
    static CACHE: OnceLock<Mutex<Option<(Instant, Vec<WorktreeEntry>)>>> = OnceLock::new();
    let cache = CACHE.get_or_init(|| Mutex::new(None));
    if let Ok(mut guardada) = cache.lock() {
        if let Some((quando, lista)) = guardada.as_ref() {
            if quando.elapsed() < Duration::from_secs(10) {
                return lista.clone();
            }
        }
        let lista = listar_tudo();
        *guardada = Some((Instant::now(), lista.clone()));
        return lista;
    }
    listar_tudo()
}

/// A escolhida na tela só vale se for uma worktree do repositório; qualquer outro caminho
/// que chegue pela ponte com a tela cai na sugerida, para nenhum comando ler fora dele.
pub fn escolher_pasta(escolhida: Option<&str>, conhecidas: &[WorktreeEntry]) -> Option<PathBuf> {
    if let Some(e) = escolhida {
        if conhecidas.iter().any(|w| w.path == e) {
            return Some(PathBuf::from(e));
        }
    }
    conhecidas.iter().find(|w| w.suggested).map(|w| PathBuf::from(&w.path))
}

/// A pasta que os comandos leem: a escolhida na tela, se for do repositório; senão a sugerida.
pub fn resolve_repo_root(escolhida: Option<String>) -> PathBuf {
    if let Some(p) = escolher_pasta(escolhida.as_deref(), &pastas_conhecidas()) {
        return p;
    }
    let repo = repositorio_padrao();
    if repo.exists() {
        return repo;
    }
    std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."))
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
