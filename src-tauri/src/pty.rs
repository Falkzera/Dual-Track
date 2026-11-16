//! O terminal integrado: um PTY de verdade com o shell de login da pessoa, para conversar
//! com o Claude Code, o Codex ou o Antigravity CLI como num terminal comum. A saída vai
//! para a tela em bytes crus (o xterm.js decodifica o UTF-8 mesmo partido entre blocos).

use portable_pty::{native_pty_system, ChildKiller, CommandBuilder, MasterPty, PtySize};
use std::collections::HashMap;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};

/// Cada sessão tem as próprias travas. Antes uma trava só guardava todas as sessões, e uma
/// escrita presa (o programa do terminal não estava lendo a entrada) travava o redimensionar,
/// as outras sessões e o encerramento do app.
struct Sessao {
    master: Mutex<Box<dyn MasterPty + Send>>,
    writer: Mutex<Box<dyn Write + Send>>,
    killer: Mutex<Box<dyn ChildKiller + Send + Sync>>,
}

#[derive(Default)]
pub struct Terminais {
    sessoes: Mutex<HashMap<u32, Arc<Sessao>>>,
    proximo: AtomicU32,
}

fn tamanho(colunas: u16, linhas: u16) -> PtySize {
    PtySize {
        rows: linhas.max(2),
        cols: colunas.max(10),
        pixel_width: 0,
        pixel_height: 0,
    }
}

pub const AVISO_DE_FIM: &[u8] = b"\r\n\x1b[2m[sess\xc3\xa3o encerrada]\x1b[0m\r\n";

impl Terminais {
    /// Abre um terminal na pasta. Sem `programa`, roda o shell de login da pessoa ($SHELL -l),
    /// que traz o PATH dela (é por isso que `claude` e `pnpm` são achados mesmo com o app
    /// aberto pelo Finder). `ao_receber` recebe cada bloco de saída e devolve `false` quando
    /// a tela não quer mais receber.
    pub fn abrir(
        &self,
        pasta: &Path,
        colunas: u16,
        linhas: u16,
        programa: Option<&str>,
        mut ao_receber: impl FnMut(Vec<u8>) -> bool + Send + 'static,
    ) -> Result<u32, String> {
        let par = native_pty_system()
            .openpty(tamanho(colunas, linhas))
            .map_err(|e| format!("Não abriu o PTY: {}", e))?;
        let mut comando = match programa {
            Some(p) => CommandBuilder::new(p),
            None => CommandBuilder::new_default_prog(),
        };
        comando.cwd(pasta);
        comando.env("TERM", "xterm-256color");
        comando.env("COLORTERM", "truecolor");
        comando.env("DUAL_TRACK_WORKTREE", pasta.as_os_str());
        let mut filho = par
            .slave
            .spawn_command(comando)
            .map_err(|e| format!("Não iniciou o shell: {}", e))?;
        drop(par.slave);
        let killer = filho.clone_killer();
        let mut leitor = par
            .master
            .try_clone_reader()
            .map_err(|e| format!("Não leu o PTY: {}", e))?;
        let writer = par
            .master
            .take_writer()
            .map_err(|e| format!("Não escreve no PTY: {}", e))?;

        std::thread::spawn(move || {
            let mut bloco = vec![0u8; 32 * 1024];
            loop {
                match leitor.read(&mut bloco) {
                    Ok(0) | Err(_) => break,
                    Ok(n) => {
                        if !ao_receber(bloco[..n].to_vec()) {
                            return;
                        }
                    }
                }
            }
            ao_receber(AVISO_DE_FIM.to_vec());
        });
        // Recolhe o processo quando ele sai, para não deixar zumbi.
        std::thread::spawn(move || {
            let _ = filho.wait();
        });

        let id = self.proximo.fetch_add(1, Ordering::SeqCst) + 1;
        let sessao = Sessao {
            master: Mutex::new(par.master),
            writer: Mutex::new(writer),
            killer: Mutex::new(killer),
        };
        self.sessoes
            .lock()
            .map_err(|_| "Terminais travados".to_string())?
            .insert(id, Arc::new(sessao));
        Ok(id)
    }

    fn sessao(&self, id: u32) -> Result<Arc<Sessao>, String> {
        self.sessoes
            .lock()
            .map_err(|_| "Terminais travados".to_string())?
            .get(&id)
            .cloned()
            .ok_or_else(|| "Esse terminal já foi fechado.".to_string())
    }

    pub fn escrever(&self, id: u32, dados: &[u8]) -> Result<(), String> {
        let sessao = self.sessao(id)?;
        let mut writer = sessao.writer.lock().map_err(|_| "Terminal travado".to_string())?;
        writer.write_all(dados).map_err(|e| e.to_string())?;
        writer.flush().map_err(|e| e.to_string())
    }

