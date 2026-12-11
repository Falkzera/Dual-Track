import { describe, expect, it } from "vitest";
import { ABAS_DE_DESENVOLVIMENTO } from "./tipos";

describe("as abas de Desenvolvimento (H18.3)", () => {
  it("a aba Sessões volta, entre o Kanban e os Testes", () => {
    expect(ABAS_DE_DESENVOLVIMENTO.map((a) => a.rotulo)).toEqual(["Kanban", "Sessões", "Testes", "Código"]);
  });
});
