import { describe, expect, it } from "vitest";
import { ABAS_DE_DESENVOLVIMENTO, oQueFicaAoLado } from "./tipos";

describe("o lado do Kanban (H18.1)", () => {
  it("escolher a sessão abre o detalhe no lugar da história", () => {
    expect(oQueFicaAoLado("kanban", "sessao", true)).toBe("sessao");
    // E clicar no cartão de outra tarefa volta a mostrar a história ao lado.
    expect(oQueFicaAoLado("kanban", "historia", true)).toBe("historia");
  });

  it("o arquivo aberto pelo ⌘K aparece ao lado mesmo com a sessão aberta", () => {
    // O bug: com o detalhe da sessão aberto, o painel da direita ficava escondido, e o arquivo
    // escolhido no ⌘K não aparecia em lugar nenhum.
    expect(oQueFicaAoLado("kanban", "codigo_split", true)).toBe("codigo_split");
  });

  it("a sessão que fechou devolve a história ao lado", () => {
    expect(oQueFicaAoLado("kanban", "sessao", false)).toBe("historia");
  });

  it("a sessão fica ao lado só no Kanban, e com o Código no palco o lado é sempre a história", () => {
    expect(oQueFicaAoLado("testes", "sessao", true)).toBe("historia");
    expect(oQueFicaAoLado("codigo", "sessao", true)).toBe("historia");
    expect(oQueFicaAoLado("codigo", "codigo_split", false)).toBe("historia");
  });

  it("a aba Sessões deixa de existir", () => {
    expect(ABAS_DE_DESENVOLVIMENTO.map((a) => a.rotulo)).toEqual(["Kanban", "Testes", "Código"]);
  });
});
