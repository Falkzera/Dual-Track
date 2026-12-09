// O pouco de markdown que os documentos do projeto usam: as seções `## `, as subseções
// `### `, as partes em negrito, as tabelas, as listas e os parágrafos. Nada de biblioteca,
// porque o formato é o dos próprios documentos e o que não se entende é ignorado.

export interface Doc {
  arquivo: string;
  texto: string;
}

export interface Secao {
  titulo: string;
  corpo: string;
  /** A linha do título no texto lido, contada de 1. */
  linha?: number;
  /** A parte foi achada pelo negrito no começo de um parágrafo, e não por um título. */
  negrito?: boolean;
}

/** Minúsculas e sem acento, para achar a seção pelo título. */
export function semAcento(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** Tira o negrito, o código e os espaços repetidos. */
export function limpo(texto: string): string {
  return texto
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** Divide o texto pelos títulos de um nível (`## ` ou `### `). O que vem antes do primeiro fica de fora. */
export function secoes(texto: string, nivel = 2): Secao[] {
  const titulo = new RegExp(`^#{${nivel}}\\s+(.+?)\\s*$`);
  const saida: Secao[] = [];
  let atual: Secao | null = null;
  texto.split("\n").forEach((linha, i) => {
    const m = titulo.exec(linha);
    if (m) {
      atual = { titulo: limpo(m[1]), corpo: "", linha: i + 1 };
      saida.push(atual);
    } else if (atual) {
      atual.corpo += `${linha}\n`;
    }
  });
  return saida;
}

// `**Visão.** Para quem…`, `**Job stories**` ou `**Regras:**`: o negrito abre o parágrafo e
// termina em ponto ou dois-pontos, ou fica sozinho na linha.
const ROTULO = /^\*\*([^*]+?)([.:])?\*\*([.:])?(?:\s+(.*))?$/;
const TITULO = /^#{1,6}\s/;

/** As partes em negrito (RN-24): o parágrafo que começa por um rótulo em negrito. A parte vai
 *  até o próximo título ou a próxima parte; o negrito no meio da frase, num item de lista ou
 *  num bloco de código não abre parte. */
export function partesEmNegrito(texto: string): Secao[] {
  const saida: Secao[] = [];
  let atual: Secao | null = null;
  let aposBranco = true;
  let emCodigo = false;
  texto.split("\n").forEach((linha, i) => {
    const t = linha.trim();
    if (t.startsWith("```")) emCodigo = !emCodigo;
    const m = !emCodigo && aposBranco ? ROTULO.exec(t) : null;
    if (m && (!m[4] || m[2] || m[3])) {
      atual = { titulo: limpo(m[1]), corpo: m[4] ? `${m[4]}\n` : "", linha: i + 1, negrito: true };
      saida.push(atual);
    } else if (!emCodigo && TITULO.test(t)) {
      atual = null;
    } else if (atual) {
      atual.corpo += `${linha}\n`;
    }
    aposBranco = t === "" || TITULO.test(t);
  });
  return saida;
}

/** A primeira seção `## ` cujo título, sem acento, casa com o padrão. */
export function acharSecao(doc: Doc | null, padrao: RegExp): Secao | null {
  if (!doc) return null;
  return secoes(doc.texto).find((s) => padrao.test(semAcento(s.titulo))) ?? null;
}

/** Uma parte do método (RN-24): a seção `## ` pelo título e, sem ela, a parte em negrito. */
export function acharParte(doc: Doc | null, padrao: RegExp): Secao | null {
  if (!doc) return null;
  return acharSecao(doc, padrao) ?? partesEmNegrito(doc.texto).find((p) => padrao.test(semAcento(p.titulo))) ?? null;
}

/** As tabelas do documento cuja primeira coluna do cabeçalho casa com o padrão, juntas numa
 *  seção com o título dado; para as que não têm seção própria (RN-24). Null quando não há. */
export function secaoDasTabelas(doc: Doc | null, titulo: string, primeiraColuna: RegExp): Secao | null {
  if (!doc) return null;
  const blocos: string[] = [];
  let linha: number | undefined;
  let atual: string[] = [];
  let inicio = 0;
  let emCodigo = false;
  const fechar = () => {
    const cabecalho = atual[0]?.trim().replace(/^\|/, "").split("|")[0] ?? "";
    if (atual.length && primeiraColuna.test(semAcento(limpo(cabecalho)))) {
      blocos.push(atual.join("\n"));
      linha ??= inicio + 1;
    }
    atual = [];
  };
  doc.texto.split("\n").forEach((l, i) => {
    if (l.trim().startsWith("```")) emCodigo = !emCodigo;
    if (emCodigo || !l.trim().startsWith("|")) return fechar();
    if (!atual.length) inicio = i;
    atual.push(l);
  });
  fechar();
  return blocos.length ? { titulo, corpo: `${blocos.join("\n\n")}\n`, linha } : null;
}

/** A coluna só de numeração, "#" ou "ID" no cabeçalho, que a leitura por coluna pula. */
export function ehColunaDeNumero(titulo: string): boolean {
  return /^(#|id)$/.test(semAcento(limpo(titulo)));
}

/** A primeira coluna é a do rótulo, e a tabela vira um cartão por linha, quando o cabeçalho
 *  dela está vazio, ou quando é "#" ou "ID" e traz códigos (C1, OP1, F01, RN-01). Com só números
 *  ("1", "1."), traços ou nada nessa coluna, ela é só numeração, e a tabela se lê por coluna. */
export function temColunaDeRotulo(tabela: string[][]): boolean {
  const [cabecalho, ...linhas] = tabela;
  if (!cabecalho || cabecalho.length < 2) return false;
  if (!limpo(cabecalho[0] ?? "")) return true;
  return ehColunaDeNumero(cabecalho[0]) && !linhas.every((l) => /^(\d+\.?|[-—–])?$/.test(limpo(l[0] ?? "")));
}

/** As tabelas do corpo, cada uma como linhas de células; a primeira linha é o cabeçalho. */
export function tabelas(corpo: string): string[][][] {
  const saida: string[][][] = [];
  let atual: string[][] | null = null;
  for (const linha of corpo.split("\n")) {
    const t = linha.trim();
    if (!t.startsWith("|")) {
      atual = null;
      continue;
    }
    const celulas = t.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
    if (celulas.every((c) => /^:?-{3,}:?$/.test(c))) continue;
    if (!atual) {
      atual = [];
      saida.push(atual);
    }
    atual.push(celulas);
  }
  return saida;
}

/** Os itens de uma célula, separados por " · ". */
export function itensDaCelula(celula: string): string[] {
  return celula.split(" · ").map(limpo).filter(Boolean);
}

/** Divide uma lista escrita em texto pelas vírgulas que estão fora de parênteses. */
export function porVirgula(texto: string): string[] {
  const partes: string[] = [];
  let profundidade = 0;
  let atual = "";
  for (const c of texto) {
    if (c === "(") profundidade++;
    if (c === ")") profundidade = Math.max(0, profundidade - 1);
    if (c === "," && profundidade === 0) {
      partes.push(atual);
      atual = "";
    } else {
      atual += c;
    }
  }
  partes.push(atual);
  return partes.map(limpo).filter(Boolean);
}

/** Os parágrafos e os itens de lista, na ordem do texto. Tabelas e títulos ficam de fora. */
export function textosEmOrdem(corpo: string): string[] {
  const saida: string[] = [];
  let paragrafo: string[] = [];
  const fechar = () => {
    if (paragrafo.length) saida.push(limpo(paragrafo.join(" ")));
    paragrafo = [];
  };
  for (const linha of corpo.split("\n")) {
    const t = linha.trim();
    const item = /^(?:[-*]|\d+\.)\s+(.+)$/.exec(t);
    if (!t || t.startsWith("|") || t.startsWith("#") || t.startsWith("```")) {
      fechar();
    } else if (item) {
      fechar();
      saida.push(limpo(item[1]));
    } else {
      paragrafo.push(t);
    }
  }
  fechar();
  return saida.filter(Boolean);
}
