import { describe, expect, it } from "vitest";
import { AJUSTES_PADRAO, ajustesGuardados, temaAplicado, temaDoTerminal } from "./aparencia";

describe("os ajustes da tela", () => {
  it("dado nada guardado ou um guardado quebrado, então vale o padrão, que é o tema escuro com aviso e som", () => {
    expect(ajustesGuardados(null)).toEqual(AJUSTES_PADRAO);
    expect(ajustesGuardados("{quebrado")).toEqual({ tema: "escuro", avisar: true, som: true });
  });

  it("dado um tema que não existe, então ele cai no padrão e o resto guardado fica", () => {
    expect(ajustesGuardados('{"tema":"azul","som":false}')).toEqual({ tema: "escuro", avisar: true, som: false });
  });

  it("dado o tema do sistema, então ele segue o macOS", () => {
    expect(temaAplicado("sistema", true)).toBe("escuro");
    expect(temaAplicado("sistema", false)).toBe("claro");
    expect(temaAplicado("claro", true)).toBe("claro");
  });
});

/** A luminância relativa do WCAG, de 0 (preto) a 1 (branco). */
function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string): number {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
}

describe("H9.3 · o terminal no tema da tela", () => {
  it("no tema claro, o terminal é claro", () => {
    const claro = temaDoTerminal("claro");
    expect(luminancia(claro.background!)).toBeGreaterThan(0.85);
    expect(luminancia(claro.foreground!)).toBeLessThan(0.05);
    expect(contraste(claro.white!, claro.background!)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(claro.yellow!, claro.background!)).toBeGreaterThanOrEqual(3);
    expect(luminancia(temaDoTerminal("escuro").background!)).toBeLessThan(0.05);
  });
});
