// O Markdown dos documentos da UML, para a tela montar a ficha legível (H17.1, UC25) sem HTML
// de fora: os blocos (título, parágrafo, lista, tabela, código, citação, régua) e, dentro de
// cada linha, os pedaços (texto, negrito, código, link). O que não se reconhece vira texto.

export type Bloco =
  | { tipo: "titulo"; nivel: number; texto: string }
  | { tipo: "paragrafo"; texto: string }
  | { tipo: "citacao"; texto: string }
  | { tipo: "lista"; ordenada: boolean; itens: string[] }
  | { tipo: "tabela"; cabecalho: string[]; linhas: string[][] }
  | { tipo: "codigo"; linguagem: string; texto: string }
  | { tipo: "regua" };

export type Pedaco =
  | { tipo: "texto"; texto: string }
  | { tipo: "negrito"; texto: string }
  | { tipo: "codigo"; texto: string }
  | { tipo: "link"; texto: string; alvo: string };

const TITULO = /^(#{1,6})\s+(.*)$/;
const ITEM = /^\s*([-*+]|\d+[.)])\s+(.*)$/;
const REGUA = /^\s*(-{3,}|\*{3,}|_{3,})\s*$/;

function celulas(linha: string): string[] {
  return linha
    .trim()
    .replace(/^\|/, "")
    .replace(/(?<!\\)\|$/, "")
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, "|"));
}

const comecaBloco = (linha: string) =>
  linha.trim().startsWith("```") || TITULO.test(linha) || linha.startsWith(">") || linha.trim().startsWith("|") || REGUA.test(linha) || ITEM.test(linha);

export function blocosDoMarkdown(texto: string): Bloco[] {
  const linhas = texto.replace(/\r\n/g, "\n").split("\n");
  const blocos: Bloco[] = [];
  let i = 0;
  while (i < linhas.length) {
    const linha = linhas[i];
    const t = linha.trim();
    if (!t) {
      i++;
    } else if (t.startsWith("```")) {
      const corpo: string[] = [];
      for (i++; i < linhas.length && !linhas[i].trim().startsWith("```"); i++) corpo.push(linhas[i]);
      blocos.push({ tipo: "codigo", linguagem: t.slice(3).trim(), texto: corpo.join("\n") });
      i++;
    } else if (TITULO.test(linha)) {
      const [, marcas, titulo] = linha.match(TITULO)!;
      blocos.push({ tipo: "titulo", nivel: marcas.length, texto: titulo.trim() });
      i++;
    } else if (REGUA.test(linha)) {
      blocos.push({ tipo: "regua" });
      i++;
    } else if (linha.startsWith(">")) {
      const partes: string[] = [];
      for (; i < linhas.length && linhas[i].startsWith(">"); i++) partes.push(linhas[i].replace(/^>\s?/, "").trim());
      blocos.push({ tipo: "citacao", texto: partes.filter(Boolean).join(" ") });
    } else if (t.startsWith("|")) {
      const tabela: string[][] = [];
      for (; i < linhas.length && linhas[i].trim().startsWith("|"); i++) {
        const linhaDaTabela = celulas(linhas[i]);
        if (!linhaDaTabela.every((c) => /^:?-{3,}:?$/.test(c))) tabela.push(linhaDaTabela);
      }
      blocos.push({ tipo: "tabela", cabecalho: tabela[0] ?? [], linhas: tabela.slice(1) });
    } else if (ITEM.test(linha)) {
      const ordenada = /^\s*\d/.test(linha);
      const itens: string[] = [];
      for (; i < linhas.length && ITEM.test(linhas[i]) && /^\s*\d/.test(linhas[i]) === ordenada; i++) itens.push(linhas[i].match(ITEM)![2].trim());
      blocos.push({ tipo: "lista", ordenada, itens });
    } else {
      const partes: string[] = [];
      for (; i < linhas.length && linhas[i].trim() && (partes.length === 0 || !comecaBloco(linhas[i])); i++) partes.push(linhas[i].trim());
      blocos.push({ tipo: "paragrafo", texto: partes.join(" ") });
    }
  }
  return blocos;
}

const MARCAS = /\*\*(.+?)\*\*|`([^`]+)`|!?\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

export function pedacosDaLinha(linha: string): Pedaco[] {
  const texto = linha.replace(/<br\s*\/?>/gi, " ");
  const pedacos: Pedaco[] = [];
  let desde = 0;
  for (const m of texto.matchAll(MARCAS)) {
    if (m.index > desde) pedacos.push({ tipo: "texto", texto: texto.slice(desde, m.index) });
    if (m[1] !== undefined) pedacos.push({ tipo: "negrito", texto: m[1] });
    else if (m[2] !== undefined) pedacos.push({ tipo: "codigo", texto: m[2] });
    else pedacos.push({ tipo: "link", texto: m[3], alvo: m[4] });
    desde = m.index + m[0].length;
  }
  if (desde < texto.length) pedacos.push({ tipo: "texto", texto: texto.slice(desde) });
  return pedacos;
}

/** O caminho de um link relativo, a partir da pasta do documento, sem sair da raiz. */
export function caminhoDoLink(documento: string, alvo: string): string | null {
  if (alvo.includes(":")) return null;
  const partes = alvo.startsWith("/") ? [] : documento.split("/").slice(0, -1);
  for (const parte of alvo.split("#")[0].split("/")) {
    if (parte === "..") {
      if (!partes.length) return null;
      partes.pop();
    } else if (parte && parte !== ".") partes.push(decodeURIComponent(parte));
  }
  return partes.length ? partes.join("/") : null;
}
