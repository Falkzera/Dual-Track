//! Leitura do mapa de histórias (`docs/02-mapa-de-historias.md` ou `docs/mapa-de-historias.md`)
//! para qualquer onda: o título da onda, as histórias `### <onda>.<n> Título (Cxx)` (ou
//! `### H<onda>.<n> · Título (Cxx) · trilha`), as tarefas `- [ ]`/`- [x]` e os cenários de
//! cada uma, em `- **Dado** ...` ou num bloco ```gherkin com `Cenário:`. Antes de a onda ganhar
//! cenários, ela é só uma seção "Onda <n> · título" no backlog, com os cartões em
//! `- **Cxx · Título.** ...`: esses viram a fila da onda.

use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, PartialEq)]
pub struct HistoriaDoMapa {
    pub id: String,
    pub titulo: String,
    pub cartao: String,
    pub tarefas: Vec<(bool, String)>,
    pub cenarios: Vec<CenarioDoMapa>,
}

/// O cenário como o mapa escreve: o nome (vazio no formato de uma linha) e o texto corrido
/// "Dado ..., quando ..., então ...".
#[derive(Debug, Clone, PartialEq, Default)]
pub struct CenarioDoMapa {
    pub nome: String,
    pub texto: String,
}

/// Um cartão do backlog da onda que ainda não virou história com cenários.
#[derive(Debug, Clone, PartialEq)]
pub struct ItemDaFila {
    pub cartao: String,
    pub titulo: String,
}

#[derive(Debug, Clone, PartialEq, Default)]
pub struct OndaDoMapa {
    pub titulo: String,
    pub historias: Vec<HistoriaDoMapa>,
    pub fila: Vec<ItemDaFila>,
}

/// O mapa apontado na tela (UC28) vem primeiro; sem ele, o de nome conhecido em `docs/`.
pub fn caminho_do_mapa(worktree: &Path) -> Option<PathBuf> {
    if let Some(apontado) = crate::formato::apontado(worktree, crate::formato::Qual::Mapa) {
        return Some(apontado);
    }
    ["docs/02-mapa-de-historias.md", "docs/mapa-de-historias.md"]
        .iter()
        .map(|r| worktree.join(r))
        .find(|p| p.exists())
}

/// Separa "30.1 A vibração e o som (C86)" em ("30.1", "A vibração e o som", "C86"). Também
/// "H0.3 · O tabuleiro (C03) · trilha leve" vira ("0.3", "O tabuleiro", "C03").
fn cabecalho_de_historia(resto: &str, onda: &str) -> Option<(String, String, String)> {
    let (id, titulo) = resto.split_once(' ').unwrap_or((resto, ""));
    let id = id.strip_prefix('H').unwrap_or(id);
    let (onda_do_id, numero) = id.split_once('.')?;
    if onda_do_id != onda || numero.is_empty() || !numero.chars().all(|c| c.is_ascii_digit()) {
        return None;
    }
    let titulo = titulo.trim().trim_start_matches('·').trim();
    let cartao_em = titulo.match_indices('(').find_map(|(i, _)| {
        let fim = i + titulo[i..].find(')')?;
        eh_codigo_de_cartao(&titulo[i + 1..fim]).then_some((i, fim))
    });
    let (titulo, cartao) = match cartao_em {
        Some((i, fim)) => (titulo[..i].trim(), &titulo[i + 1..fim]),
        None => (titulo, ""),
    };
    Some((id.to_string(), titulo.to_string(), cartao.to_string()))
}

/// Uma linha de dentro do bloco ```gherkin entra no último cenário da história.
fn linha_de_gherkin(cenarios: &mut Vec<CenarioDoMapa>, linha: &str) {
    if let Some(nome) = ["Cenário:", "Cenario:", "Esquema do Cenário:"].iter().find_map(|p| linha.strip_prefix(p)) {
        cenarios.push(CenarioDoMapa { nome: nome.trim().to_string(), texto: String::new() });
        return;
    }
    let Some(atual) = cenarios.last_mut() else {
        return;
    };
    let (palavra, resto) = linha.split_once(' ').unwrap_or((linha, ""));
    let junta = match palavra {
        "Dado" | "Dados" => "Dado",
        "Quando" => ", quando",
        "Então" | "Entao" => ", então",
        "E" | "Mas" => " e",
        _ => return,
    };
    atual.texto = format!("{}{} {}", atual.texto, junta, resto.trim()).trim().to_string();
}

