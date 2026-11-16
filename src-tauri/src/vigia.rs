//! A linha que vigia as sessões enquanto o app está aberto, com a janela à vista ou não. Fica no
//! Rust porque a tela escondida para de rodar JavaScript, e o aviso tem de chegar justamente
//! quando você está noutra coisa. A cada 2 s lê o registro das sessões (arquivos pequenos),
//! decide os avisos (`avisos`) e manda a notificação do sistema, o número no ícone do Dock e o
//! do título da janela.

use crate::avisos::{Aviso, Avisos, Vista};
use crate::sessoes::{self, Registro};
use crate::telemetry::agora;
use crate::workflows;
use serde_json::Value;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager};
use tauri_plugin_notification::NotificationExt;

const INTERVALO: Duration = Duration::from_secs(2);
/// O agente que não mexe na conversa há mais que isso parou, mesmo sem dizer que terminou.
const AGENTE_VIVO_S: u64 = 30 * 60;
const TITULO: &str = "Dual-Track Studio";
/// Esperando há mais que isso, a sessão ficou quieta e sai do Dock e do título (a mesma conta
/// da lista da tela, que a recolhe).
const QUIETA_MS: i64 = 60 * 60 * 1000;

/// A sessão que espera você agora: a quieta há mais de 1 h foi esquecida aberta.
fn espera_agora(v: &Vista, agora_ms: i64) -> bool {
    v.status == "waiting" && v.desde_ms.is_none_or(|desde| agora_ms - desde <= QUIETA_MS)
}

fn chave(r: &Registro) -> String {
    if r.session_id.is_empty() {
        r.pid.to_string()
    } else {
        r.session_id.clone()
    }
}

fn vista(r: &Registro) -> Vista {
    Vista {
        chave: chave(r),
        status: r.status.clone(),
        esperando_por: r.esperando_por.clone(),
        desde_ms: r.status_desde_ms.and_then(|ms| i64::try_from(ms).ok()),
    }
}

fn mexido_ha(caminho: &Path, agora: u64) -> Option<u64> {
    let quando = fs::metadata(caminho)
        .ok()?
        .modified()
        .ok()?
        .duration_since(UNIX_EPOCH)
        .ok()?;
    Some(agora.saturating_sub(quando.as_secs()))
}

/// Um subagente lançado em segundo plano que ainda não gravou `finished` e mexeu na conversa
/// há pouco. O `.meta.json` só é aberto quando a conversa dele é recente: a pasta de uma
/// sessão longa tem centenas deles.
pub fn subagente_em_segundo_plano(pasta: &Path, agora: u64) -> bool {
    let Ok(entradas) = fs::read_dir(pasta) else {
        return false;
    };
    entradas.flatten().any(|entrada| {
        let caminho = entrada.path();
        let Some(base) = caminho
            .file_name()
            .and_then(|n| n.to_str())
            .and_then(|n| n.strip_suffix(".meta.json"))
        else {
            return false;
        };
        if !mexido_ha(&pasta.join(format!("{base}.jsonl")), agora)
            .is_some_and(|s| s <= AGENTE_VIVO_S)
        {
            return false;
        }
        let Some(meta) = fs::read_to_string(&caminho)
            .ok()
            .and_then(|t| serde_json::from_str::<Value>(&t).ok())
        else {
            return false;
        };
        meta.get("requestShape").and_then(Value::as_str) == Some("background")
            && meta.get("finished").and_then(Value::as_bool) != Some(true)
    })
}

/// A sessão parada ainda tem agente trabalhando: um subagente em segundo plano ou um agente de
/// workflow sem resultado. Os dois vão acordá-la quando terminarem.
fn agente_rodando(config: &Path, r: &Registro) -> bool {
    let Some(conversa) = sessoes::caminho_da_conversa(config, r) else {
        return false;
    };
    let agora = agora();
    let subagentes: PathBuf = conversa.with_extension("").join("subagents");
    subagente_em_segundo_plano(&subagentes, agora)
        || workflows::workflows_da_sessao(
            &conversa,
            &sessoes::info_da_pasta(Path::new(&r.cwd)).0,
            agora,
        )
        .iter()
        .any(|w| !w.agents_running.is_empty())
}

