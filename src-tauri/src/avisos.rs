//! Quando avisar que uma sessão precisa de você. São dois avisos:
//! - esperando: a sessão passa a esperar por você (uma permissão, uma resposta);
//! - terminou: a sessão que trabalhava parou, pronta para o próximo pedido. Trabalhar é rodar
//!   ou, já parada, ter agente em segundo plano rodando (ele ainda vai acordar a sessão). A conta
//!   começa na última vez que ela passou a rodar, e menos de 15 s de trabalho não avisa: você
//!   ainda está olhando.
//!
//! O que já esperava quando o app abriu não avisa (a tela mostra), e a mesma sessão não repete o
//! mesmo aviso antes de 30 s, para uma fila de permissões não virar uma rajada.
//! Regras adaptadas do vAgents (licença MIT, ver TERCEIROS.md).

use std::collections::{HashMap, HashSet};

const INTERVALO_MS: i64 = 30_000;
const MINIMO_TRABALHANDO_MS: i64 = 15_000;
/// Parada sem agente só conta depois de confirmada por esse tempo: uma leitura só pode cair no
/// intervalo entre duas fases do workflow, ou antes de ele gravar o primeiro agente.
const CONFIRMA_MS: i64 = 8_000;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Tipo {
    Esperando,
    Terminou,
}

/// O que o aviso precisa saber de uma sessão, tirado do registro que o Claude Code grava.
#[derive(Debug, Clone, Default)]
pub struct Vista {
    pub chave: String,
    /// busy, waiting ou idle, como o Claude Code grava.
    pub status: String,
    pub esperando_por: String,
    pub desde_ms: Option<i64>,
}

#[derive(Debug, Clone, PartialEq)]
pub struct Aviso {
    pub tipo: Tipo,
    pub motivo: String,
    pub chave: String,
}

#[derive(Default)]
pub struct Avisos {
    esperando: HashSet<String>,
    /// Desde quando cada sessão está trabalhando.
    trabalhando: HashMap<String, i64>,
    /// Desde quando a sessão que vinha trabalhando está parada sem agente, ainda sem confirmar.
    sem_agente: HashMap<String, i64>,
    ultimo: HashMap<(Tipo, String), i64>,
    comecou: bool,
}

/// O motivo da espera, como a tela diz depois de "Esperando ".
pub fn motivo(bruto: &str) -> String {
    match bruto {
        "input needed" => "uma resposta sua".into(),
        "permission prompt" | "permission" => "uma permissão".into(),
        "goal proposal" => "você aprovar um objetivo".into(),
        "sandbox request" => "uma permissão do sandbox".into(),
        "worker request" => "um pedido de outro agente".into(),
        "dialog open" => "você fechar uma janela aberta".into(),
        "" => "você".into(),
        outro => outro.into(),
    }
}

/// Quanto tempo a sessão trabalhou, curto: "45 s", "12 min", "1 h 5 min".
pub fn duracao(ms: i64) -> String {
    let segundos = (ms / 1000).max(0);
    if segundos < 60 {
        return format!("{segundos} s");
    }
    let minutos = segundos / 60;
    if minutos < 60 {
        return format!("{minutos} min");
    }
    match (minutos / 60, minutos % 60) {
        (horas, 0) => format!("{horas} h"),
        (horas, resto) => format!("{horas} h {resto} min"),
    }
}

/// Uma janela que você mesmo abriu no terminal (o /config, por exemplo) não é motivo de aviso.
fn merece_aviso(s: &Vista) -> bool {
    s.status == "waiting" && s.esperando_por != "dialog open"
}