fn eh_codigo_de_cartao(texto: &str) -> bool {
    texto.starts_with('C') && texto.len() > 1 && texto[1..].chars().all(|c| c.is_ascii_digit())
}

/// "### Onda 31 · título" vira (3, "Onda 31 · título").
fn cabecalho(linha: &str) -> Option<(usize, &str)> {
    let nivel = linha.chars().take_while(|&c| c == '#').count();
    if nivel == 0 {
        return None;
    }
    linha[nivel..].strip_prefix(' ').map(|t| (nivel, t.trim()))
}

/// "Onda 31 · o início novo" é título da onda 31; "Ondas 31 a 35" e "Onda 310" não são.
fn eh_titulo_da_onda(texto: &str, onda: &str) -> bool {
    texto
        .strip_prefix("Onda ")
        .and_then(|resto| resto.strip_prefix(onda))
        .is_some_and(|resto| resto.is_empty() || resto.starts_with(' ') || resto.starts_with('·'))
}

/// "- **C93 · O início novo.** Como quem estuda..." vira o cartão C93 da fila.
fn item_da_fila(linha: &str) -> Option<ItemDaFila> {
    let (negrito, _) = linha.strip_prefix("- **")?.split_once("**")?;
    let (cartao, titulo) = negrito.split_once(" · ")?;
    eh_codigo_de_cartao(cartao).then(|| ItemDaFila {
        cartao: cartao.to_string(),
        titulo: titulo.trim().trim_end_matches('.').to_string(),
    })
}

pub fn ler_onda(texto: &str, onda: &str) -> OndaDoMapa {
    let mut resultado = OndaDoMapa::default();
    let mut ultimo_h2 = String::new();
    let mut atual: Option<HistoriaDoMapa> = None;
    let mut titulo_da_secao = String::new();
    let mut secao_da_onda: Option<usize> = None;
    let mut em_bloco = false;

    for linha in texto.lines() {
        let limpa = linha.trim();
        // Dentro de um bloco de código, "# ..." é comentário, não cabeçalho.
        if limpa.starts_with("```") {
            em_bloco = !em_bloco;
            continue;
        }
        if em_bloco {
            if let Some(historia) = atual.as_mut() {
                linha_de_gherkin(&mut historia.cenarios, limpa);
            }
            continue;
        }
        if let Some((nivel, titulo)) = cabecalho(limpa) {
            if nivel == 2 || nivel == 3 {
                if let Some(historia) = atual.take() {
                    resultado.historias.push(historia);
                }
            }
            if secao_da_onda.is_some_and(|n| nivel <= n) {
                secao_da_onda = None;
            }
            if eh_titulo_da_onda(titulo, onda) {
                if titulo_da_secao.is_empty() {
                    titulo_da_secao = titulo.to_string();
                }
                secao_da_onda = Some(nivel);
            }
            if nivel == 2 {
                ultimo_h2 = titulo.to_string();
            } else if nivel == 3 {
                if let Some((id, titulo, cartao)) = cabecalho_de_historia(titulo, onda) {
                    let repetida = resultado.historias.iter().any(|h| h.id == id);
                    if !repetida {
                        if resultado.titulo.is_empty() {
                            resultado.titulo = ultimo_h2.clone();
                        }
                        atual = Some(HistoriaDoMapa {
                            id,
                            titulo,
                            cartao,
                            tarefas: Vec::new(),
                            cenarios: Vec::new(),
                        });
                    }
                }
            }
            continue;
        }
        if let Some(historia) = atual.as_mut() {
            if let Some(resto) = limpa.strip_prefix("- [ ] ") {
                historia.tarefas.push((false, resto.to_string()));
            } else if let Some(resto) = limpa
                .strip_prefix("- [x] ")
                .or_else(|| limpa.strip_prefix("- [X] "))
            {
                historia.tarefas.push((true, resto.to_string()));
            } else if let Some(resto) = limpa.strip_prefix("- **Dado**") {
                historia.cenarios.push(CenarioDoMapa { nome: String::new(), texto: format!("Dado{}", resto) });
            }
        } else if secao_da_onda.is_some() {
            if let Some(item) = item_da_fila(limpa) {
                if !resultado.fila.iter().any(|i| i.cartao == item.cartao) {
                    resultado.fila.push(item);
                }
            }
        }
    }
    if let Some(historia) = atual.take() {
        resultado.historias.push(historia);
    }
    if resultado.titulo.is_empty() {
        resultado.titulo = titulo_da_secao;
    }
    // O cartão que já virou história sai da fila.
    let historias = &resultado.historias;
    resultado.fila.retain(|item| !historias.iter().any(|h| h.cartao == item.cartao));
    resultado
}

