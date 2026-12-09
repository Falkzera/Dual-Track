// As referências entre os documentos: a fonte "Briefing; F1b" de uma certeza, a origem "O3, F19"
// de um cartão. O índice acha onde cada id está definido (a fala em negrito, a linha de tabela
// com o rótulo na frente, o título com o id na frente) e acha a seção pelo nome. O que não está
// escrito não é achado: a tela mostra como não encontrado.

import { limpo, semAcento, type Doc } from "./markdown";

export interface Definicao {
  id: string;
  arquivo: string;
  /** A linha no arquivo, a partir de 1. */
  linha: number;
  /** O título da seção em que a definição está (ou o da própria seção). */
  secao: string;
  trecho: string;
}

export interface Indice {
  porId: Map<string, Definicao[]>;
  secoes: Definicao[];
}

const ID = /\b[A-Z]{1,4}-?\d+(?:\.\d+)?[a-z]?\b/g;
const SO_ID = /^[A-Z]{1,4}-?\d+(?:\.\d+)?[a-z]?$/;
const TRECHO_MAXIMO = 1500;

function cortado(texto: string): string {
  const t = texto.trim();
  return t.length > TRECHO_MAXIMO ? `${t.slice(0, TRECHO_MAXIMO).trimEnd()}...` : t;
}

function celulas(linha: string): string[] {
  return linha.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
}

/** O corpo de uma seção para ler na tela: a linha de tabela vira "Contexto: o texto", sem o
 *  cabeçalho e o separador, e o bloco de código fica como está. */
function legivel(corpo: string): string {
  let codigo = false;
  let tabela = false;
  const saida: string[] = [];
  for (const l of corpo.split("\n")) {
    const t = l.trim();
    if (t.startsWith("```")) codigo = !codigo;
    if (codigo || t.startsWith("```")) {
      saida.push(l);
      continue;
    }
    if (!t.startsWith("|")) {
      tabela = false;
      saida.push(limpo(t));
      continue;
    }
    const cel = celulas(t).map(limpo);
    if (!tabela || cel.every((c) => /^:?-{3,}:?$/.test(c))) {
      tabela = true;
      continue;
    }
    saida.push(cel.length === 2 ? `${cel[0]}: ${cel[1]}` : cel.filter(Boolean).join(" · "));
  }
  return saida.join("\n").replace(/\n{3,}/g, "\n\n");
}

/** Os documentos em que as referências se definem: o produto, o discovery, o mapa e os ADRs. */
export function documentosDasReferencias(d: { produto: Doc | null; mapa: Doc | null; discovery: Doc | null; adrs: Doc[] }): (Doc | null)[] {
  return [d.produto, d.discovery, d.mapa, ...d.adrs];
}

/** Onde cada id e cada seção estão nos documentos. */
export function indiceDeReferencias(docs: (Doc | null)[]): Indice {
  const porId = new Map<string, Definicao[]>();
  const secoes: Definicao[] = [];
  const guardar = (d: Definicao) => porId.set(d.id, [...(porId.get(d.id) ?? []), d]);

  for (const doc of docs) {
    if (!doc) continue;
    const linhas = doc.texto.split("\n");
    const titulos = linhas.flatMap((l, i) => {
      const m = /^(#{1,6})\s+(.+?)\s*$/.exec(l);
      return m ? [{ i, nivel: m[1].length, titulo: limpo(m[2]) }] : [];
    });
    titulos.forEach((t, n) => {
      const fim = titulos.slice(n + 1).find((o) => o.nivel <= t.nivel)?.i ?? linhas.length;
      const corpo = linhas.slice(t.i + 1, fim).join("\n");
      const def = { id: t.titulo, arquivo: doc.arquivo, linha: t.i + 1, secao: t.titulo, trecho: cortado(legivel(corpo)) };
      secoes.push(def);
      const id = t.titulo.split(" · ")[0];
      if (SO_ID.test(id)) guardar({ ...def, id });
    });

    let secao = "";
    let cabecalho: string[] | null = null;
    linhas.forEach((l, i) => {
      const titulo = titulos.find((t) => t.i === i);
      if (titulo) secao = titulo.titulo;
      const t = l.trim();
      if (!t.startsWith("|")) cabecalho = null;
      const negrito = /^[-*]\s+\*\*([^*]+)\*\*\s*(.*)$/.exec(t);
      if (negrito && SO_ID.test(negrito[1].trim())) {
        guardar({ id: negrito[1].trim(), arquivo: doc.arquivo, linha: i + 1, secao, trecho: limpo(negrito[2]) });
        return;
      }
      if (!t.startsWith("|")) return;
      const cel = celulas(t);
      if (cel.every((c) => /^:?-{3,}:?$/.test(c))) return;
      if (!cabecalho) {
        cabecalho = cel;
        return;
      }
      const id = limpo(cel[0] ?? "");
      if (!SO_ID.test(id)) return;
      const cab = cabecalho;
      const resto = cel
        .slice(2)
        .map((c, k) => (limpo(c) ? `${limpo(cab[k + 2] ?? "")}: ${limpo(c)}` : ""))
        .filter(Boolean);
      guardar({ id, arquivo: doc.arquivo, linha: i + 1, secao, trecho: [limpo(cel[1] ?? ""), ...resto].join("\n") });
    });
  }
  return { porId, secoes };
}

/** As definições de uma referência: pelo id, ou a seção cujo título começa pelo nome. */
export function acharReferencia(indice: Indice, ref: string): Definicao[] {
  const r = ref.trim();
  if (SO_ID.test(r)) return indice.porId.get(r) ?? [];
  const nome = semAcento(r);
  return indice.secoes.filter((s) => {
    const titulo = semAcento(s.secao);
    return titulo.startsWith(nome) && !/\p{L}/u.test(titulo[nome.length] ?? "");
  });
}

/** As referências de uma fonte ou origem ("Briefing; F1b", "O3, F19", "PR4 · RNF-03"): os ids e,
 *  quando o pedaço é uma palavra só, o nome da seção. */
export function referenciasDoTexto(texto: string): string[] {
  return texto.split(/[;,·]/).flatMap((pedaco) => {
    const ids = pedaco.match(ID);
    if (ids) return ids;
    const p = pedaco.trim();
    return /^\p{Lu}\p{L}{3,}$/u.test(p) ? [p] : [];
  });
}

export interface Pedaco {
  texto: string;
  ref?: string;
}

const NOME = /(?<=^|[;,·:]\s*)\p{Lu}\p{L}{3,}(?=\s*(?:[;,·]|$))/gmu;

/** O texto em pedaços, com os ids e os nomes de seção que existem marcados como referência. */
export function pedacosComReferencias(texto: string, indice: Indice): Pedaco[] {
  const achados = [
    ...[...texto.matchAll(ID)],
    ...[...texto.matchAll(NOME)].filter((m) => acharReferencia(indice, m[0]).length > 0),
  ].sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  const saida: Pedaco[] = [];
  let pos = 0;
  for (const m of achados) {
    const i = m.index ?? 0;
    if (i < pos) continue;
    if (i > pos) saida.push({ texto: texto.slice(pos, i) });
    saida.push({ texto: m[0], ref: m[0] });
    pos = i + m[0].length;
  }
  if (pos < texto.length) saida.push({ texto: texto.slice(pos) });
  return saida;
}
