import { describe, expect, test } from "vitest";
import { PALETAS, colorir, linguagemDoArquivo, varianteNaTela } from "./codigo";

/** O contraste do WCAG entre duas cores "#rrggbb". */
function contraste(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [claro, escuro] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
}

function corDe(linhas: { content: string; color?: string }[][], palavra: string) {
  return linhas.flat().find((t) => t.content.trim() === palavra)?.color?.toLowerCase();
}

describe("H9.3 · o código no tema da tela", () => {
  test("no tema claro, o código usa o Dracula claro", async () => {
    const variante = varianteNaTela("classic", "claro");
    expect(variante).toBe("alucard");
    expect(varianteNaTela("classic", "escuro")).toBe("classic");
    const linhas = await colorir("const total = 1", linguagemDoArquivo("src/a.ts", "code"), variante);
    expect(corDe(linhas, "const")).toBe(PALETAS.alucard.keyword);
    // Nenhum pedaço some no fundo claro: as aspas, a chave do JSON e a barra da regex usavam
    // cores do Dracula que a troca pelo Alucard deixava de fora.
    const amostras: [string, string][] = [["ts", 'const s = "q"; const r = /a+/g;'], ["json", '{"chave": "valor"}']];
    for (const [lang, codigo] of amostras) {
      for (const t of (await colorir(codigo, lang, variante)).flat()) {
        if (!t.content.trim()) continue;
        expect(contraste(t.color!.slice(0, 7), PALETAS.alucard.bg), `${lang} ${t.content} ${t.color}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  test("o código é colorido pela gramática do VS Code", async () => {
    const linhas = await colorir("const total = soma(1, 2)", linguagemDoArquivo("src/App.tsx", "code"), "classic");
    expect(corDe(linhas, "const")).toBe(PALETAS.classic.keyword);
    expect(corDe(linhas, "soma")).toBe(PALETAS.classic.green);
  });

  test("o arquivo de linguagem desconhecida aparece sem cor e sem erro", async () => {
    const linhas = await colorir("nada aqui", linguagemDoArquivo("notas.xyz", "code"), "classic");
    expect(linhas.map((l) => l.map((t) => t.content).join(""))).toEqual(["nada aqui"]);
    expect(new Set(linhas.flat().map((t) => t.color?.toLowerCase()))).toEqual(new Set([PALETAS.classic.fg]));
  });

  test("o diff e o commit são coloridos como diff", () => {
    expect(linguagemDoArquivo("src/App.tsx", "diff")).toBe("diff");
    expect(linguagemDoArquivo("commit:abc123", "code")).toBe("diff");
  });
});
