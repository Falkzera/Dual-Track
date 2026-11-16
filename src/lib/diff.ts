// Decide se uma linha do visualizador ganha o fundo de diff (verde para +, vermelho para -).
// Antes isso valia em qualquer modo, e todo item de lista do Markdown ("- [x] tarefa") do
// mapa de histórias aparecia em vermelho, como se tivesse sido apagado.

export type TomDaLinha = "add" | "del" | null;

export function tomDaLinha(linha: string, modo: string, ehCommit: boolean): TomDaLinha {
  if (modo !== "diff" && !ehCommit) return null;
  if (linha.startsWith("+") && !linha.startsWith("+++")) return "add";
  if (linha.startsWith("-") && !linha.startsWith("---")) return "del";
  return null;
}
