//! O diário do workflow de uma onda: a pasta `coverage/onda-<N>/` da worktree, onde cada
//! passo grava `<passo>.inicio` (o commit em que começou) e `<passo>.json` (o que devolveu).
//! Os passos de história seguem `<história>-<n>-<papel>` (por exemplo `30.2-1-teste`), e a
//! onda fecha com `final` e `fechamento` (este com o PR).

use serde_json::Value;
use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

pub const FASES: [(&str, &str); 4] = [
    ("1", "teste"),
    ("2", "construcao"),
    ("3", "revisao"),
    ("4", "conserto"),
];

#[derive(Debug, Clone)]
pub struct Passo {
    pub nome: String,
    pub inicio_sha: Option<String>,
    pub inicio_mtime: u64,
    pub resultado: Option<Value>,
    pub resultado_mtime: u64,
}

#[derive(Debug, Clone)]
pub struct Diario {
    pub pasta: PathBuf,
    pub onda: String,
    pub passos: BTreeMap<String, Passo>,
}

fn mtime(caminho: &Path) -> u64 {
    fs::metadata(caminho)
        .ok()
        .and_then(|m| m.modified().ok())
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

/// O número da onda num nome de pasta `onda-30`.
fn onda_da_pasta(nome: &str) -> Option<String> {
    let numero = nome.strip_prefix("onda-")?;
    if !numero.is_empty() && numero.chars().all(|c| c.is_ascii_alphanumeric() || c == '.') {
        Some(numero.to_string())
    } else {
        None
    }
}

/// Lê uma pasta de diário.
pub fn ler_diario(pasta: &Path) -> Option<Diario> {
    let nome = pasta.file_name()?.to_string_lossy().to_string();
    let onda = onda_da_pasta(&nome)?;
    let mut passos: BTreeMap<String, Passo> = BTreeMap::new();
    for entrada in fs::read_dir(pasta).ok()?.flatten() {
        let arquivo = entrada.file_name().to_string_lossy().to_string();
        let caminho = entrada.path();
        let (passo, eh_inicio) = if let Some(p) = arquivo.strip_suffix(".inicio") {
            (p.to_string(), true)
        } else if let Some(p) = arquivo.strip_suffix(".json") {
            (p.to_string(), false)
        } else {
            continue;
        };
        let item = passos.entry(passo.clone()).or_insert_with(|| Passo {
            nome: passo,
            inicio_sha: None,
            inicio_mtime: 0,
            resultado: None,
            resultado_mtime: 0,
        });
        if eh_inicio {
            item.inicio_sha = fs::read_to_string(&caminho)
                .ok()
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty());
            item.inicio_mtime = mtime(&caminho);
        } else if let Ok(texto) = fs::read_to_string(&caminho) {
            // Um .json que ainda não é JSON válido é um passo que não terminou.
            if let Ok(valor) = serde_json::from_str::<Value>(&texto) {
                item.resultado = Some(valor);
                item.resultado_mtime = mtime(&caminho);
            }
        }
    }
    Some(Diario {
        pasta: pasta.to_path_buf(),
        onda,
        passos,
    })
}

/// Procura `coverage/onda-*` na worktree e devolve o diário mexido por último.
pub fn diario_ativo(worktree: &Path) -> Option<Diario> {
    let mut candidatas: Vec<(u64, PathBuf)> = fs::read_dir(worktree.join("coverage"))
        .ok()?
        .flatten()
        .map(|e| e.path())
        .filter(|p| p.is_dir())
        .filter(|p| {
            p.file_name()
                .map(|n| onda_da_pasta(&n.to_string_lossy()).is_some())
                .unwrap_or(false)
        })
        .map(|p| {
            let mais_recente = fs::read_dir(&p)
                .ok()
                .map(|it| it.flatten().map(|e| mtime(&e.path())).max().unwrap_or(0))
                .unwrap_or(0)
                .max(mtime(&p));
            (mais_recente, p)
        })
        .collect();
    candidatas.sort_by(|a, b| b.0.cmp(&a.0));
    ler_diario(&candidatas.first()?.1)
}

/// Divide `30.2-1-teste` em ("30.2", "1", "teste"). Passos de onda (`final`, `fechamento`) dão None.
pub fn partes_do_passo(nome: &str) -> Option<(String, String, String)> {
    let (historia, resto) = nome.split_once('-')?;
    let (fase, papel) = resto.split_once('-')?;
    let historia_ok = historia.contains('.')
        && historia.chars().all(|c| c.is_ascii_digit() || c == '.');
    let fase_ok = !fase.is_empty() && fase.chars().all(|c| c.is_ascii_digit());
    if historia_ok && fase_ok && !papel.is_empty() {
        Some((historia.to_string(), fase.to_string(), papel.to_string()))
    } else {
        None
    }
}

