// A UML na tela (H17.1 do mapa, UC25): de cada documento que o Rust achou em docs/, o título,
// o tipo, o estado de validação e a versão, lidos do próprio texto, e os grupos e a conta do
// quadro de validação. O estado que não se reconhece nunca vira validado (RNF-04).

import { semAcento } from "../requisitos/markdown";

/** O que o Rust devolve de cada documento: o caminho relativo à raiz, o texto e as imagens. */
export interface DocumentoDaUmlLido {
  caminho: string;
  texto: string;
  imagens: string[];
}

export type TipoDaUml = "casos de uso" | "ficha" | "classes" | "objetos" | "sequência" | "arquitetura" | "outros";
export type EstadoDaUml = "validado" | "em validação" | "rascunho" | "outro" | "sem estado";

export interface DocumentoNaTela extends DocumentoDaUmlLido {
  titulo: string;
  tipo: TipoDaUml;
  estado: EstadoDaUml;
  /** O texto da linha de estado, como o documento escreve. */
  estadoTexto: string;
  versao: string;
  /** O texto de cada bloco Mermaid, na ordem. */
  mermaid: string[];
}

const GRUPOS: [TipoDaUml, string][] = [
  ["casos de uso", "Casos de uso"],
  ["ficha", "Fichas"],
  ["classes", "Classes"],
  ["objetos", "Objetos"],
  ["sequência", "Sequência"],
  ["arquitetura", "Arquitetura"],
  ["outros", "Outros"],
];

/** O campo `**Nome:** valor` da linha de cabeçalho, até o próximo ` · ` ou o fim da linha. */
function campo(texto: string, nome: string): string {
  const marca = `**${nome}:**`;
  const linha = texto.split("\n").slice(0, 12).find((l) => l.includes(marca));
  if (!linha) return "";
  return linha.slice(linha.indexOf(marca) + marca.length).split(" · ")[0].trim();
}

function estadoDe(texto: string): EstadoDaUml {
  const t = semAcento(texto);
  if (!t) return "sem estado";
  if (t.startsWith("rascunho")) return "rascunho";
  // Uma parte ainda em validação deixa o documento todo em validação, mesmo com outra validada.
  if (/\bem validac/.test(t)) return "em validação";
  if (t.startsWith("validad")) return "validado";
  return "outro";
}

function blocosMermaid(texto: string): string[] {
  const blocos: string[] = [];
  let atual: string[] | null = null;
  for (const linha of texto.split("\n")) {
    if (atual === null && linha.trim().startsWith("```mermaid")) atual = [];
    else if (atual !== null && linha.trim().startsWith("```")) {
      blocos.push(atual.join("\n").trim());
      atual = null;
    } else atual?.push(linha);
  }
  return blocos;
}

/** O tipo pelo conteúdo e pelo título: a ficha pela sequência típica de eventos, o diagrama pela
 *  primeira palavra do Mermaid, e objetos e classes, que o Mermaid desenha igual, pelo título. */
function tipoDe(caminho: string, titulo: string, texto: string, mermaid: string[]): TipoDaUml {
  const t = semAcento(titulo);
  const diagrama = mermaid[0]?.split(/\s/)[0] ?? "";
  if (semAcento(texto).includes("sequencia tipica de eventos")) return "ficha";
  if (diagrama === "sequenceDiagram") return "sequência";
  if (t.includes("objeto")) return "objetos";
  if (diagrama === "classDiagram") return "classes";
  if (t.includes("caso de uso") || t.includes("casos de uso") || (/^(flowchart|graph)$/.test(diagrama) && texto.includes("«ator»"))) return "casos de uso";
  if (t.includes("sequencia")) return "sequência";
  if (t.includes("classe")) return "classes";
  if (/^C4|^erDiagram$/.test(diagrama) || caminho.includes("/arquitetura/")) return "arquitetura";
  return "outros";
}

export function documentoNaTela(d: DocumentoDaUmlLido): DocumentoNaTela {
  const doArquivo = (d.caminho.split("/").pop() ?? d.caminho).replace(/\.md$/i, "");
  const titulo = d.texto.split("\n").find((l) => l.startsWith("# "))?.slice(2).trim() || doArquivo;
  const mermaid = blocosMermaid(d.texto);
  const estadoTexto = campo(d.texto, "Estado");
  return {
    ...d,
    titulo,
    tipo: tipoDe(d.caminho, titulo, d.texto, mermaid),
    estado: estadoDe(estadoTexto),
    estadoTexto,
    versao: campo(d.texto, "Versão"),
    mermaid,
  };
}

/** Os documentos por tipo, na ordem dos grupos, só os grupos com documento. */
export function gruposDaUml(documentos: DocumentoNaTela[]): { rotulo: string; documentos: DocumentoNaTela[] }[] {
  return GRUPOS.map(([tipo, rotulo]) => ({ rotulo, documentos: documentos.filter((d) => d.tipo === tipo) })).filter((g) => g.documentos.length);
}

/** Quantos documentos estão em cada estado de validação. */
export function quadroDeValidacao(documentos: DocumentoNaTela[]): Record<EstadoDaUml, number> {
  const conta: Record<EstadoDaUml, number> = { validado: 0, "em validação": 0, rascunho: 0, outro: 0, "sem estado": 0 };
  for (const d of documentos) conta[d.estado] += 1;
  return conta;
}
