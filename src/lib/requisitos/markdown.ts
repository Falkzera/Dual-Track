// O pouco de markdown que os documentos do projeto usam: as seções `## `, as subseções
// `### `, as tabelas, as listas e os parágrafos. Nada de biblioteca, porque o formato é o
// dos próprios documentos e o que não se entende é ignorado.

export interface Doc {
  arquivo: string;
  texto: string;
}

export interface Secao {
  titulo: string;
  corpo: string;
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
  for (const linha of texto.split("\n")) {
    const m = titulo.exec(linha);
    if (m) {
      atual = { titulo: limpo(m[1]), corpo: "" };
      saida.push(atual);
    } else if (atual) {
      atual.corpo += `${linha}\n`;
    }
  }
  return saida;
}

/** A primeira seção `## ` cujo título, sem acento, casa com o padrão. */
export function acharSecao(doc: Doc | null, padrao: RegExp): Secao | null {
  if (!doc) return null;
  return secoes(doc.texto).find((s) => padrao.test(semAcento(s.titulo))) ?? null;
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
