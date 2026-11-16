// Classifica a resposta falada (ou digitada) do dono durante a ligação de validação.
// A versão anterior tratava qualquer "não " como pedido de ajuste e qualquer outra frase
// como aprovação. "Não precisa mudar nada" virava ajuste e um ruído do microfone aprovava
// a história. Aqui a negação de mudança aprova, o pedido de explicação detalha, e o que
// não dá para entender pede para repetir, sem aprovar nada sozinho.

export type IntencaoDaResposta = "aprovar" | "ajustar" | "detalhar" | "incerta";

export function normalizarFala(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const VERBOS_DE_MUDANCA =
  "(mud|ajust|troc|tir|corrig|alter|remov|acrescent|adicion|inclu|mex|reduz|aument|diminu)\\w*";

// "não precisa mudar", "sem ajustes", "nada a mudar", "nenhum problema", "pode seguir"...
const APROVA_APESAR_DA_NEGACAO = [
  new RegExp(`\\bnao (precisa|precisamos|tem que|vou|quero) (de )?${VERBOS_DE_MUDANCA}`),
  /\bnao (tem|ha|vejo|tenho) (nada|nenhum|nenhuma|problema|ajuste|mudanca|ressalva)/,
  /\bsem (nenhum |nenhuma )?(ajuste|mudanca|alteracao|problema|ressalva|objecao)s?\b/,
  /\bnada (a|pra|para) (mudar|ajustar|alterar|acrescentar)\b/,
  /\bnenhum(a)? (ajuste|mudanca|alteracao|problema|ressalva|objecao)\b/,
  /\bnao (mude|mexe|mexa|muda) nada\b/,
  /\bpode (seguir|avancar|ir|passar)\b/,
  /\btudo (certo|ok|bem|otimo|perfeito)\b/,
];

const CONTRASTE_COM_MUDANCA = new RegExp(
  `\\b(mas|porem|so que|exceto|menos|tirando)\\b.*\\b${VERBOS_DE_MUDANCA}`,
);

const PEDE_DETALHE =
  /\b(explica|explique|explicar|detalha|detalhe|detalhar|repete|repita|repetir|le|leia|ler|lendo|como assim|nao entendi|nao sei|quais (sao )?(os )?cenarios|me conta|conta mais|fala mais)\b/;

const PEDE_AJUSTE = new RegExp(
  `\\b${VERBOS_DE_MUDANCA}\\b|\\b(errad[oa]s?|faltou|falta|faltando|discordo|nao concordo|nao e isso|nao esta (certo|bom|claro)|nao ta (certo|bom)|na verdade|reprovad[oa]|recusad[oa])\\b`,
);

const APROVA =
  /\b(aprovad[oa]s?|aprovo|aprova|sim|ok|okay|certo|certinho|perfeito|validad[oa]s?|valido|beleza|show|isso mesmo|de acordo|concordo|pode ser|fechado|bora|segue|seguir|avanca|proximo|correto|exato|isso)\b/;

export function classificarResposta(texto: string): IntencaoDaResposta {
  const fala = normalizarFala(texto);
  if (!fala) return "incerta";

  if (APROVA_APESAR_DA_NEGACAO.some((padrao) => padrao.test(fala))) {
    return CONTRASTE_COM_MUDANCA.test(fala) ? "ajustar" : "aprovar";
  }
  if (PEDE_DETALHE.test(fala)) return "detalhar";
  if (PEDE_AJUSTE.test(fala)) return "ajustar";
  // "Não." sozinho, ou começando a frase, responde "não aprovo" à pergunta da pauta.
  if (/^nao\b/.test(fala)) return "ajustar";
  if (APROVA.test(fala)) return "aprovar";
  return "incerta";
}
