//! As sessões do Claude Code abertas nesta máquina, achadas sem configuração nenhuma.
//! O Claude Code registra cada sessão em `<config>/sessions/<pid>.json` (a pasta, o estado e
//! o id da conversa) e grava a conversa em `<config>/projects/<pasta>/<id>.jsonl`. A pasta de
//! config é a padrão do Claude Code (na pasta pessoal) ou a que o processo recebeu em
//! CLAUDE_CONFIG_DIR, e o painel acha as duas olhando os processos `claude` abertos. Abriu o
//! Claude numa pasta, a sessão aparece.
//! São arquivos internos do Claude Code: o que faltar ou mudar de formato vira campo vazio.
//! Os `sessions/*.key` são credenciais da sessão e nunca são lidos.

use crate::avisos;
use crate::git;
use crate::subagentes;
use crate::models::{AcaoDaSessao, ArquivoDaSessao, SessaoAoVivo};
use crate::telemetry::agora;
use crate::transcricao::{self, Conversa};
use crate::workflows;
use serde_json::Value;
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant, UNIX_EPOCH};

const ACOES_NA_TELA: usize = 25;
const ARQUIVOS_NA_TELA: usize = 40;

#[derive(Debug, Clone, PartialEq)]
pub struct Registro {
    pub pid: i32,
    pub session_id: String,
    pub cwd: String,
    pub status: String,
    /// Por que a sessão espera: "permission prompt", "input needed"... Vazio quando não espera.
    pub esperando_por: String,
    pub nome: String,
    pub tipo: String,
    pub status_desde_ms: Option<u64>,
}

/// Lê `sessions/<pid>.json`. Sem pid ou sem pasta, não é sessão.
pub fn ler_registro(texto: &str) -> Option<Registro> {
    let v: Value = serde_json::from_str(texto).ok()?;
    let campo = |k: &str| v.get(k).and_then(Value::as_str).unwrap_or("").to_string();
    Some(Registro {
        pid: i32::try_from(v.get("pid")?.as_i64()?).ok()?,
        cwd: v.get("cwd")?.as_str()?.to_string(),
        session_id: campo("sessionId"),
        status: campo("status"),
        esperando_por: campo("waitingFor"),
        nome: campo("name"),
        tipo: campo("kind"),
        status_desde_ms: v.get("statusUpdatedAt").and_then(Value::as_u64),
    })
}

/// O estado que o Claude Code grava, em palavras da tela. O que ele não disse fica como
/// desconhecido, nunca como parado.
pub fn estado(status: &str) -> &'static str {
    match status {
        "busy" => "TRABALHANDO",
        "waiting" => "ESPERANDO_VOCE",
        "idle" => "PARADA",
        _ => "DESCONHECIDO",
    }
}

fn ordem_do_estado(estado: &str) -> u8 {
    match estado {
        "ESPERANDO_VOCE" => 0,
        "TRABALHANDO" => 1,
        "PARADA" => 2,
        _ => 3,
    }
}

/// O nome da pasta da conversa: todo caractere que não é letra ou número vira hífen.
pub fn pasta_codificada(cwd: &str) -> String {
    cwd.chars().map(|c| if c.is_ascii_alphanumeric() { c } else { '-' }).collect()
}