impl Avisos {
    /// Os avisos desta leitura. `agente_rodando` só é perguntado da sessão parada que vinha
    /// trabalhando ou esperando, porque olhar os agentes custa mais que olhar o registro.
    pub fn novos(
        &mut self,
        sessoes: &[Vista],
        agora: i64,
        agente_rodando: impl Fn(&Vista) -> bool,
    ) -> Vec<Aviso> {
        self.ultimo.retain(|_, &mut t| agora - t < INTERVALO_MS);
        let mut avisos = Vec::new();
        let mut esperando = HashSet::new();
        let mut trabalhando = HashMap::new();
        let mut sem_agente = HashMap::new();
        for s in sessoes {
            let vinha = self.trabalhando.get(&s.chave).copied();
            // A espera pode ser um pedido do agente em segundo plano: aprovado, ele continua.
            let rodando = match s.status.as_str() {
                "busy" => true,
                "idle" if vinha.is_some() || self.esperando.contains(&s.chave) => {
                    agente_rodando(s)
                        || vinha.is_some() && {
                            let desde = self.sem_agente.get(&s.chave).copied().unwrap_or(agora);
                            sem_agente.insert(s.chave.clone(), desde);
                            agora - desde < CONFIRMA_MS
                        }
                }
                _ => false,
            };
            if rodando {
                // Rodando, o Claude Code diz desde quando: vale para a que já rodava ao abrir.
                let desde = vinha.unwrap_or_else(|| s.desde_ms.map_or(agora, |t| t.min(agora)));
                trabalhando.insert(s.chave.clone(), desde);
                continue;
            }
            let (tipo, texto) = if merece_aviso(s) {
                esperando.insert(s.chave.clone());
                if !self.comecou || self.esperando.contains(&s.chave) {
                    continue;
                }
                (
                    Tipo::Esperando,
                    format!("Esperando {}", motivo(&s.esperando_por)),
                )
            } else if s.status == "idle" {
                // Terminou quando parou, não quando a parada se confirmou.
                let fim = sem_agente.get(&s.chave).copied().unwrap_or(agora);
                match vinha {
                    Some(desde) if fim - desde >= MINIMO_TRABALHANDO_MS => (
                        Tipo::Terminou,
                        format!("Terminou em {}", duracao(fim - desde)),
                    ),
                    _ => continue,
                }
            } else {
                continue;
            };
            let repetido = (tipo, s.chave.clone());
            if self.ultimo.contains_key(&repetido) {
                continue;
            }
            self.ultimo.insert(repetido, agora);
            avisos.push(Aviso {
                tipo,
                motivo: texto,
                chave: s.chave.clone(),
            });
        }
        self.esperando = esperando;
        self.trabalhando = trabalhando;
        self.sem_agente = sem_agente;
        self.comecou = true;
        avisos
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sessao(chave: &str, status: &str) -> Vista {
        Vista {
            chave: chave.into(),
            status: status.into(),
            ..Vista::default()
        }
    }

    fn esperando(chave: &str, por: &str) -> Vista {
        Vista {
            esperando_por: por.into(),
            ..sessao(chave, "waiting")
        }
    }

    fn motivos(a: &mut Avisos, sessoes: Vec<Vista>, agora: i64) -> Vec<String> {
        a.novos(&sessoes, agora, |_| false)
            .into_iter()
            .map(|aviso| aviso.motivo)
            .collect()
    }

    /// A parada sem agente lida duas vezes, a segunda depois da confirmação.
    fn parou(a: &mut Avisos, sessoes: Vec<Vista>, agora: i64) -> Vec<String> {
        let mut todos = motivos(a, sessoes.clone(), agora);
        todos.extend(motivos(a, sessoes, agora + CONFIRMA_MS));
        todos
    }

    #[test]
    fn nao_avisa_o_que_ja_esperava_ao_abrir_mas_avisa_o_que_passa_a_esperar() {
        let mut a = Avisos::default();
        assert!(motivos(&mut a, vec![esperando("1", "input needed")], 0).is_empty());
        let avisos = a.novos(
            &[
                esperando("1", "input needed"),
                esperando("2", "permission prompt"),
            ],
            1_000,
            |_| false,
        );
        assert_eq!(
            avisos,
            vec![Aviso {
                tipo: Tipo::Esperando,
                motivo: "Esperando uma permissão".into(),
                chave: "2".into()
            }]
        );
    }

    #[test]
    fn nao_repete_antes_de_30_s_nem_avisa_janela_aberta() {
        let mut a = Avisos::default();
        let rodando = || vec![sessao("1", "busy")];
        motivos(&mut a, rodando(), 0);
        assert_eq!(
            motivos(&mut a, vec![esperando("1", "input needed")], 1_000),
            vec!["Esperando uma resposta sua"]
        );
        motivos(&mut a, rodando(), 2_000);
        assert!(motivos(&mut a, vec![esperando("1", "input needed")], 5_000).is_empty());
        motivos(&mut a, rodando(), 40_000);
        assert_eq!(
            motivos(&mut a, vec![esperando("1", "")], 41_000),
            vec!["Esperando você"]
        );
        motivos(&mut a, rodando(), 90_000);
        assert!(motivos(&mut a, vec![esperando("1", "dialog open")], 95_000).is_empty());
    }

    #[test]
    fn avisa_uma_vez_quando_termina_depois_de_trabalhar() {
        let mut a = Avisos::default();
        motivos(&mut a, vec![sessao("1", "idle")], 0);
        motivos(&mut a, vec![sessao("1", "busy")], 1_000);
        assert!(
            motivos(&mut a, vec![sessao("1", "idle")], 21_000).is_empty(),
            "uma leitura só não confirma"
        );
        let avisos = a.novos(&[sessao("1", "idle")], 21_000 + CONFIRMA_MS, |_| false);
        assert_eq!(
            avisos,
            vec![Aviso {
                tipo: Tipo::Terminou,
                motivo: "Terminou em 20 s".into(),
                chave: "1".into()
            }]
        );
        assert!(motivos(&mut a, vec![sessao("1", "idle")], 40_000).is_empty());
    }

    #[test]
    fn uma_vez_curta_nao_avisa() {
        let mut a = Avisos::default();
        motivos(&mut a, vec![sessao("1", "busy")], 0);
        assert!(parou(&mut a, vec![sessao("1", "idle")], 14_000).is_empty());
    }

    #[test]
    fn com_agente_rodando_ainda_nao_terminou_e_so_pergunta_de_quem_vinha_trabalhando() {
        let mut a = Avisos::default();
        let perguntadas = std::cell::RefCell::new(Vec::new());
        let com_agente = |s: &Vista| {
            perguntadas.borrow_mut().push(s.chave.clone());
            true
        };
        a.novos(&[sessao("1", "busy"), sessao("2", "idle")], 0, com_agente);
        assert!(a
            .novos(
                &[sessao("1", "idle"), sessao("2", "idle")],
                20_000,
                com_agente
            )
            .is_empty());
        assert_eq!(
            *perguntadas.borrow(),
            vec!["1"],
            "a sessão 2 nunca trabalhou, não se olham os agentes dela"
        );
        // O agente acorda a sessão, que fecha a vez depois; a conta vem desde o começo.
        motivos(&mut a, vec![sessao("1", "busy")], 50_000);
        assert_eq!(
            parou(&mut a, vec![sessao("1", "idle")], 65_000),
            vec!["Terminou em 1 min"]
        );
    }

    #[test]
    fn a_espera_no_meio_do_agente_em_segundo_plano_nao_perde_a_conta() {
        let mut a = Avisos::default();
        a.novos(&[sessao("1", "busy")], 0, |_| true);
        a.novos(&[sessao("1", "idle")], 10_000, |_| true);
        assert_eq!(
            motivos(&mut a, vec![esperando("1", "worker request")], 20_000),
            vec!["Esperando um pedido de outro agente"]
        );
        // Aprovado o pedido, a sessão volta a ficar parada e o agente continua.
        a.novos(&[sessao("1", "idle")], 22_000, |_| true);
        // O agente acorda a sessão, que fecha a vez em 8 s: a conta vem desde a aprovação.
        a.novos(&[sessao("1", "busy")], 60_000, |_| true);
        assert_eq!(
            parou(&mut a, vec![sessao("1", "idle")], 68_000),
            vec!["Terminou em 46 s"]
        );
    }

    #[test]
    fn um_instante_sem_agente_entre_duas_fases_nao_e_terminou() {
        let mut a = Avisos::default();
        a.novos(&[sessao("1", "busy")], 0, |_| true);
        a.novos(&[sessao("1", "idle")], 20_000, |_| true);
        assert!(motivos(&mut a, vec![sessao("1", "idle")], 30_000).is_empty());
        a.novos(&[sessao("1", "idle")], 32_000, |_| true);
        assert!(motivos(&mut a, vec![sessao("1", "idle")], 50_000).is_empty());
        assert_eq!(
            motivos(&mut a, vec![sessao("1", "idle")], 50_000 + CONFIRMA_MS),
            vec!["Terminou em 50 s"]
        );
    }

    #[test]
    fn a_espera_recomeca_a_conta() {
        let mut a = Avisos::default();
        motivos(&mut a, vec![sessao("1", "busy")], 0);
        assert_eq!(
            motivos(&mut a, vec![esperando("1", "permission prompt")], 30_000),
            vec!["Esperando uma permissão"]
        );
        motivos(&mut a, vec![sessao("1", "busy")], 32_000);
        assert!(parou(&mut a, vec![sessao("1", "idle")], 40_000).is_empty());
    }

    #[test]
    fn a_que_ja_rodava_ao_abrir_conta_desde_quando_comecou() {
        let mut a = Avisos::default();
        motivos(
            &mut a,
            vec![Vista {
                desde_ms: Some(-120_000),
                ..sessao("1", "busy")
            }],
            0,
        );
        assert_eq!(
            parou(&mut a, vec![sessao("1", "idle")], 1_000),
            vec!["Terminou em 2 min"]
        );
    }

    #[test]
    fn nao_repete_o_terminou_antes_de_30_s() {
        let mut a = Avisos::default();
        let rodando = || vec![sessao("1", "busy")];
        let parada = || vec![sessao("1", "idle")];
        motivos(&mut a, rodando(), 0);
        assert_eq!(parou(&mut a, parada(), 20_000).len(), 1);
        motivos(&mut a, rodando(), 30_000);
        assert!(parou(&mut a, parada(), 46_000).is_empty());
        motivos(&mut a, rodando(), 56_000);
        assert_eq!(parou(&mut a, parada(), 75_000), vec!["Terminou em 19 s"]);
    }

    #[test]
    fn a_sessao_que_some_no_meio_nao_e_terminou() {
        let mut a = Avisos::default();
        motivos(&mut a, vec![sessao("1", "busy")], 0);
        assert!(motivos(&mut a, vec![], 20_000).is_empty());
        assert!(motivos(&mut a, vec![sessao("1", "idle")], 21_000).is_empty());
    }

    #[test]
    fn a_duracao_e_curta() {
        assert_eq!(duracao(15_400), "15 s");
        assert_eq!(duracao(59_999), "59 s");
        assert_eq!(duracao(60_000), "1 min");
        assert_eq!(duracao(3_599_000), "59 min");
        assert_eq!(duracao(3_600_000), "1 h");
        assert_eq!(duracao(5_460_000), "1 h 31 min");
    }
}
