import { describe, expect, it } from "vitest";
import { AJUSTES_PADRAO, ajustesGuardados, temaAplicado } from "./aparencia";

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
