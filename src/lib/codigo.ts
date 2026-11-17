// As cores do código na aba Código. O Shiki colore com as gramáticas do VS Code e o tema Dracula
// do VS Code, trocando as cores do Dracula pelas da variante escolhida. No tema claro vale o
// Alucard, o Dracula claro, qualquer que seja a variante do escuro.

import type { BundledLanguage, ThemedToken } from "shiki";
import type { CodeViewMode } from "../services/tauriBridge";

export type VarianteDoCodigo = "van-helsing" | "classic" | "blade" | "morbius" | "alucard";

export interface Paleta {
  nome: string;
  bg: string;
  headerBg: string;
  gutterBg: string;
  border: string;
  fg: string;
  comment: string;
  keyword: string;
  cyan: string;
  green: string;
  yellow: string;
  purple: string;
  orange: string;
  red: string;
  lineNum: string;
  selection: string;
}

export const PALETAS: Record<VarianteDoCodigo, Paleta> = {
  "van-helsing": {
    nome: "Van Helsing",
    bg: "#0b0d12",
    headerBg: "#11141c",
    gutterBg: "#0e1017",
    border: "#1f2433",
    fg: "#f8f8f2",
    comment: "#7082b6",
    keyword: "#ff80bf",
    cyan: "#80ffea",
    green: "#8aff80",
    yellow: "#ffff80",
    purple: "#9580ff",
    orange: "#ffca80",
    red: "#ff5555",
    lineNum: "#4b5678",
    selection: "#252b3d",
  },
  classic: {
    nome: "Classic",
    bg: "#282a36",
    headerBg: "#21222c",
    gutterBg: "#242631",
    border: "#44475a",
    fg: "#f8f8f2",
    comment: "#6272a4",
    keyword: "#ff79c6",
    cyan: "#8be9fd",
    green: "#50fa7b",
    yellow: "#f1fa8c",
    purple: "#bd93f9",
    orange: "#ffb86c",
    red: "#ff5555",
    lineNum: "#6272a4",
    selection: "#44475a",
  },
  blade: {
    nome: "Blade",
    bg: "#10161c",
    headerBg: "#151d24",
    gutterBg: "#121920",
    border: "#22303c",
    fg: "#f8f8f2",
    comment: "#638296",
    keyword: "#ff80bf",
    cyan: "#70f5e2",
    green: "#68fa9b",
    yellow: "#f1fa8c",
    purple: "#a68cff",
    orange: "#ffb86c",
    red: "#ff5555",
    lineNum: "#466073",
    selection: "#1e2b36",
  },
  morbius: {
    nome: "Morbius",
    bg: "#161019",
    headerBg: "#1e1522",
    gutterBg: "#19121c",
    border: "#322338",
    fg: "#f8f8f2",
    comment: "#8b6f9c",
    keyword: "#ff79c6",
    cyan: "#8be9fd",
    green: "#50fa7b",
    yellow: "#f1fa8c",
    purple: "#c792ea",
    orange: "#ffb86c",
    red: "#ff5555",
    lineNum: "#654d73",
    selection: "#2c1e33",
  },
  alucard: {
    nome: "Alucard (claro)",
    bg: "#fffbeb",
    headerBg: "#f5efe0",
    gutterBg: "#f9f4e6",
    border: "#e2dbc7",
    fg: "#1f1f1f",
    comment: "#6c664b",
    keyword: "#a3144d",
    cyan: "#036a96",
    green: "#14710a",
    yellow: "#846e15",
    purple: "#644ac9",
    orange: "#a34d14",
    red: "#cb3a2a",
    lineNum: "#968e70",
    selection: "#e8e1cc",
  },
};

/** No tema claro, o Alucard; no escuro, a variante escolhida (o Alucard escolhido vira a padrão). */
export function varianteNaTela(escolhida: VarianteDoCodigo, tema: "claro" | "escuro"): VarianteDoCodigo {
  if (tema === "claro") return "alucard";
  return escolhida === "alucard" ? "van-helsing" : escolhida;
}

const LINGUAGEM_DA_EXTENSAO: Record<string, string> = { mjs: "js", cjs: "js", mts: "ts", cts: "ts", jsonl: "json", lock: "toml" };

/** O diff e o commit são diff; o resto vai pela extensão, e o que o Shiki não conhece fica sem cor. */
export function linguagemDoArquivo(caminho: string, modo: CodeViewMode): string {
  if (modo === "diff" || caminho.startsWith("commit:")) return "diff";
  const nome = caminho.split("/").pop() ?? "";
  const ext = nome.includes(".") ? nome.split(".").pop()!.toLowerCase() : nome.toLowerCase();
  return LINGUAGEM_DA_EXTENSAO[ext] ?? ext;
}

/** O tema Dracula do VS Code com as cores da variante no lugar das do Dracula Classic. */
async function temaDaVariante(variante: VarianteDoCodigo) {
  const { default: dracula } = await import("shiki/themes/dracula.mjs");
  const de = PALETAS.classic;
  const para = PALETAS[variante];
  const chaves = ["bg", "fg", "comment", "keyword", "cyan", "green", "yellow", "purple", "orange", "red", "selection"] as const;
  // Duas cores do tema são quase o amarelo e o ciano: as aspas das strings e as da chave do JSON.
  const pares: [string, string][] = [...chaves.map((k) => [de[k], para[k]] as [string, string]), ["#e9f284", para.yellow], ["#8be9fe", para.cyan]];
  let texto = JSON.stringify(dracula);
  for (const [velha, nova] of pares) texto = texto.replace(new RegExp(velha, "gi"), nova);
  return { ...JSON.parse(texto), name: `dracula-${variante}`, type: variante === "alucard" ? "light" : "dark" };
}

// ponytail: um destacador só, com as linguagens e os temas carregados conforme aparecem. O Shiki
// mesmo só carrega quando a aba Código colore o primeiro arquivo.
let destacador: ReturnType<typeof import("shiki").createHighlighter> | null = null;

async function criarDestacador() {
  const [{ createHighlighter }, { createJavaScriptRegexEngine }] = await Promise.all([import("shiki"), import("shiki/engine/javascript")]);
  return createHighlighter({ themes: [], langs: [], engine: createJavaScriptRegexEngine() });
}

/** As linhas do código em pedaços com a cor de cada um. */
export async function colorir(codigo: string, linguagem: string, variante: VarianteDoCodigo): Promise<ThemedToken[][]> {
  destacador ??= criarDestacador();
  const d = await destacador;
  const tema = `dracula-${variante}`;
  if (!d.getLoadedThemes().includes(tema)) await d.loadTheme(await temaDaVariante(variante));
  let lang = "text" as BundledLanguage;
  try {
    if (!d.getLoadedLanguages().includes(linguagem)) await d.loadLanguage(linguagem as BundledLanguage);
    lang = linguagem as BundledLanguage;
  } catch {
    // Linguagem que o Shiki não conhece: o texto sai inteiro, na cor do texto.
  }
  const { tokens, fg } = d.codeToTokens(codigo, { lang, theme: tema });
  for (const t of tokens.flat()) t.color ??= fg;
  return tokens;
}