pub fn ler_onda_do_disco(worktree: &Path, onda: &str) -> OndaDoMapa {
    caminho_do_mapa(worktree)
        .and_then(|p| fs::read_to_string(p).ok())
        .map(|t| ler_onda(&t, onda))
        .unwrap_or_default()
}

/// Divide um cenário em Dado / Quando / Então.
/// A busca é feita com `to_ascii_lowercase`, que não muda o tamanho do texto em bytes. Antes
/// era `to_lowercase`, e a posição achada no texto minúsculo podia cair no meio de uma letra
/// do texto original (o "İ" vira dois caracteres), e o recorte entrava em pânico.
pub fn dividir_gherkin(bruto: &str) -> (String, String, String) {
    let limpo = bruto.replace("**", "");
    let baixo = limpo.to_ascii_lowercase();
    let tira = |s: &str, prefixos: &[&str]| -> String {
        let mut t = s.trim();
        for p in prefixos {
            if let Some(r) = t.strip_prefix(p) {
                t = r;
                break;
            }
        }
        t.trim().trim_end_matches(',').trim().to_string()
    };
    let pos_quando = baixo.find("quando ");
    let pos_entao = baixo.find("então ");

    let (dado, resto) = match (pos_quando, pos_entao) {
        (Some(q), _) => (&limpo[..q], &limpo[q..]),
        (None, Some(e)) => (&limpo[..e], &limpo[e..]),
        (None, None) => (limpo.as_str(), ""),
    };
    let dado = tira(dado, &["Dado ", "dado "]);
    let resto_baixo = resto.to_ascii_lowercase();
    let (quando, entao) = match resto_baixo.find("então ") {
        Some(e) => (
            tira(&resto[..e], &["quando ", "Quando "]),
            tira(&resto[e..], &["então ", "Então "]),
        ),
        None => (tira(resto, &["quando ", "Quando "]), String::new()),
    };
    (dado, quando, entao)
}

#[cfg(test)]
mod tests {
    use super::*;

    const MAPA: &str = "# Mapa\n\n## Onda 31 · o que ficou no backlog\n\n- item solto\n\n## Onda 31 · a rodada falada\n\nTexto da onda.\n\n### 31.1 A pergunta lida em voz alta (C93)\n\nComo quem estuda...\n\n- **Dado** a voz ligada, **quando** abro a questão, **então** ouço o enunciado.\n- **Dado** a voz desligada, **então** nada toca.\n- [x] web: `lib/voz.ts` puro e testado\n- [ ] e2e: `e2e/voz.spec.ts`\n\n### 31.2 Ditar a resposta\n\n- [ ] web: `RespostaDaQuestao` ouve a letra\n\n## Bugs\n\n- [ ] B40 qualquer coisa\n\n## As histórias feitas\n\n### 31.1 A pergunta lida em voz alta (C93)\n\n- [x] repetida, não conta\n";

    #[test]
    fn le_as_historias_de_qualquer_onda() {
        let onda = ler_onda(MAPA, "31");
        assert_eq!(onda.titulo, "Onda 31 · a rodada falada");
        assert_eq!(onda.historias.len(), 2);
        let primeira = &onda.historias[0];
        assert_eq!(primeira.id, "31.1");
        assert_eq!(primeira.titulo, "A pergunta lida em voz alta");
        assert_eq!(primeira.cartao, "C93");
        assert_eq!(primeira.cenarios.len(), 2);
        assert_eq!(primeira.tarefas, vec![(true, "web: `lib/voz.ts` puro e testado".to_string()), (false, "e2e: `e2e/voz.spec.ts`".to_string())]);
        // A seção "## Bugs" fecha a história 31.2: o B40 não vira tarefa dela.
        assert_eq!(onda.historias[1].tarefas.len(), 1);
        assert_eq!(onda.historias[1].cartao, "");
        assert!(ler_onda(MAPA, "30").historias.is_empty());
    }