fn notificar(app: &AppHandle, r: &Registro, aviso: &Aviso) {
    let (raiz, _, _) = sessoes::info_da_pasta(Path::new(&r.cwd));
    let onde = raiz
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| r.cwd.clone());
    let _ = app
        .notification()
        .builder()
        .title(onde)
        .body(&aviso.motivo)
        .sound("Glass")
        .show();
}

fn mostrar_esperando(app: &AppHandle, quantas: usize) {
    let Some(janela) = app.get_webview_window("main") else {
        return;
    };
    let _ = janela.set_badge_count((quantas > 0).then_some(quantas as i64));
    let titulo = if quantas == 0 {
        TITULO.to_string()
    } else {
        format!("{TITULO} · {quantas} esperando você")
    };
    let _ = janela.set_title(&titulo);
}

/// Uma leitura: os avisos novos viram notificação, e o número das que esperam vai para o Dock
/// e o título só quando muda. Conta as que esperam e não estão quietas, como o sino da tela.
fn ler(app: &AppHandle, avisos: &mut Avisos, mostradas: &mut Option<usize>) {
    let registros = sessoes::registros(&sessoes::pastas_de_config());
    let vistas: Vec<Vista> = registros.iter().map(|(_, r)| vista(r)).collect();
    let do_aviso = |c: &str| registros.iter().find(|(_, r)| chave(r) == c);
    let agora_ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |d| d.as_millis() as i64);
    let novos = avisos.novos(&vistas, agora_ms, |v| {
        do_aviso(&v.chave).is_some_and(|(c, r)| agente_rodando(c, r))
    });
    for aviso in &novos {
        if let Some((_, r)) = do_aviso(&aviso.chave) {
            notificar(app, r, aviso);
        }
    }
    let esperando = vistas.iter().filter(|v| espera_agora(v, agora_ms)).count();
    if *mostradas != Some(esperando) {
        mostrar_esperando(app, esperando);
        *mostradas = Some(esperando);
    }
}

pub fn vigiar(app: AppHandle) {
    std::thread::spawn(move || {
        let mut avisos = Avisos::default();
        let mut mostradas = None;
        loop {
            // Um pânico numa leitura não pode matar a linha e congelar o número do Dock.
            let leu = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                ler(&app, &mut avisos, &mut mostradas)
            }));
            if leu.is_err() {
                avisos = Avisos::default();
                mostradas = None;
            }
            std::thread::sleep(INTERVALO);
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn o_dock_so_conta_a_espera_da_ultima_hora() {
        let esperando = |desde_ms| Vista { status: "waiting".into(), desde_ms, ..Vista::default() };
        let agora = 10 * QUIETA_MS;
        assert!(espera_agora(&esperando(Some(agora - 60_000)), agora));
        assert!(espera_agora(&esperando(None), agora), "sem saber desde quando, conta");
        assert!(!espera_agora(&esperando(Some(agora - QUIETA_MS - 1)), agora), "esquecida aberta há mais de 1 h");
        assert!(!espera_agora(&Vista { status: "idle".into(), ..Vista::default() }, agora));
    }
    use std::fs::File;

    #[test]
    fn so_o_subagente_em_segundo_plano_sem_fim_e_com_conversa_recente_conta_como_rodando() {
        let pasta =
            std::env::temp_dir().join(format!("dual-track-subagentes-{}", std::process::id()));
        fs::create_dir_all(&pasta).unwrap();
        let agente = |id: &str, meta: &str| {
            fs::write(pasta.join(format!("agent-{id}.meta.json")), meta).unwrap();
            fs::write(pasta.join(format!("agent-{id}.jsonl")), "{}\n").unwrap();
        };
        let agora = agora();
        agente("a", r#"{"requestShape":"foreground"}"#);
        agente("b", r#"{"requestShape":"background","finished":true}"#);
        assert!(
            !subagente_em_segundo_plano(&pasta, agora),
            "o de primeiro plano e o que terminou não contam"
        );

        agente("c", r#"{"requestShape":"background"}"#);
        assert!(subagente_em_segundo_plano(&pasta, agora));

        let antiga = SystemTime::now() - Duration::from_secs(AGENTE_VIVO_S + 60);
        File::options()
            .write(true)
            .open(pasta.join("agent-c.jsonl"))
            .unwrap()
            .set_modified(antiga)
            .unwrap();
        assert!(
            !subagente_em_segundo_plano(&pasta, agora),
            "parado há mais de 30 min sem dizer que terminou, morreu"
        );
        fs::remove_dir_all(&pasta).ok();
    }
}
