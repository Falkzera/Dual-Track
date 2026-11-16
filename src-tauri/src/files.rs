//! Leitura de arquivos para o visualizador de código (código, diff, commit e diário) e o
//! cofre de documentos em `docs/`. Tudo é leitura, menos `escrever_markdown`.

use crate::diary;
use crate::git;
use crate::models::VaultFileEntry;
use std::fs;
use std::path::{Component, Path, PathBuf};

const LINHAS_MAXIMAS: usize = 450;

/// Junta um caminho relativo à raiz sem deixar sair dela: nem por `..`, nem por caminho
/// absoluto, nem por um link simbólico dentro da worktree que aponta para fora dela.
pub fn caminho_seguro(raiz: &Path, relativo: &str) -> Option<PathBuf> {
    let limpo = relativo.trim().trim_start_matches('/');
    let relativo = Path::new(limpo);
    let so_normais = relativo.components().all(|c| matches!(c, Component::Normal(_) | Component::CurDir));
    if limpo.is_empty() || !so_normais {
        return None;
    }
    let junto = raiz.join(relativo);
    match (fs::canonicalize(&junto), fs::canonicalize(raiz)) {
        (Ok(real), Ok(raiz_real)) if !real.starts_with(&raiz_real) => None,
        _ => Some(junto),
    }
}

fn primeiras_linhas(texto: &str) -> String {
    let mut linhas: Vec<&str> = texto.lines().take(LINHAS_MAXIMAS).collect();
    if texto.lines().nth(LINHAS_MAXIMAS).is_some() {
        linhas.push("// [mostrando as primeiras 450 linhas]");
    }
    linhas.join("\n")
}

fn ler_commit(worktree: &Path, sha: &str) -> Option<String> {
    let sha: String = sha.chars().filter(|c| c.is_ascii_hexdigit()).take(40).collect();
    if sha.len() < 4 {
        return None;
    }
    git::git(worktree, &["show", "--stat", "-p", &sha])
        .filter(|t| !t.trim().is_empty())
        .map(|t| primeiras_linhas(&t))
}

fn ler_diario(worktree: &Path, relativo: &str) -> Option<String> {
    let diario = diary::diario_ativo(worktree)?;
    let alvo = if relativo.starts_with("coverage/") {
        caminho_seguro(worktree, relativo)?
    } else {
        let ultimo = diario.ultimo_terminado()?;
        diario.pasta.join(format!("{}.json", ultimo.nome))
    };
    let texto = fs::read_to_string(&alvo).ok()?;
    let em_andamento = diario.passo_em_andamento().map(|p| p.nome.clone()).unwrap_or_else(|| "nenhum".into());
    Some(format!(
        "// [Diário da onda {} · {}]\n// Passo em andamento: {}\n// Passos terminados: {}\n\n{}",
        diario.onda,
        alvo.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default(),
        em_andamento,
        diario.terminados_em_ordem().join(", "),
        primeiras_linhas(&texto)
    ))
}

/// Lê o arquivo, o diff dele, um commit (`commit:<sha>`) ou o diário, só lendo.
pub fn ler_para_o_visualizador(worktree: &Path, relativo: &str, modo: Option<&str>) -> String {
    let modo = modo.unwrap_or("code");
    if let Some(sha) = relativo.strip_prefix("commit:") {
        return ler_commit(worktree, sha).unwrap_or_else(|| format!("// Commit {} não encontrado.", sha));
    }
    if modo == "diary" || relativo.starts_with("coverage/onda-") {
        if let Some(texto) = ler_diario(worktree, relativo) {
            return texto;
        }
        if modo == "diary" {
            return "// Esta worktree não tem diário de onda (coverage/onda-*).".to_string();
        }
    }
    let Some(completo) = caminho_seguro(worktree, relativo) else {
        return "// Caminho inválido.".to_string();
    };
    let limpo = relativo.trim().trim_start_matches('/');
    if modo == "diff" {
        if let Some(diff) = git::git(worktree, &["diff", "HEAD", "--", limpo]).filter(|d| !d.trim().is_empty()) {
            return format!("// [Diff do que ainda não foi comitado em {}]\n{}", limpo, primeiras_linhas(&diff));
        }
        if let Some(ultimo) = git::git(worktree, &["log", "-n", "1", "-p", "--", limpo]).filter(|d| !d.trim().is_empty()) {
            return format!("// [Sem mudança pendente; o último commit que mexeu em {}]\n{}", limpo, primeiras_linhas(&ultimo));
        }
    }
    match fs::read_to_string(&completo) {
        Ok(conteudo) => primeiras_linhas(&conteudo),
        Err(_) => format!(
            "// {} ainda não existe no disco desta worktree.\n// Quando o agente gravar o arquivo, ele aparece aqui sozinho.",
            limpo
        ),
    }
}