fn ordena_historias(ids: &mut Vec<String>) {
    ids.sort_by(|a, b| {
        let chave = |s: &str| -> Vec<u64> { s.split('.').map(|p| p.parse().unwrap_or(0)).collect() };
        chave(a).cmp(&chave(b))
    });
    ids.dedup();
}

impl Diario {
    pub fn historias(&self) -> Vec<String> {
        let mut ids: Vec<String> = self
            .passos
            .keys()
            .filter_map(|n| partes_do_passo(n).map(|(h, _, _)| h))
            .collect();
        ordena_historias(&mut ids);
        ids
    }

    pub fn passo(&self, nome: &str) -> Option<&Passo> {
        self.passos.get(nome)
    }

    pub fn terminou(&self, nome: &str) -> bool {
        self.passos.get(nome).map(|p| p.resultado.is_some()).unwrap_or(false)
    }

    /// O passo que começou (tem `.inicio`) e ainda não terminou; se houver mais de um, o
    /// que começou por último. Antes a escolha era pela ordem alfabética do nome, e por isso
    /// "final" parecia vir depois de "fechamento".
    pub fn passo_em_andamento(&self) -> Option<&Passo> {
        self.passos
            .values()
            .filter(|p| p.inicio_sha.is_some() && p.resultado.is_none())
            .max_by_key(|p| p.inicio_mtime)
    }

    pub fn ultimo_terminado(&self) -> Option<&Passo> {
        self.passos
            .values()
            .filter(|p| p.resultado.is_some())
            .max_by_key(|p| p.resultado_mtime)
    }

    /// Os passos terminados, na ordem em que terminaram.
    pub fn terminados_em_ordem(&self) -> Vec<String> {
        let mut lista: Vec<&Passo> = self.passos.values().filter(|p| p.resultado.is_some()).collect();
        lista.sort_by_key(|p| p.resultado_mtime);
        lista.into_iter().map(|p| p.nome.clone()).collect()
    }

    /// Quantas fases de história terminaram, sem contar duas vezes a fase que rodou de novo
    /// (`30.1-4-conserto` e `30.1-4-conserto-2` são a mesma fase).
    pub fn passos_de_historia_terminados(&self) -> usize {
        let mut fases = std::collections::HashSet::new();
        for p in self.passos.values().filter(|p| p.resultado.is_some()) {
            if let Some((h, f, _)) = partes_do_passo(&p.nome) {
                fases.insert((h, f));
            }
        }
        fases.len()
    }

    /// O passo da fase da história; se a fase rodou mais de uma vez, o mais recente.
    pub fn nome_do_passo(&self, historia: &str, fase: &str) -> Option<String> {
        self.passos
            .values()
            .filter(|p| {
                partes_do_passo(&p.nome)
                    .map(|(h, f, _)| h == historia && f == fase)
                    .unwrap_or(false)
            })
            .max_by_key(|p| (p.resultado_mtime.max(p.inicio_mtime), p.nome.clone()))
            .map(|p| p.nome.clone())
    }

    pub fn fase_existe(&self, historia: &str, fase: &str) -> bool {
        self.nome_do_passo(historia, fase).is_some()
    }

    fn onda_fechando(&self) -> bool {
        ["final", "fechamento"].iter().any(|n| self.passos.contains_key(*n))
    }

    /// A história terminou: construção e revisão feitas, e o conserto feito ou pulado. O
    /// workflow pula o conserto quando a revisão não acha nada; isso se sabe porque a onda
    /// seguiu (outra história começou depois, ou a verificação final começou).
    pub fn historia_completa(&self, historia: &str) -> bool {
        if !(self.fase_terminada(historia, "2") && self.fase_terminada(historia, "3")) {
            return false;
        }
        if self.fase_existe(historia, "4") {
            return self.fase_terminada(historia, "4");
        }
        let fim_da_revisao = self
            .nome_do_passo(historia, "3")
            .and_then(|n| self.passos.get(&n))
            .map(|p| p.resultado_mtime)
            .unwrap_or(0);
        let outra_depois = self.passos.values().any(|p| {
            partes_do_passo(&p.nome).map(|(h, _, _)| h != historia).unwrap_or(false)
                && p.inicio_mtime >= fim_da_revisao
                && p.inicio_sha.is_some()
        });
        self.onda_fechando() || outra_depois
    }