/// As variáveis de ambiente com que o processo nasceu.
#[cfg(target_os = "macos")]
pub fn ambiente_do_processo(pid: i32) -> Option<Vec<String>> {
    let mut maximo: libc::c_int = 0;
    let mut tamanho = std::mem::size_of::<libc::c_int>();
    let mut mib = [libc::CTL_KERN, libc::KERN_ARGMAX];
    // SAFETY: o sysctl escreve no máximo `tamanho` bytes no inteiro apontado.
    let ok = unsafe {
        libc::sysctl(mib.as_mut_ptr(), 2, (&mut maximo as *mut libc::c_int).cast(), &mut tamanho, std::ptr::null_mut(), 0)
    };
    if ok != 0 || maximo <= 0 {
        return None;
    }
    let mut bytes = vec![0u8; maximo as usize];
    let mut tamanho = bytes.len();
    let mut mib = [libc::CTL_KERN, libc::KERN_PROCARGS2, pid];
    // SAFETY: o buffer tem `tamanho` bytes, e o sysctl devolve em `tamanho` quantos usou.
    let ok = unsafe {
        libc::sysctl(mib.as_mut_ptr(), 3, bytes.as_mut_ptr().cast(), &mut tamanho, std::ptr::null_mut(), 0)
    };
    if ok != 0 {
        return None;
    }
    bytes.truncate(tamanho);
    // O formato: argc (4 bytes), o caminho do executável, zeros, os argumentos e o ambiente.
    let argc = i32::from_ne_bytes(bytes.get(..4)?.try_into().ok()?) as usize;
    let resto = &bytes[4..];
    let resto = &resto[resto.iter().position(|&b| b == 0)?..];
    let resto = &resto[resto.iter().position(|&b| b != 0)?..];
    let mut partes = resto.split(|&b| b == 0).skip(argc);
    let mut ambiente = Vec::new();
    for parte in partes.by_ref() {
        if parte.is_empty() {
            break;
        }
        ambiente.push(String::from_utf8_lossy(parte).into_owned());
    }
    Some(ambiente)
}

#[cfg(not(target_os = "macos"))]
pub fn ambiente_do_processo(pid: i32) -> Option<Vec<String>> {
    let bytes = fs::read(format!("/proc/{}/environ", pid)).ok()?;
    Some(bytes.split(|&b| b == 0).filter(|p| !p.is_empty()).map(|p| String::from_utf8_lossy(p).into_owned()).collect())
}

fn processos_claude() -> Vec<i32> {
    let Ok(saida) = Command::new("ps").args(["-axo", "pid=,comm="]).output() else { return Vec::new() };
    String::from_utf8_lossy(&saida.stdout)
        .lines()
        .filter_map(|linha| {
            let (pid, comando) = linha.trim().split_once(char::is_whitespace)?;
            (comando.trim().rsplit('/').next() == Some("claude")).then(|| pid.parse().ok())?
        })
        .collect()
}

fn processo_vivo(pid: i32) -> bool {
    // SAFETY: o sinal 0 só pergunta se o processo existe; nada é enviado.
    pid > 0
        && (unsafe { libc::kill(pid, 0) } == 0
            || std::io::Error::last_os_error().raw_os_error() == Some(libc::EPERM))
}

/// As pastas de config do Claude Code em uso: a padrão, a deste app e a de cada processo
/// `claude` aberto. Guardadas por 30 s, porque olhar os processos custa alguns milissegundos.
pub fn pastas_de_config() -> Vec<PathBuf> {
    static CACHE: OnceLock<Mutex<Option<(Instant, Vec<PathBuf>)>>> = OnceLock::new();
    let cache = CACHE.get_or_init(|| Mutex::new(None));
    if let Ok(guardada) = cache.lock() {
        if let Some((quando, pastas)) = guardada.as_ref() {
            if quando.elapsed() < Duration::from_secs(30) {
                return pastas.clone();
            }
        }
    }
    let mut pastas: Vec<PathBuf> = Vec::new();
    if let Some(casa) = std::env::var_os("HOME") {
        pastas.push(PathBuf::from(casa).join(".claude"));
    }
    if let Some(p) = std::env::var_os("CLAUDE_CONFIG_DIR") {
        pastas.push(PathBuf::from(p));
    }
    for pid in processos_claude() {
        let ambiente = ambiente_do_processo(pid).unwrap_or_default();
        if let Some(p) = ambiente.iter().find_map(|e| e.strip_prefix("CLAUDE_CONFIG_DIR=")) {
            pastas.push(PathBuf::from(p));
        }
    }
    let mut vistas = HashSet::new();
    pastas.retain(|p| p.is_dir() && vistas.insert(p.clone()));
    if let Ok(mut guardada) = cache.lock() {
        *guardada = Some((Instant::now(), pastas.clone()));
    }
    pastas
}