    pub fn redimensionar(&self, id: u32, colunas: u16, linhas: u16) -> Result<(), String> {
        let sessao = self.sessao(id)?;
        let master = sessao.master.lock().map_err(|_| "Terminal travado".to_string())?;
        master.resize(tamanho(colunas, linhas)).map_err(|e| e.to_string())
    }

    fn matar(sessao: &Sessao) {
        if let Ok(mut killer) = sessao.killer.lock() {
            let _ = killer.kill();
        }
    }

    pub fn encerrar(&self, id: u32) {
        let removida = self.sessoes.lock().ok().and_then(|mut s| s.remove(&id));
        if let Some(sessao) = removida {
            Self::matar(&sessao);
        }
    }

    pub fn encerrar_todos(&self) {
        let todas: Vec<Arc<Sessao>> = match self.sessoes.lock() {
            Ok(mut s) => s.drain().map(|(_, sessao)| sessao).collect(),
            Err(_) => Vec::new(),
        };
        for sessao in todas {
            Self::matar(&sessao);
        }
    }
}

/// Grava o `<project_context>` compilado num arquivo, para o Claude Code receber pelo
/// `--append-system-prompt-file` (o modo interativo aceita o append, segundo a referência
/// da CLI). Devolve o caminho.
pub fn gravar_contexto(xml: &str) -> Result<PathBuf, String> {
    let pasta = std::env::temp_dir().join("dual-track");
    std::fs::create_dir_all(&pasta).map_err(|e| e.to_string())?;
    let agora = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let caminho = pasta.join(format!("contexto-{}.md", agora));
    std::fs::write(&caminho, xml).map_err(|e| e.to_string())?;
    Ok(caminho)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::mpsc;
    use std::time::{Duration, Instant};

    #[test]
    fn o_terminal_roda_comando_de_verdade_e_avisa_quando_o_shell_sai() {
        let terminais = Terminais::default();
        let (tx, rx) = mpsc::channel::<Vec<u8>>();
        let id = terminais
            .abrir(&std::env::temp_dir(), 80, 24, Some("/bin/sh"), move |b| tx.send(b).is_ok())
            .expect("abre o PTY");
        terminais.redimensionar(id, 120, 30).expect("redimensiona");
        terminais.escrever(id, b"echo dual-track-$((20+22))\r").expect("escreve");
        terminais.escrever(id, b"exit\r").expect("sai");

        let mut saida = Vec::new();
        let limite = Instant::now() + Duration::from_secs(10);
        while Instant::now() < limite {
            if let Ok(b) = rx.recv_timeout(Duration::from_millis(200)) {
                saida.extend(b);
                if saida.windows(AVISO_DE_FIM.len()).any(|w| w == AVISO_DE_FIM) {
                    break;
                }
            }
        }
        let texto = String::from_utf8_lossy(&saida);
        assert!(texto.contains("dual-track-42"), "saída: {}", texto);
        assert!(texto.contains("sessão encerrada"), "saída: {}", texto);
        terminais.encerrar(id);
        assert!(terminais.escrever(id, b"x").is_err());
    }

    #[test]
    fn uma_escrita_presa_numa_sessao_nao_trava_a_outra() {
        let terminais = std::sync::Arc::new(Terminais::default());
        let presa = terminais
            .abrir(&std::env::temp_dir(), 80, 24, Some("/bin/sh"), |_| true)
            .expect("abre a sessão que vai travar");
        terminais.escrever(presa, b"sleep 4\r").unwrap();
        std::thread::sleep(Duration::from_millis(300));
        // O sleep não lê a entrada: uma escrita grande fica presa no PTY.
        let t = std::sync::Arc::clone(&terminais);
        let escrita = std::thread::spawn(move || {
            let bloco = vec![b'x'; 256 * 1024];
            let _ = t.escrever(presa, &bloco);
        });
        std::thread::sleep(Duration::from_millis(400));

        let livre = terminais
            .abrir(&std::env::temp_dir(), 80, 24, Some("/bin/sh"), |_| true)
            .expect("abre a outra sessão");
        let inicio = Instant::now();
        terminais.redimensionar(livre, 100, 30).unwrap();
        terminais.escrever(livre, b"echo ok\r").unwrap();
        assert!(inicio.elapsed() < Duration::from_millis(800), "a outra sessão esperou {:?}", inicio.elapsed());

        terminais.encerrar_todos();
        let fim = Instant::now() + Duration::from_secs(6);
        while !escrita.is_finished() && Instant::now() < fim {
            std::thread::sleep(Duration::from_millis(50));
        }
        assert!(escrita.is_finished(), "encerrar a sessão destrava a escrita presa");
    }

    #[test]
    fn o_contexto_vai_para_um_arquivo() {
        let caminho = gravar_contexto("<project_context>x</project_context>").unwrap();
        assert_eq!(std::fs::read_to_string(&caminho).unwrap(), "<project_context>x</project_context>");
        std::fs::remove_file(caminho).ok();
    }
}
