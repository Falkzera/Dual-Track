// Um cartão do story map por inteiro (o que é, de onde vem, a onda, as histórias com os
// cenários e onde ele é citado) e a edição dele. A edição regrava só as linhas que mudam: a do
// cartão na revisão, as células do story map de onde ele sai e para onde vai, e as linhas das
// ondas afetadas, com os cartões e as somas refeitos.

import { limpo, semAcento, type Doc } from "./markdown";
import { coluna, corDaConfianca, revisaoDoMapa, SECAO_DA_REVISAO, type CartaoRevisado } from "./quadro";

export interface HistoriaDoCartao {
  id: string;
  titulo: string;
  trilha: string;
  linha: number;
  comoQuero: string;
  origem: string;
  cenarios: string;
  foraDoEscopo: string;
}

export interface DetalheDoCartao {
  cartao: CartaoRevisado;
  onda: { rotulo: string; estado: string } | null;
  historias: HistoriaDoCartao[];
  /** Os "Fora do escopo" de outras histórias que citam o cartão. */
  citadoEm: { onde: string; texto: string; linha: number }[];
}

export interface Edicao {
  oQueE: string;
  atividade: string;
  onda: string;
  esforco: string;
  valor: string;
  amor: string;
  confianca: string;
}

// ---- a tabela como linhas do arquivo ----

const celulas = (linha: string) => linha.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const linhaDaTabela = (cel: string[]) => `|${cel.map((c) => (c ? ` ${c} ` : " ")).join("|")}|`;
const separador = (cel: string[]) => cel.every((c) => /^:?-{3,}:?$/.test(c));
/** O primeiro pedaço da onda: "2" em "2 · A teoria", "3" em "3, e segue em lotes". */
const numeroDaOnda = (onda: string) => /^[^\s·,]+/.exec(limpo(onda))?.[0] ?? "";

interface Tabela {
  cabecalho: string[];
  /** As linhas de dados, com o índice no arquivo. */
  linhas: { i: number; cel: string[] }[];
}