pub fn listar_docs(raiz: &Path) -> Vec<VaultFileEntry> {
    let mut entradas: Vec<VaultFileEntry> = fs::read_dir(raiz.join("docs"))
        .into_iter()
        .flatten()
        .flatten()
        .filter_map(|e| {
            let nome = e.file_name().to_string_lossy().to_string();
            (!nome.starts_with('.')).then(|| VaultFileEntry {
                relative_path: format!("docs/{}", nome),
                is_dir: e.path().is_dir(),
                name: nome,
                git_status: None,
            })
        })
        .collect();
    entradas.sort_by(|a, b| a.name.cmp(&b.name));
    entradas
}

pub fn ler_markdown(raiz: &Path, relativo: &str) -> Result<String, String> {
    let completo = caminho_seguro(raiz, relativo).ok_or("Caminho inválido.")?;
    fs::read_to_string(&completo).map_err(|e| format!("Erro ao ler {}: {}", relativo, e))
}

/// Grava um markdown do cofre. Não grava enquanto um passo do workflow está rodando na
/// worktree, para não disputar o arquivo com o agente.
pub fn escrever_markdown(raiz: &Path, relativo: &str, conteudo: &str) -> Result<(), String> {
    if let Some(passo) = diary::diario_ativo(raiz).and_then(|d| d.passo_em_andamento().map(|p| p.nome.clone())) {
        return Err(format!("O passo {} está rodando nesta worktree; a gravação fica para depois.", passo));
    }
    if !relativo.ends_with(".md") {
        return Err("Só arquivos .md podem ser gravados pelo cofre.".to_string());
    }
    let completo = caminho_seguro(raiz, relativo).ok_or("Caminho inválido.")?;
    if let Some(pai) = completo.parent() {
        fs::create_dir_all(pai).map_err(|e| e.to_string())?;
    }
    fs::write(&completo, conteudo).map_err(|e| format!("Erro ao salvar {}: {}", relativo, e))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn o_caminho_nao_sai_da_worktree() {
        let raiz = Path::new("/w");
        assert_eq!(caminho_seguro(raiz, "docs/a.md"), Some(PathBuf::from("/w/docs/a.md")));
        assert_eq!(caminho_seguro(raiz, "/docs/a.md"), Some(PathBuf::from("/w/docs/a.md")));
        assert_eq!(caminho_seguro(raiz, "../fora.md"), None);
        assert_eq!(caminho_seguro(raiz, "docs/../../fora.md"), None);
        assert_eq!(caminho_seguro(raiz, ""), None);
    }

    #[test]
    fn link_simbolico_que_sai_da_worktree_e_recusado() {
        let base = std::env::temp_dir().join(format!("dual-track-link-{}", std::process::id()));
        let worktree = base.join("worktree");
        let fora = base.join("fora");
        fs::create_dir_all(&worktree).unwrap();
        fs::create_dir_all(&fora).unwrap();
        fs::write(fora.join("segredo.txt"), "x").unwrap();
        fs::write(worktree.join("dentro.txt"), "y").unwrap();
        let _ = std::os::unix::fs::symlink(&fora, worktree.join("atalho"));
        assert!(caminho_seguro(&worktree, "dentro.txt").is_some());
        assert_eq!(caminho_seguro(&worktree, "atalho/segredo.txt"), None);
        fs::remove_dir_all(&base).ok();
    }
}
