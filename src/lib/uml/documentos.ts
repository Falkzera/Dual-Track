// A UML na tela (H17.1 do mapa, UC25): de cada documento que o Rust achou em docs/, o título,
// o tipo, o estado de validação e a versão, lidos do próprio texto, e os grupos e a conta do
// quadro de validação. O estado que não se reconhece nunca vira validado (RNF-04).

import { semAcento } from "../requisitos/markdown";
import { blocosDoMarkdown } from "./markdown";

/** Uma imagem do projeto, relativa à raiz, com a marca que muda quando ela é gerada de novo. */
export interface ImagemDaUml {
  caminho: string;
  marca: string;
}

/** O que o Rust devolve de cada documento: o caminho relativo à raiz, o texto, a imagem de cada
 *  bloco Mermaid (nada no que não tem) e as outras imagens que ele cita. */
export interface DocumentoDaUmlLido {
  caminho: string;
  texto: string;
  diagramas: (ImagemDaUml | null)[];
  outras: ImagemDaUml[];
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
  /** Quantos diagramas não têm imagem. */
  semImagem: number;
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

/** O campo `**Nome:** valor` da linha de cabeçalho (a que começa com `>` ou `**`, fora de
 *  crases), até o próximo ` · ` ou o fim da linha. */
function campo(texto: string, nome: string): string {
  const marca = `**${nome}:**`;
  const linha = texto
    .split("\n")
    .slice(0, 12)
    .find((l) => /^\s*(>|\*\*)/.test(l) && l.includes(marca) && (l.slice(0, l.indexOf(marca)).match(/`/g) ?? []).length % 2 === 0);
  if (!linha) return "";
  return linha.slice(linha.indexOf(marca) + marca.length).split(" · ")[0].trim();
}

/** O estado de validação. Uma parte ainda em validação, ou a validar, deixa o documento todo em
 *  validação; o validado que cita outra versão que não a de agora, ou que segue com outra
 *  frase, fica "outro", com o texto à vista (RNF-04). */
function estadoDe(texto: string, versao: string): EstadoDaUml {
  const t = semAcento(texto);
  if (!t) return "sem estado";
  if (t.startsWith("rascunho")) return "rascunho";
  if (/\bem validac|\ba validar\b|\baguarda/.test(t)) return "em validação";
  if (!t.startsWith("validad")) return "outro";
  const versoes = t.match(/\b\d+\.\d+\b/g) ?? [];
  return t.includes(";") || versoes.some((v) => v !== versao) ? "outro" : "validado";
}

/** A ficha de um caso de uso tem a "Sequência Típica de Eventos" como título, item ou célula de
 *  tabela, e não só a frase no meio de um texto (a mesma regra do Rust). */
const eFicha = (texto: string) => texto.split("\n").some((l) => semAcento(l.replace(/^[\s|*#>-]+/, "")).startsWith("sequencia tipica de eventos"));

/** A primeira palavra do diagrama, depois do cabeçalho `---` e das linhas `%%`. */
function tipoDoDiagrama(bloco: string): string {
  const linhas = bloco.split("\n");
  let i = 0;
  if (linhas[0]?.trim() === "---") {
    i = linhas.findIndex((l, j) => j > 0 && l.trim() === "---") + 1;
    if (i === 0) return "";
  }
  for (; i < linhas.length; i++) {
    const t = linhas[i].trim();
    if (t && !t.startsWith("%%")) return t.split(/\s/)[0];
  }
  return "";
}

/** O tipo pelo conteúdo e pelo título: a ficha pela sequência típica de eventos, o diagrama pela
 *  primeira palavra do Mermaid, e objetos e classes, que o Mermaid desenha igual, pelo título. */
function tipoDe(caminho: string, titulo: string, texto: string, mermaid: string[]): TipoDaUml {
  const t = semAcento(titulo);
  const diagrama = mermaid.length ? tipoDoDiagrama(mermaid[0]) : "";
  if (eFicha(texto)) return "ficha";
  if (diagrama === "sequenceDiagram") return "sequência";
  if (t.includes("caso de uso") || t.includes("casos de uso") || (/^(flowchart|graph)$/.test(diagrama) && texto.includes("«ator»"))) return "casos de uso";
  if (t.includes("objeto")) return "objetos";
  if (diagrama === "classDiagram") return "classes";
  if (t.includes("sequencia")) return "sequência";
  if (t.includes("classe")) return "classes";
  if (/^C4|^erDiagram$/.test(diagrama) || caminho.includes("/arquitetura/")) return "arquitetura";
  return "outros";
}

export function documentoNaTela(d: DocumentoDaUmlLido): DocumentoNaTela {
  const doArquivo = (d.caminho.split("/").pop() ?? d.caminho).replace(/\.md$/i, "");
  const titulo = d.texto.split("\n").find((l) => l.startsWith("# "))?.slice(2).trim() || doArquivo;
  const mermaid = blocosDoMarkdown(d.texto).flatMap((b) => (b.tipo === "codigo" && b.linguagem === "mermaid" ? [b.texto] : []));
  const estadoTexto = campo(d.texto, "Estado");
  const versao = campo(d.texto, "Versão");
  return {
    ...d,
    titulo,
    tipo: tipoDe(d.caminho, titulo, d.texto, mermaid),
    estado: estadoDe(estadoTexto, versao),
    estadoTexto,
    versao,
    mermaid,
    semImagem: d.diagramas.filter((i) => i === null).length,
  };
}

/** As imagens na ordem da tela: a de cada diagrama e depois as outras que o documento cita. */
export const imagensDoDocumento = (d: DocumentoDaUmlLido): ImagemDaUml[] => [...d.diagramas.filter((i): i is ImagemDaUml => i !== null), ...d.outras];

/** O rótulo da lista para o documento com diagrama sem imagem. */
export function rotuloSemImagem(d: DocumentoNaTela): string {
  if (!d.semImagem) return "";
  return d.diagramas.length === 1 ? "sem imagem" : `${d.semImagem} de ${d.diagramas.length} sem imagem`;
}

const ordinais = (ns: number[]) => {
  const os = ns.map((n) => `o ${n}º`);
  return os.length === 1 ? os[0] : `${os.slice(0, -1).join(", ")} e ${os[os.length - 1]}`;
};

/** O aviso do documento aberto, quando algum diagrama não tem imagem (C55). */
export function avisoDeImagem(d: DocumentoNaTela): string {
  if (!d.semImagem) return "";
  const n = d.diagramas.length;
  const faltam = d.diagramas.flatMap((i, k) => (i === null ? [k + 1] : []));
  const qual =
    n === 1 ? "deste diagrama" : faltam.length === n ? `destes ${n} diagramas` : `de ${faltam.length} dos ${n} diagramas (${ordinais(faltam)})`;
  const deles = faltam.length === 1 ? "dele" : "deles";
  return `O projeto não gerou a imagem ${qual}, e o painel ainda não desenha o Mermaid. O texto ${deles} está abaixo, aberto.`;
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