/// As sessões registradas cujo processo ainda está vivo, cada uma com a pasta de config dela.
pub fn registros(pastas: &[PathBuf]) -> Vec<(PathBuf, Registro)> {
    let mut vistos = HashSet::new();
    let mut saida = Vec::new();
    for config in pastas {
        let Ok(entradas) = fs::read_dir(config.join("sessions")) else { continue };
        for entrada in entradas.flatten() {
            let caminho = entrada.path();
            if caminho.extension().and_then(|x| x.to_str()) != Some("json") {
                continue;
            }
            let Some(r) = fs::read_to_string(&caminho).ok().and_then(|t| ler_registro(&t)) else { continue };
            if processo_vivo(r.pid) && vistos.insert(r.pid) {
                saida.push((config.clone(), r));
            }
        }
    }
    saida
}

pub fn caminho_da_conversa(config: &Path, r: &Registro) -> Option<PathBuf> {
    if r.session_id.is_empty() {
        return None;
    }
    let arquivo = format!("{}.jsonl", r.session_id);
    let direto = config.join("projects").join(pasta_codificada(&r.cwd)).join(&arquivo);
    if direto.exists() {
        return Some(direto);
    }
    // A sessão que entrou numa worktree pode ter a conversa na pasta em que começou.
    fs::read_dir(config.join("projects")).ok()?.flatten().map(|e| e.path().join(&arquivo)).find(|p| p.exists())
}

/// A raiz da worktree da pasta, a pasta do repositório (a worktree principal) e o branch.
/// Pasta fora do git vale como raiz dela mesma.
pub fn info_da_pasta(pasta: &Path) -> (PathBuf, PathBuf, String) {
    static CACHE: OnceLock<Mutex<HashMap<PathBuf, (Instant, (PathBuf, PathBuf, String))>>> = OnceLock::new();
    let cache = CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    if let Ok(guardado) = cache.lock() {
        if let Some((quando, info)) = guardado.get(pasta) {
            if quando.elapsed() < Duration::from_secs(15) {
                return info.clone();
            }
        }
    }
    let linha = |args: &[&str]| git::git(pasta, args).map(|s| s.trim().to_string()).filter(|s| !s.is_empty());
    let raiz = linha(&["rev-parse", "--show-toplevel"]).map(PathBuf::from).unwrap_or_else(|| pasta.to_path_buf());
    let repositorio = linha(&["rev-parse", "--path-format=absolute", "--git-common-dir"])
        .map(PathBuf::from)
        .filter(|comum| comum.file_name().is_some_and(|n| n == ".git"))
        .and_then(|comum| comum.parent().map(Path::to_path_buf))
        .unwrap_or_else(|| raiz.clone());
    let branch = linha(&["rev-parse", "--abbrev-ref", "HEAD"]).unwrap_or_default();
    let info = (raiz, repositorio, branch);
    if let Ok(mut guardado) = cache.lock() {
        guardado.insert(pasta.to_path_buf(), (Instant::now(), info.clone()));
    }
    info
}

fn nome(caminho: &Path) -> String {
    caminho.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default()
}

fn ha_quanto(agora: u64, quando: Option<u64>) -> Option<u64> {
    quando.map(|q| agora.saturating_sub(q))
}

pub fn acao_na_tela(acao: &transcricao::Acao, raiz: &Path, agora: u64) -> AcaoDaSessao {
    AcaoDaSessao {
        tool: acao.ferramenta.clone(),
        target: Path::new(&acao.alvo)
            .strip_prefix(raiz)
            .map(|p| p.to_string_lossy().to_string())
            .unwrap_or_else(|_| acao.alvo.clone()),
        secs_ago: ha_quanto(agora, acao.quando),
        running: !acao.terminada,
    }
}