/** A primeira tabela da seção `## ` cujo título casa com o padrão. */
function tabelaDaSecao(linhas: string[], padrao: RegExp): Tabela | null {
  const inicio = linhas.findIndex((l) => /^##\s/.test(l) && padrao.test(semAcento(limpo(l.replace(/^##\s+/, "")))));
  if (inicio < 0) return null;
  let tabela: Tabela | null = null;
  for (let i = inicio + 1; i < linhas.length && !/^##?\s/.test(linhas[i]); i++) {
    const t = linhas[i].trim();
    if (!t.startsWith("|")) {
      if (tabela) break;
      continue;
    }
    const cel = celulas(t);
    if (separador(cel)) continue;
    if (!tabela) tabela = { cabecalho: cel, linhas: [] };
    else tabela.linhas.push({ i, cel });
  }
  return tabela;
}

// ---- o detalhe ----

const CARTOES_NO_TITULO = /\((C\d+(?:\s*,\s*C\d+)*)\)/;

function historias(linhas: string[]): (HistoriaDoCartao & { cartoes: string[] })[] {
  const saida: (HistoriaDoCartao & { cartoes: string[] })[] = [];
  linhas.forEach((l, i) => {
    const m = /^###\s+(H[\d.]+)\s+·\s+(.+?)\s*$/.exec(l);
    if (!m) return;
    const partes = m[2].split(" · ");
    const cartoes = (CARTOES_NO_TITULO.exec(m[2])?.[1] ?? "").split(",").map((c) => c.trim()).filter(Boolean);
    let fim = linhas.findIndex((o, k) => k > i && /^#{1,3}\s/.test(o));
    if (fim < 0) fim = linhas.length;
    const corpo = linhas.slice(i + 1, fim);
    const gherkin: string[] = [];
    let dentro = false;
    for (const c of corpo) {
      if (/^```/.test(c.trim())) dentro = !dentro;
      else if (dentro) gherkin.push(c);
    }
    const prosa = corpo.filter((c) => c.trim() && !/^\s*(```|[-*]\s|\||fora do escopo)/i.test(c));
    saida.push({
      id: m[1],
      titulo: limpo(partes[0].replace(CARTOES_NO_TITULO, "")),
      trilha: partes.slice(1).find((p) => /trilha/.test(p))?.trim() ?? "",
      linha: i + 1,
      comoQuero: limpo(prosa.find((c) => !gherkin.includes(c)) ?? ""),
      origem: limpo(corpo.find((c) => /^\s*[-*]\s+origem:/i.test(c))?.replace(/^\s*[-*]\s+origem:/i, "") ?? ""),
      cenarios: gherkin.join("\n").trim(),
      foraDoEscopo: limpo(corpo.find((c) => /^fora do escopo:/i.test(c.trim()))?.replace(/^\s*fora do escopo:/i, "") ?? ""),
      cartoes,
    });
  });
  return saida;
}

/** O cartão por inteiro, ou null quando ele não está na revisão. */
export function detalheDoCartao(mapa: Doc | null, codigo: string): DetalheDoCartao | null {
  const cartao = revisaoDoMapa(mapa).get(codigo);
  if (!mapa || !cartao) return null;
  const linhas = mapa.texto.split("\n");
  const ondas = tabelaDaSecao(linhas, /^(as )?ondas\b/);
  let onda: DetalheDoCartao["onda"] = null;
  if (ondas) {
    const [cO, cEntrega, cEstado] = [/^onda/, /entrega/, /estado/].map((p) => coluna(ondas.cabecalho, p));
    const n = numeroDaOnda(cartao.onda);
    const achada = cO >= 0 && n ? ondas.linhas.find((l) => numeroDaOnda(l.cel[cO] ?? "") === n) : undefined;
    if (achada) {
      const rotulo = [limpo(achada.cel[cO]), cEntrega >= 0 ? limpo(achada.cel[cEntrega] ?? "") : ""].filter(Boolean).join(" · ");
      onda = { rotulo, estado: cEstado >= 0 ? limpo(achada.cel[cEstado] ?? "") : "" };
    }
  }
  const todas = historias(linhas);
  const doCartao = todas.filter((h) => h.cartoes.includes(codigo));
  const cita = new RegExp(`\\b${codigo}\\b`);
  const citadoEm = todas
    .filter((h) => !h.cartoes.includes(codigo) && cita.test(h.foraDoEscopo))
    .map((h) => {
      const linha = linhas.findIndex((l, k) => k >= h.linha && /^fora do escopo:/i.test(l.trim())) + 1;
      return { onde: h.id, texto: h.foraDoEscopo, linha };
    });
  return { cartao, onda, historias: doCartao.map(({ cartoes: _, ...h }) => h), citadoEm };
}

// ---- a conta da onda ----

const quantos = (texto: string, simbolo: string) => [...limpo(texto)].filter((c) => c === simbolo).length;

export interface ContaDaOnda {
  cartoes: string[];
  esforco: number;
  valor: number;
  amor: number;
  problemas: string[];
}

/** A soma da onda e as regras do sequenciador que ela quebra (até 3 cartões, esforço até 5, pelo
 *  menos 4 $ e 4 ♥, no máximo 1 vermelho e nunca 3 amarelos ou vermelhos juntos). */
export function contaDaOnda(revisao: CartaoRevisado[], onda: string): ContaDaOnda {
  const n = numeroDaOnda(onda);
  const daOnda = revisao.filter((c) => numeroDaOnda(c.onda) === n);
  const soma = (f: (c: CartaoRevisado) => number) => daOnda.reduce((t, c) => t + f(c), 0);
  const conta = {
    cartoes: daOnda.map((c) => c.codigo),
    esforco: soma((c) => quantos(c.esforco, "E")),
    valor: soma((c) => quantos(c.valor, "$")),
    amor: soma((c) => quantos(c.amor, "♥")),
  };
  const vermelhos = daOnda.filter((c) => c.cor === "vermelho").length;
  const incertos = vermelhos + daOnda.filter((c) => c.cor === "amarelo").length;
  const problemas = [
    conta.cartoes.length > 3 && `${conta.cartoes.length} cartões, o limite é 3`,
    conta.esforco > 5 && `esforço ${conta.esforco}, o limite é 5`,
    conta.valor < 4 && `${conta.valor} $, o mínimo é 4`,
    conta.amor < 4 && `${conta.amor} ♥, o mínimo é 4`,
    vermelhos > 1 && `${vermelhos} vermelhos, o máximo é 1`,
    incertos >= 3 && `${incertos} amarelos ou vermelhos juntos`,
  ].filter((p): p is string => Boolean(p));
  return { ...conta, problemas };
}

// ---- a edição ----

/** O valor novo na célula, com a crase de volta quando a célula tinha. */
function naCelula(antiga: string, nova: string): string {
  const v = nova.replace(/\|/g, "/").replace(/\s+/g, " ").trim();
  return /^`.*`$/.test(antiga.trim()) && v ? `\`${v}\`` : v;
}

const mesmaAtividade = (cabecalho: string, atividade: string) => {
  const [h, a] = [semAcento(limpo(cabecalho)), semAcento(atividade)];
  return Boolean(h && a) && (h.startsWith(a) || a.startsWith(h));
};

/** A linha da onda no story map: "**Onda 2**", "**A · o MVP** (1)" ou "2 · A teoria". */
function linhaDaOndaNoMapa(rotulo: string, n: string): boolean {
  const r = semAcento(limpo(rotulo));
  const e = n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|\\bonda\\s+)${e}(\\s|$|·)|\\(${e}\\)`).test(r);
}

/** O mapa com o cartão mudado. Devolve o texto novo e o que não deu para fazer. */
export function editarCartao(texto: string, codigo: string, novo: Edicao): { texto: string; avisos: string[] } {
  const linhas = texto.split("\n");
  const avisos: string[] = [];
  const antigo = revisaoDoMapa({ arquivo: "", texto }).get(codigo);
  const revisao = tabelaDaSecao(linhas, SECAO_DA_REVISAO);
  const linha = revisao?.linhas.find((l) => limpo(l.cel[0] ?? "") === codigo);
  if (!antigo || !revisao || !linha) return { texto, avisos: [`O ${codigo} não está na tabela da revisão.`] };

  const campos: [RegExp, string][] = [
    [/atividade/, novo.atividade],
    [/o que e/, novo.oQueE],
    [/^e$/, novo.esforco],
    [/^\$$/, novo.valor],
    [/^♥$/, novo.amor],
    [/confianca/, novo.confianca],
    [/^onda/, novo.onda],
  ];
  const cel = [...linha.cel];
  for (const [padrao, valor] of campos) {
    const c = coluna(revisao.cabecalho, padrao);
    if (c >= 0) cel[c] = naCelula(cel[c] ?? "", valor);
  }
  linhas[linha.i] = linhaDaTabela(cel);

  // O story map: o cartão muda de célula quando a onda ou a atividade mudou.
  const ondaNova = numeroDaOnda(novo.onda);
  const mapa = tabelaDaSecao(linhas, /^(o )?story map/);
  if (mapa && (numeroDaOnda(antigo.onda) !== ondaNova || semAcento(antigo.atividade) !== semAcento(novo.atividade))) {
    const item = new RegExp(`^${codigo}\\b`);
    const onde = mapa.linhas.flatMap((l) => l.cel.map((c, k) => ({ l, k, itens: c.split(" · ").map((x) => x.trim()) }))).find((x) => x.k > 0 && x.itens.some((t) => item.test(t)));
    const destino = mapa.linhas.find((l) => linhaDaOndaNoMapa(l.cel[0] ?? "", ondaNova));
    const k = mapa.cabecalho.findIndex((h, j) => j > 0 && mesmaAtividade(h, novo.atividade));
    if (!onde) {
      avisos.push(`O ${codigo} não está no story map; a tabela do story map ficou como estava.`);
    } else if (!destino || k < 0) {
      avisos.push(`O story map não tem ${!destino ? `a linha da onda ${ondaNova}` : `a atividade ${novo.atividade}`}; o ${codigo} ficou onde estava no story map.`);
    } else if (onde.l !== destino || onde.k !== k) {
      const rotulo = onde.itens.find((t) => item.test(t)) ?? codigo;
      onde.l.cel[onde.k] = onde.itens.filter((t) => t && t !== rotulo).join(" · ");
      destino.cel[k] = [...(destino.cel[k] ?? "").split(" · ").map((t) => t.trim()).filter(Boolean), rotulo].join(" · ");
      linhas[onde.l.i] = linhaDaTabela(onde.l.cel);
      linhas[destino.i] = linhaDaTabela(destino.cel);
    }
  }

  // As ondas: os cartões e as somas das ondas de antes e de depois, refeitos da revisão nova.
  const ondas = tabelaDaSecao(linhas, /^(as )?ondas\b/);
  if (ondas) {
    const todos = [...revisaoDoMapa({ arquivo: "", texto: linhas.join("\n") }).values()];
    const [cO, cC, cE, cV, cA] = [/^onda/, /^cartoes/, /^e$/, /^\$$/, /^♥$/].map((p) => coluna(ondas.cabecalho, p));
    for (const n of new Set([numeroDaOnda(antigo.onda), ondaNova])) {
      const l = cO >= 0 ? ondas.linhas.find((o) => numeroDaOnda(o.cel[cO] ?? "") === n) : undefined;
      if (!l) continue;
      const conta = contaDaOnda(todos, n);
      const numeroOuSimbolo = (c: number, total: number, simbolo: string) => {
        if (c >= 0) l.cel[c] = /^\d+$/.test(limpo(l.cel[c] ?? "")) ? String(total) : naCelula(l.cel[c] ?? "", simbolo.repeat(total));
      };
      if (cC >= 0) l.cel[cC] = conta.cartoes.join(", ");
      numeroOuSimbolo(cE, conta.esforco, "E");
      numeroOuSimbolo(cV, conta.valor, "$");
      numeroOuSimbolo(cA, conta.amor, "♥");
      linhas[l.i] = linhaDaTabela(l.cel);
    }
  }
  return { texto: linhas.join("\n"), avisos };
}

/** A confiança escrita ("amarela, falta teste") em cor e nota, e de volta. */
export function confiancaEmPartes(confianca: string): { cor: "verde" | "amarela" | "vermelha"; nota: string } {
  const cor = corDaConfianca(confianca);
  const nota = limpo(confianca).replace(/^[^,]*,?\s*/, "");
  return { cor: cor === "amarelo" ? "amarela" : cor === "vermelho" ? "vermelha" : "verde", nota };
}