    #[test]
    fn le_a_historia_com_h_no_numero_e_os_cenarios_num_bloco_gherkin() {
        let mapa = "## Onda 0 · No ar\n\n### H0.3 · O tabuleiro que manda (C03) · trilha leve\n\n```gherkin\n## não fecha a história\nCenário: o tabuleiro ocupa a tela\n  Dado o celular em pé\n  E a abertura escolhida\n  Quando a tela abre\n  Então o tabuleiro é o maior espaço\n  E não há rolagem\n\nCenário: sem rolagem\n  Dado a tela pequena\n  Então nada rola\n```\n\nApp\n- [x] `app/x.ts` (nasce)\n- [ ] `e2e/y.spec.ts`\n";
        let onda = ler_onda(mapa, "0");
        assert_eq!(onda.historias.len(), 1);
        let h = &onda.historias[0];
        assert_eq!((h.id.as_str(), h.titulo.as_str(), h.cartao.as_str()), ("0.3", "O tabuleiro que manda", "C03"));
        assert_eq!(h.tarefas.len(), 2);
        assert_eq!(
            h.cenarios,
            vec![
                CenarioDoMapa {
                    nome: "o tabuleiro ocupa a tela".into(),
                    texto: "Dado o celular em pé e a abertura escolhida, quando a tela abre, então o tabuleiro é o maior espaço e não há rolagem".into(),
                },
                CenarioDoMapa { nome: "sem rolagem".into(), texto: "Dado a tela pequena, então nada rola".into() },
            ]
        );
        let (dado, quando, entao) = dividir_gherkin(&h.cenarios[0].texto);
        assert_eq!(dado, "o celular em pé e a abertura escolhida");
        assert_eq!(quando, "a tela abre");
        assert_eq!(entao, "o tabuleiro é o maior espaço e não há rolagem");
    }

    const BACKLOG: &str = "## Ondas 31 a 35 · os pedidos\n\n### Onda 31 · o início novo e a conta\n\n- **C93 · O início novo, a aba Praticar e a barra de três abas.** Como quem estuda, abro o app.\n- **C95 · Seus objetivos numa tela própria.** Como quem estuda para mais de uma coisa.\n- item solto, sem cartão\n\n### Onda 32 · a sequência de dias\n\n- **C104 · A sequência de dias, para todos.** Como quem estuda.\n\n### Onda 310 · outra\n\n- **C900 · Não é da 31.** Nada.\n";

    #[test]
    fn a_onda_que_ainda_nao_tem_cenarios_mostra_o_titulo_e_a_fila_do_backlog() {
        let onda = ler_onda(BACKLOG, "31");
        assert_eq!(onda.titulo, "Onda 31 · o início novo e a conta");
        assert!(onda.historias.is_empty());
        let cartoes: Vec<(&str, &str)> = onda.fila.iter().map(|i| (i.cartao.as_str(), i.titulo.as_str())).collect();
        assert_eq!(
            cartoes,
            vec![("C93", "O início novo, a aba Praticar e a barra de três abas"), ("C95", "Seus objetivos numa tela própria")]
        );
        assert_eq!(ler_onda(BACKLOG, "32").fila.len(), 1);
        assert_eq!(ler_onda(BACKLOG, "3").fila.len(), 0, "a onda 3 não pega a 31 nem a 310");

        // Quando o cartão vira história com cenários, ele sai da fila.
        let com_historia = format!("{}\n## Onda 31 · o início novo e a conta\n\n### 31.1 O início novo (C93)\n\n- **Dado** o app aberto, **então** vejo o início.\n", BACKLOG);
        let onda = ler_onda(&com_historia, "31");
        assert_eq!(onda.historias.len(), 1);
        assert_eq!(onda.fila.iter().map(|i| i.cartao.as_str()).collect::<Vec<_>>(), vec!["C95"]);
    }

    #[test]
    fn divide_o_cenario_sem_entrar_em_panico_com_letra_que_muda_de_tamanho() {
        let (dado, quando, entao) =
            dividir_gherkin("Dado a voz ligada, **quando** abro a questão, **então** ouço o enunciado.");
        assert_eq!(dado, "a voz ligada");
        assert_eq!(quando, "abro a questão");
        assert_eq!(entao, "ouço o enunciado.");

        // Cada "İ" ganha um byte em minúsculo; com nove deles a posição achada no texto
        // minúsculo caía no meio do "ç" do texto original, e o recorte entrava em pânico.
        let (dado, quando, entao) = dividir_gherkin("Dado İİİİİİİİİ quando ação, então vibra");
        assert_eq!(dado, "İİİİİİİİİ");
        assert_eq!(quando, "ação");
        assert_eq!(entao, "vibra");

        let (dado, quando, entao) = dividir_gherkin("Dado a vibração desligada, então nada vibra.");
        assert_eq!((dado.as_str(), quando.as_str(), entao.as_str()), ("a vibração desligada", "", "nada vibra."));
    }
}