pub fn arquivo_na_tela(caminho: &str, raiz: &Path, agora: u64, quando: Option<u64>) -> ArquivoDaSessao {
    let relativo = Path::new(caminho).strip_prefix(raiz).ok().map(|p| p.to_string_lossy().to_string());
    ArquivoDaSessao {
        inside_worktree: relativo.is_some(),
        path: relativo.unwrap_or_else(|| caminho.to_string()),
        secs_ago: ha_quanto(agora, quando),
    }
}

/// Monta a sessão para a tela a partir do registro, da conversa (e dos workflows dela) e do
/// git da pasta.
pub fn montar(r: &Registro, caminho: Option<&Path>, conversa: &Conversa, atividade: Option<u64>, agora: u64) -> SessaoAoVivo {
    let (raiz, repositorio, branch) = info_da_pasta(Path::new(&r.cwd));
    let workflows = caminho.map(|c| workflows::workflows_da_sessao(c, &raiz, agora)).unwrap_or_default();
    let subagents = caminho.map(|c| subagentes::da_sessao(c, &raiz, agora)).unwrap_or_default();
    SessaoAoVivo {
        pid: r.pid,
        session_id: r.session_id.clone(),
        name: r.nome.clone(),
        kind: r.tipo.clone(),
        folder: r.cwd.clone(),
        worktree_root: raiz.to_string_lossy().to_string(),
        worktree_name: nome(&raiz),
        repo_path: repositorio.to_string_lossy().to_string(),
        repo_name: nome(&repositorio),
        branch,
        state: estado(&r.status).to_string(),
        waiting_for: if r.status == "waiting" { avisos::motivo(&r.esperando_por) } else { String::new() },
        state_secs_ago: ha_quanto(agora, r.status_desde_ms.map(|ms| ms / 1000)),
        activity_secs_ago: ha_quanto(agora, conversa.ultimo_momento.or(atividade)),
        title: conversa.titulo.clone(),
        last_prompt: conversa.ultimo_pedido.clone(),
        last_text: conversa.ultima_fala.clone(),
        recent_actions: conversa.acoes.iter().rev().take(ACOES_NA_TELA).map(|a| acao_na_tela(a, &raiz, agora)).collect(),
        edited_files: conversa
            .arquivos
            .iter()
            .take(ARQUIVOS_NA_TELA)
            .map(|(p, quando)| arquivo_na_tela(p, &raiz, agora, *quando))
            .collect(),
        pr_urls: conversa.prs.clone(),
        workflows,
        subagents,
    }
}