    /// Quantas fases a história tem: 4, ou 3 quando o conserto foi pulado.
    pub fn fases_previstas(&self, historia: &str) -> usize {
        if self.historia_completa(historia) && !self.fase_existe(historia, "4") {
            3
        } else {
            FASES.len()
        }
    }

    pub fn fase_terminada(&self, historia: &str, fase: &str) -> bool {
        self.nome_do_passo(historia, fase)
            .map(|n| self.terminou(&n))
            .unwrap_or(false)
    }

    /// O commit em que a história começou (o `.inicio` do primeiro passo dela).
    pub fn inicio_da_historia(&self, historia: &str) -> Option<String> {
        FASES
            .iter()
            .filter_map(|(fase, _)| self.nome_do_passo(historia, fase))
            .filter_map(|n| self.passos.get(&n))
            .filter(|p| p.inicio_sha.is_some())
            .min_by_key(|p| p.inicio_mtime)
            .and_then(|p| p.inicio_sha.clone())
    }

    /// O último commit que algum passo terminado da história gravou em `shaDepois`.
    pub fn fim_da_historia(&self, historia: &str) -> Option<String> {
        FASES
            .iter()
            .filter_map(|(fase, _)| self.nome_do_passo(historia, fase))
            .filter_map(|n| self.passos.get(&n))
            .filter_map(|p| {
                let sha = p.resultado.as_ref()?.get("shaDepois")?.as_str()?.to_string();
                Some((p.resultado_mtime, sha))
            })
            .max_by_key(|(t, _)| *t)
            .map(|(_, sha)| sha)
    }

    /// A suíte ficou verde no último passo de construção ou de conserto da história.
    pub fn historia_verde(&self, historia: &str) -> bool {
        ["2", "4"]
            .iter()
            .filter_map(|fase| self.nome_do_passo(historia, fase))
            .filter_map(|n| self.passos.get(&n))
            .filter(|p| p.resultado.is_some())
            .max_by_key(|p| p.resultado_mtime)
            .and_then(|p| p.resultado.as_ref()?.get("verde")?.as_bool())
            .unwrap_or(false)
    }

    /// Os cenários que o passo de teste da história registrou, com o estado de cada um.
    pub fn cenarios_da_historia(&self, historia: &str) -> Vec<CenarioDoDiario> {
        let Some(nome) = self.nome_do_passo(historia, "1") else {
            return Vec::new();
        };
        let Some(lista) = self
            .passos
            .get(&nome)
            .and_then(|p| p.resultado.as_ref())
            .and_then(|r| r.get("cenarios"))
            .and_then(|c| c.as_array())
        else {
            return Vec::new();
        };
        lista
            .iter()
            .map(|c| CenarioDoDiario {
                cenario: texto(c, "cenario"),
                estado: texto(c, "estado"),
                motivo: texto(c, "motivo"),
                testes: c
                    .get("testes")
                    .and_then(|t| t.as_array())
                    .map(|t| t.iter().filter_map(|x| x.as_str().map(String::from)).collect())
                    .unwrap_or_default(),
            })
            .collect()
    }

    /// O PR que o fechamento da onda abriu, se já abriu: o endereço, o último commit e o número.
    pub fn pr_do_fechamento(&self) -> Option<(String, Option<String>, Option<String>)> {
        let resultado = self.passos.get("fechamento")?.resultado.as_ref()?;
        let url = resultado.get("prUrl")?.as_str()?.to_string();
        let sha = resultado.get("shaDepois").and_then(|s| s.as_str()).map(String::from);
        let numero = resultado
            .get("prNumero")
            .and_then(|n| n.as_u64().map(|n| n.to_string()).or_else(|| n.as_str().map(String::from)))
            .or_else(|| url.rsplit('/').next().filter(|n| n.chars().all(|c| c.is_ascii_digit())).map(String::from));
        Some((url, sha, numero))
    }
}

#[derive(Debug, Clone, PartialEq)]
pub struct CenarioDoDiario {
    pub cenario: String,
    pub estado: String,
    pub motivo: String,
    pub testes: Vec<String>,
}

fn texto(valor: &Value, campo: &str) -> String {
    valor.get(campo).and_then(|v| v.as_str()).unwrap_or("").to_string()
}

#[cfg(test)]
#[path = "diary_tests.rs"]
pub mod tests;
