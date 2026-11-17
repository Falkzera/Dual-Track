//! O projeto aberto: a pasta que a pessoa escolheu em "Abrir pasta", como no VS Code. Tudo o
//! que o painel lê sai dele (as worktrees, as branches, os documentos e as sessões do Claude
//! que rodam nele). Uma pasta dentro de um repositório abre o repositório inteiro, pela
//! worktree principal. Os abertos por último ficam guardados na pasta de configuração do app.

use crate::git;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};

const GUARDADOS: usize = 8;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Projeto {
    pub nome: String,
    pub raiz: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct Projetos {
    pub atual: Option<Projeto>,
    pub recentes: Vec<Projeto>,
}

#[derive(Default)]
struct Estado {
    arquivo: Option<PathBuf>,
    projetos: Projetos,
}

fn estado() -> &'static Mutex<Estado> {
    static ESTADO: OnceLock<Mutex<Estado>> = OnceLock::new();
    ESTADO.get_or_init(|| Mutex::new(Estado::default()))
}

/// Lê os projetos guardados em `arquivo`, ao subir o app. O que sumiu do disco sai da lista.
pub fn carregar(arquivo: PathBuf) {
    let mut projetos: Projetos = fs::read_to_string(&arquivo)
        .ok()
        .and_then(|t| serde_json::from_str(&t).ok())
        .unwrap_or_default();
    projetos.recentes.retain(|p| Path::new(&p.raiz).is_dir());
    projetos.atual = projetos.atual.filter(|p| Path::new(&p.raiz).is_dir());
    if let Ok(mut e) = estado().lock() {
        *e = Estado { arquivo: Some(arquivo), projetos };
    }
}

pub fn projetos() -> Projetos {
    estado().lock().map(|e| e.projetos.clone()).unwrap_or_default()
}

pub fn raiz_atual() -> Option<PathBuf> {
    projetos().atual.map(|p| PathBuf::from(p.raiz))
}

/// A raiz do projeto de uma pasta: a worktree principal do repositório, de qualquer worktree
/// ou subpasta. Fora do git, a própria pasta.
pub fn raiz_do_projeto(pasta: &Path) -> PathBuf {
    git::git(pasta, &["rev-parse", "--path-format=absolute", "--git-common-dir"])
        .map(|s| PathBuf::from(s.trim()))
        .filter(|comum| comum.file_name().is_some_and(|n| n == ".git"))
        .and_then(|comum| comum.parent().map(Path::to_path_buf))
        .unwrap_or_else(|| pasta.to_path_buf())
}

/// Abre a pasta como projeto: ela vira a atual e a primeira dos recentes.
pub fn abrir(pasta: &Path) -> Result<Projeto, String> {
    if !pasta.is_dir() {
        return Err(format!("A pasta {} não existe mais.", pasta.display()));
    }
    let raiz = raiz_do_projeto(pasta);
    let projeto = Projeto {
        nome: raiz.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default(),
        raiz: raiz.to_string_lossy().to_string(),
    };
    let mut e = estado().lock().map_err(|_| "O estado dos projetos ficou inválido.".to_string())?;
    e.projetos.recentes.retain(|p| p.raiz != projeto.raiz);
    e.projetos.recentes.insert(0, projeto.clone());
    e.projetos.recentes.truncate(GUARDADOS);
    e.projetos.atual = Some(projeto.clone());
    if let Some(arquivo) = &e.arquivo {
        if let Some(pai) = arquivo.parent() {
            let _ = fs::create_dir_all(pai);
        }
        let _ = fs::write(arquivo, serde_json::to_string_pretty(&e.projetos).unwrap_or_default());
    }
    Ok(projeto)
}

/// Reabre um dos recentes. Só vale o que já foi aberto pela janela de escolher pasta, para a
/// tela não conseguir apontar o painel para uma pasta qualquer.
pub fn reabrir(raiz: &str) -> Result<Projeto, String> {
    if !projetos().recentes.iter().any(|p| p.raiz == raiz) {
        return Err("Esta pasta não está entre as abertas. Use Abrir pasta.".to_string());
    }
    abrir(Path::new(raiz))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::process::Command;

    #[test]
    fn abre_o_repositorio_inteiro_e_so_reabre_o_que_foi_aberto() {
        let base = std::env::temp_dir().join(format!("dual-track-projeto-{}", std::process::id()));
        let repo = base.join("app");
        fs::create_dir_all(repo.join("src")).unwrap();
        let git = |dir: &Path, args: &[&str]| assert!(Command::new("git").arg("-C").arg(dir).args(args).output().unwrap().status.success());
        git(&repo, &["init", "-q"]);
        git(&repo, &["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "x"]);
        git(&repo, &["worktree", "add", "-q", "../outra"]);
        let repo = repo.canonicalize().unwrap();
        carregar(base.join("config/projetos.json"));

        let pela_worktree = abrir(&base.join("outra")).unwrap();
        assert_eq!(pela_worktree.raiz, repo.to_string_lossy(), "a worktree abre o repositório pela principal");
        assert_eq!(abrir(&repo.join("src")).unwrap().nome, "app", "uma subpasta também");
        assert_eq!(projetos().recentes.len(), 1, "o mesmo projeto não se repete nos recentes");
        assert!(base.join("config/projetos.json").exists(), "os recentes ficam guardados");

        assert!(reabrir("/Users/outra/pasta").is_err(), "pasta que não foi aberta não entra");
        assert!(reabrir(&pela_worktree.raiz).is_ok());
        fs::remove_dir_all(&base).ok();
    }
}