/// As sessões abertas, primeiro as que esperam você, depois as que trabalham, cada grupo da
/// atividade mais recente para a mais antiga.
pub fn sessoes_abertas() -> Vec<SessaoAoVivo> {
    static CONVERSAS: OnceLock<Mutex<HashMap<String, (PathBuf, Conversa)>>> = OnceLock::new();
    let conversas = CONVERSAS.get_or_init(|| Mutex::new(HashMap::new()));
    let Ok(mut conversas) = conversas.lock() else { return Vec::new() };
    let agora = agora();
    let mut abertas = HashSet::new();
    let mut saida: Vec<SessaoAoVivo> = registros(&pastas_de_config())
        .into_iter()
        .map(|(config, r)| {
            abertas.insert(r.session_id.clone());
            let caminho = caminho_da_conversa(&config, &r);
            let atividade = caminho
                .as_ref()
                .and_then(|c| fs::metadata(c).ok()?.modified().ok()?.duration_since(UNIX_EPOCH).ok())
                .map(|d| d.as_secs());
            let conversa = match &caminho {
                Some(caminho) => {
                    let guardada = conversas.entry(r.session_id.clone()).or_insert_with(|| (caminho.clone(), Conversa::default()));
                    if &guardada.0 != caminho {
                        *guardada = (caminho.clone(), Conversa::default());
                    }
                    let _ = transcricao::ler_o_novo(caminho, &mut guardada.1);
                    guardada.1.clone()
                }
                None => Conversa::default(),
            };
            montar(&r, caminho.as_deref(), &conversa, atividade, agora)
        })
        .collect();
    conversas.retain(|id, _| abertas.contains(id));
    saida.sort_by_key(|s| (ordem_do_estado(&s.state), s.activity_secs_ago.unwrap_or(u64::MAX)));
    saida
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_pasta_da_conversa_troca_o_que_nao_e_letra_por_hifen() {
        assert_eq!(
            pasta_codificada("/Users/x/Projects/falcao-questoes-v2/.claude/worktrees/revisao-de-codigo"),
            "-Users-x-Projects-falcao-questoes-v2--claude-worktrees-revisao-de-codigo"
        );
    }

    #[test]
    fn le_o_registro_da_sessao_e_traduz_o_estado() {
        let r = ler_registro(
            r#"{"pid":62641,"sessionId":"2fe4","cwd":"/r/.claude/worktrees/revisao","status":"waiting","waitingFor":"permission prompt","kind":"interactive","name":"r-e1","statusUpdatedAt":1794574104584}"#,
        )
        .unwrap();
        assert_eq!((r.pid, r.cwd.as_str(), r.status.as_str()), (62641, "/r/.claude/worktrees/revisao", "waiting"));
        assert_eq!(r.esperando_por, "permission prompt");
        assert_eq!(r.status_desde_ms, Some(1_794_574_104_584));
        assert!(ler_registro(r#"{"sessionId":"sem-pid","cwd":"/r"}"#).is_none());
        assert!(ler_registro("não é json").is_none());
        assert_eq!(estado("busy"), "TRABALHANDO");
        assert_eq!(estado("waiting"), "ESPERANDO_VOCE");
        assert_eq!(estado("idle"), "PARADA");
        assert_eq!(estado("algo-novo"), "DESCONHECIDO");
    }

    #[test]
    fn so_le_o_registro_json_nunca_a_chave_e_ignora_processo_morto() {
        let config = std::env::temp_dir().join(format!("dual-track-config-{}", std::process::id()));
        let sessoes = config.join("sessions");
        fs::create_dir_all(&sessoes).unwrap();
        let eu = std::process::id();
        fs::write(sessoes.join(format!("{}.json", eu)), format!(r#"{{"pid":{},"cwd":"/w","status":"idle"}}"#, eu)).unwrap();
        fs::write(sessoes.join(format!("{}.abc.key", eu)), r#"{"pid":1,"cwd":"/segredo"}"#).unwrap();
        fs::write(sessoes.join("99999999.json"), r#"{"pid":99999999,"cwd":"/morta","status":"busy"}"#).unwrap();
        let achados = registros(std::slice::from_ref(&config));
        assert_eq!(achados.len(), 1);
        assert_eq!(achados[0].1.cwd, "/w");
        fs::remove_dir_all(&config).ok();
    }

    #[test]
    fn le_o_ambiente_do_proprio_processo() {
        let ambiente = ambiente_do_processo(std::process::id() as i32).unwrap_or_default();
        assert!(ambiente.iter().any(|e| e.starts_with("PATH=")), "o PATH está no ambiente com que o teste nasceu");
    }

    #[test]
    fn arquivo_fora_da_worktree_fica_com_o_caminho_inteiro() {
        let dentro = arquivo_na_tela("/w/apps/x.ts", Path::new("/w"), 100, Some(90));
        assert_eq!((dentro.path.as_str(), dentro.inside_worktree, dentro.secs_ago), ("apps/x.ts", true, Some(10)));
        let fora = arquivo_na_tela("/outro/y.ts", Path::new("/w"), 100, None);
        assert_eq!((fora.path.as_str(), fora.inside_worktree, fora.secs_ago), ("/outro/y.ts", false, None));
    }
}
