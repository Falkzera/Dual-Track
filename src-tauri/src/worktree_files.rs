//! Os arquivos que a worktree mexeu (sujos e comitados desde a base), com a idade e o
//! número de linhas de cada um, e o agrupamento por pasta que o painel da esquerda mostra.

use crate::models::{LiveFolderGroup, LiveModifiedFileEntry, LiveWorktreeFileStatus};
use std::collections::{BTreeMap, HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};
use std::time::UNIX_EPOCH;

fn fica_de_fora(caminho: &str) -> bool {
    ["node_modules/", "test-results/", "playwright-report/", ".sessao"]
        .iter()
        .any(|p| caminho.contains(p))
}

/// Conta as linhas de um arquivo sem reler o que não mudou desde a última leitura.
fn linhas_e_idade(caminho: &Path, agora: u64) -> Option<(u64, u64, usize)> {
    static CACHE: OnceLock<Mutex<HashMap<PathBuf, (u64, u64, usize)>>> = OnceLock::new();
    let meta = fs::metadata(caminho).ok()?;
    if !meta.is_file() {
        return None;
    }
    let mtime = meta
        .modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let tamanho = meta.len();
    let cache = CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    if let Ok(mapa) = cache.lock() {
        if let Some((m, t, linhas)) = mapa.get(caminho) {
            if *m == mtime && *t == tamanho {
                return Some((mtime, agora.saturating_sub(mtime), *linhas));
            }
        }
    }
    let linhas = if tamanho > 4_000_000 {
        0
    } else {
        fs::read(caminho)
            .map(|b| b.iter().filter(|&&c| c == b'\n').count())
            .unwrap_or(0)
    };
    if let Ok(mut mapa) = cache.lock() {
        mapa.insert(caminho.to_path_buf(), (mtime, tamanho, linhas));
    }
    Some((mtime, agora.saturating_sub(mtime), linhas))
}

fn pasta_e_nome(caminho: &str) -> (String, String) {
    match caminho.rsplit_once('/') {
        Some((pasta, nome)) => (pasta.to_string(), nome.to_string()),
        None => ("(raiz)".to_string(), caminho.to_string()),
    }
}

pub fn entradas_de_arquivo(
    worktree: &Path,
    sujos: &[LiveWorktreeFileStatus],
    comitados: &[LiveWorktreeFileStatus],
    agora: u64,
) -> Vec<LiveModifiedFileEntry> {
    let mut vistos = HashSet::new();
    let mut pontuados: Vec<(u64, LiveModifiedFileEntry)> = Vec::new();
    let candidatos = sujos
        .iter()
        .map(|s| (s, true))
        .chain(comitados.iter().map(|c| (c, false)));
    for (status, sujo) in candidatos {
        if fica_de_fora(&status.path) || !vistos.insert(status.path.clone()) {
            continue;
        }
        let Some((mtime, idade, linhas)) = linhas_e_idade(&worktree.join(&status.path), agora) else {
            continue;
        };
        let (pasta, nome) = pasta_e_nome(&status.path);
        // Sujo (sendo escrito agora) vem antes do que já foi comitado.
        let nota = if sujo { mtime + 500_000 } else { mtime };
        pontuados.push((
            nota,
            LiveModifiedFileEntry {
                path: status.path.clone(),
                folder: pasta,
                file_name: nome,
                status_code: status.status_code.clone(),
                is_dirty: sujo,
                lines_count: linhas,
                seconds_ago: idade,
            },
        ));
    }
    pontuados.sort_by(|a, b| b.0.cmp(&a.0));
    pontuados.into_iter().map(|(_, e)| e).collect()
}

pub fn grupos_por_pasta(arquivos: &[LiveModifiedFileEntry]) -> Vec<LiveFolderGroup> {
    let mut mapa: BTreeMap<String, Vec<LiveModifiedFileEntry>> = BTreeMap::new();
    for arquivo in arquivos {
        mapa.entry(arquivo.folder.clone()).or_default().push(arquivo.clone());
    }
    let mut grupos: Vec<LiveFolderGroup> = mapa
        .into_iter()
        .map(|(pasta, files)| LiveFolderGroup {
            dirty_count: files.iter().filter(|f| f.is_dirty).count(),
            total_count: files.len(),
            min_seconds_ago: files.iter().map(|f| f.seconds_ago).min().unwrap_or(u64::MAX),
            folder: pasta,
            files,
        })
        .collect();
    grupos.sort_by(|a, b| {
        b.dirty_count
            .cmp(&a.dirty_count)
            .then_with(|| a.min_seconds_ago.cmp(&b.min_seconds_ago))
    });
    grupos
}
