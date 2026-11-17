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
const plural = (n: number, palavra: string) => `${n} ${palavra}${n > 1 ? "s" : ""}`;

export interface ContaDaOnda {
  cartoes: string[];
  esforco: number;
  valor: number;
  amor: number;
  /** "verdes", "1 amarela", "2 amarelas e 1 vermelha". */
  confianca: string;
  problemas: string[];
}

/** A soma da onda e as regras do sequenciador que ela quebra (até 3 cartões, esforço até 5, pelo
 *  menos 4 $ e 4 ♥, no máximo 1 vermelho e nunca 3 amarelos ou vermelhos juntos). */
export function contaDaOnda(revisao: CartaoRevisado[], onda: string): ContaDaOnda {
  const n = numeroDaOnda(onda);
  const daOnda = revisao.filter((c) => numeroDaOnda(c.onda) === n);
  const soma = (f: (c: CartaoRevisado) => number) => daOnda.reduce((t, c) => t + f(c), 0);
  const vermelhos = daOnda.filter((c) => c.cor === "vermelho").length;
  const amarelos = daOnda.filter((c) => c.cor === "amarelo").length;
  const incertos = [amarelos && plural(amarelos, "amarela"), vermelhos && plural(vermelhos, "vermelha")].filter(Boolean);
  const conta = {
    cartoes: daOnda.map((c) => c.codigo),
    esforco: soma((c) => quantos(c.esforco, "E")),
    valor: soma((c) => quantos(c.valor, "$")),
    amor: soma((c) => quantos(c.amor, "♥")),
    confianca: incertos.length ? incertos.join(" e ") : daOnda.length ? "verdes" : "",
  };
  const problemas = [
    conta.cartoes.length > 3 && `${conta.cartoes.length} cartões, o limite é 3`,
    conta.esforco > 5 && `esforço ${conta.esforco}, o limite é 5`,
    conta.valor < 4 && `${conta.valor} $, o mínimo é 4`,
    conta.amor < 4 && `${conta.amor} ♥, o mínimo é 4`,
    vermelhos > 1 && `${vermelhos} vermelhos, o máximo é 1`,
    vermelhos + amarelos >= 3 && `${vermelhos + amarelos} amarelos ou vermelhos juntos`,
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

const storyMapDe = (linhas: string[]) => tabelaDaSecao(linhas, /^(o )?story map/);
const itens = (celula: string) => celula.split(" · ").map((t) => t.trim()).filter(Boolean);

/** Onde o cartão está no story map: a linha, a coluna e o texto do item ("C09 som"). */
function noStoryMap(mapa: Tabela, codigo: string) {
  const item = new RegExp(`^${codigo}\\b`);
  for (const l of mapa.linhas)
    for (let k = 1; k < l.cel.length; k++) {
      const rotulo = itens(l.cel[k] ?? "").find((t) => item.test(t));
      if (rotulo) return { l, k, rotulo };
    }
  return null;
}

/** A célula da onda e da atividade, ou o aviso de qual das duas o story map não tem. */
type Celula = { l: { i: number; cel: string[] }; k: number };

function celulaDoStoryMap(mapa: Tabela, onda: string, atividade: string, codigo: string): Celula | { aviso: string } {
  const l = mapa.linhas.find((o) => linhaDaOndaNoMapa(o.cel[0] ?? "", onda));
  const k = mapa.cabecalho.findIndex((h, j) => j > 0 && mesmaAtividade(h, atividade));
  if (l && k >= 0) return { l, k };
  return { aviso: `O story map não tem ${!l ? `a linha da onda ${onda}` : `a atividade ${atividade}`}; o ${codigo} ficou fora dele.` };
}

const tirarItem = (linhas: string[], o: Celula & { rotulo: string }) => {
  o.l.cel[o.k] = itens(o.l.cel[o.k] ?? "").filter((t) => t !== o.rotulo).join(" · ");
  linhas[o.l.i] = linhaDaTabela(o.l.cel);
};
const porItem = (linhas: string[], c: Celula, rotulo: string) => {
  c.l.cel[c.k] = [...itens(c.l.cel[c.k] ?? ""), rotulo].join(" · ");
  linhas[c.l.i] = linhaDaTabela(c.l.cel);
};

/** A confiança da onda no formato que o painel escreve ("verdes", "1 amarela e 1 vermelha"). */
const CONFIANCA_DA_ONDA = /^(verdes|(\d+ (amarelas?|vermelhas?))(,? e \d+ (amarelas?|vermelhas?))?)$/;

/** Os cartões, as somas e a confiança das ondas, refeitos da revisão que está nas linhas. */
function refazerOndas(linhas: string[], numeros: Set<string>, avisos: string[]) {
  const ondas = tabelaDaSecao(linhas, /^(as )?ondas\b/);
  if (!ondas) return;
  const todos = [...revisaoDoMapa({ arquivo: "", texto: linhas.join("\n") }).values()];
  const [cO, cC, cE, cV, cA, cConf] = [/^onda/, /^cartoes/, /^e$/, /^\$$/, /^♥$/, /^confianca/].map((p) => coluna(ondas.cabecalho, p));
  for (const n of numeros) {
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
    if (cConf >= 0) {
      const antiga = limpo(l.cel[cConf] ?? "");
      if (!antiga || CONFIANCA_DA_ONDA.test(semAcento(antiga))) l.cel[cConf] = conta.confianca;
      else if (antiga !== conta.confianca) avisos.push(`A confiança da onda ${n} está escrita de outro jeito ("${antiga}") e ficou como estava.`);
    }
    linhas[l.i] = linhaDaTabela(l.cel);
  }
}

/** Os campos da edição nas colunas da revisão, com a crase da linha de modelo. */
function preencher(cabecalho: string[], cel: string[], modelo: string[], novo: Edicao & { origem?: string }) {
  const campos: [RegExp, string | undefined][] = [
    [/atividade/, novo.atividade],
    [/o que e/, novo.oQueE],
    [/^origem/, novo.origem],
    [/^e$/, novo.esforco],
    [/^\$$/, novo.valor],
    [/^♥$/, novo.amor],
    [/confianca/, novo.confianca],
    [/^onda/, novo.onda],
  ];
  for (const [padrao, valor] of campos) {
    const c = coluna(cabecalho, padrao);
    if (c >= 0 && valor !== undefined) cel[c] = naCelula(modelo[c] ?? "", valor);
  }
  return cel;
}

/** O mapa com o cartão mudado. Devolve o texto novo e o que não deu para fazer. */
export function editarCartao(texto: string, codigo: string, novo: Edicao): { texto: string; avisos: string[] } {
  const linhas = texto.split("\n");
  const avisos: string[] = [];
  const antigo = revisaoDoMapa({ arquivo: "", texto }).get(codigo);
  const revisao = tabelaDaSecao(linhas, SECAO_DA_REVISAO);
  const linha = revisao?.linhas.find((l) => limpo(l.cel[0] ?? "") === codigo);
  if (!antigo || !revisao || !linha) return { texto, avisos: [`O ${codigo} não está na tabela da revisão.`] };
  linhas[linha.i] = linhaDaTabela(preencher(revisao.cabecalho, [...linha.cel], linha.cel, novo));

  // O story map: o cartão muda de célula quando a onda ou a atividade mudou.
  const ondaNova = numeroDaOnda(novo.onda);
  const mapa = storyMapDe(linhas);
  if (mapa && (numeroDaOnda(antigo.onda) !== ondaNova || semAcento(antigo.atividade) !== semAcento(novo.atividade))) {
    const onde = noStoryMap(mapa, codigo);
    const destino = celulaDoStoryMap(mapa, ondaNova, novo.atividade, codigo);
    if (!onde) avisos.push(`O ${codigo} não está no story map; a tabela do story map ficou como estava.`);
    else if ("aviso" in destino) avisos.push(destino.aviso.replace("ficou fora dele", "ficou onde estava no story map"));
    else if (onde.l !== destino.l || onde.k !== destino.k) {
      tirarItem(linhas, onde);
      porItem(linhas, destino, onde.rotulo);
    }
  }
  refazerOndas(linhas, new Set([numeroDaOnda(antigo.onda), ondaNova]), avisos);
  return { texto: linhas.join("\n"), avisos };
}

/** O nome curto do cartão no story map: a primeira frase do que ele é, com a inicial minúscula. */
function rotuloNoStoryMap(codigo: string, oQueE: string): string {
  const nome = limpo(oQueE).split(/\.\s/)[0].replace(/\.$/, "");
  const curto = /^\p{Lu}\p{Ll}/u.test(nome) ? nome[0].toLowerCase() + nome.slice(1) : nome;
  return curto ? `${codigo} ${curto}` : codigo;
}

/** O mapa com um cartão novo, com o número seguinte ao maior da revisão, no fim da tabela. */
export function criarCartao(texto: string, novo: Edicao & { origem: string }): { texto: string; codigo: string; avisos: string[] } {
  const linhas = texto.split("\n");
  const revisao = tabelaDaSecao(linhas, SECAO_DA_REVISAO);
  const ultima = revisao?.linhas.at(-1);
  if (!revisao || !ultima) return { texto, codigo: "", avisos: ["O mapa não tem a tabela da revisão das funcionalidades."] };
  const numeros = revisao.linhas.map((l) => /^C(\d+)$/.exec(limpo(l.cel[0] ?? ""))?.[1]).filter((n): n is string => Boolean(n));
  const maior = Math.max(0, ...numeros.map(Number));
  const codigo = `C${String(maior + 1).padStart(numeros[0]?.length ?? 2, "0")}`;
  const cel = preencher(revisao.cabecalho, revisao.cabecalho.map(() => ""), ultima.cel, novo);
  cel[0] = codigo;
  linhas.splice(ultima.i + 1, 0, linhaDaTabela(cel));

  const avisos: string[] = [];
  const onda = numeroDaOnda(novo.onda);
  const mapa = storyMapDe(linhas);
  const destino: Celula | { aviso: string } = mapa
    ? celulaDoStoryMap(mapa, onda, novo.atividade, codigo)
    : { aviso: `O mapa não tem o story map; o ${codigo} ficou fora dele.` };
  if ("aviso" in destino) avisos.push(destino.aviso);
  else porItem(linhas, destino, rotuloNoStoryMap(codigo, novo.oQueE));
  refazerOndas(linhas, new Set([onda]), avisos);
  return { texto: linhas.join("\n"), codigo, avisos };
}

/** O mapa sem o cartão: sai a linha da revisão, o item do story map e a conta da onda muda.
 *  As citações em histórias e fora do escopo ficam como estão (ver `citacoesDoCartao`). */
export function apagarCartao(texto: string, codigo: string): { texto: string; avisos: string[] } {
  const linhas = texto.split("\n");
  const antigo = revisaoDoMapa({ arquivo: "", texto }).get(codigo);
  const linha = tabelaDaSecao(linhas, SECAO_DA_REVISAO)?.linhas.find((l) => limpo(l.cel[0] ?? "") === codigo);
  if (!antigo || !linha) return { texto, avisos: [`O ${codigo} não está na tabela da revisão.`] };
  linhas.splice(linha.i, 1);
  const mapa = storyMapDe(linhas);
  const onde = mapa && noStoryMap(mapa, codigo);
  if (onde) tirarItem(linhas, onde);
  const avisos: string[] = [];
  refazerOndas(linhas, new Set([numeroDaOnda(antigo.onda)]), avisos);
  return { texto: linhas.join("\n"), avisos };
}

/** As linhas do mapa que citam o cartão fora das três tabelas que o apagar já arruma. */
export function citacoesDoCartao(texto: string, codigo: string): { linha: number; texto: string }[] {
  const linhas = texto.split("\n");
  const tabelas = [tabelaDaSecao(linhas, SECAO_DA_REVISAO), tabelaDaSecao(linhas, /^(as )?ondas\b/), storyMapDe(linhas)];
  const arrumadas = new Set(tabelas.flatMap((t) => t?.linhas.map((l) => l.i) ?? []));
  const cita = new RegExp(`\\b${codigo}\\b`);
  return linhas.flatMap((l, i) => (!arrumadas.has(i) && cita.test(l) ? [{ linha: i + 1, texto: l.trim() }] : []));
}

/** A confiança escrita ("amarela, falta teste") em cor e nota, e de volta. */
export function confiancaEmPartes(confianca: string): { cor: "verde" | "amarela" | "vermelha"; nota: string } {
  const cor = corDaConfianca(confianca);
  const nota = limpo(confianca).replace(/^[^,]*,?\s*/, "");
  return { cor: cor === "amarelo" ? "amarela" : cor === "vermelho" ? "vermelha" : "verde", nota };
}
