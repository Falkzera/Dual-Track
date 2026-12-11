import { describe, expect, it } from "vitest";
import { ABAS_DE_DESENVOLVIMENTO, temOPainelDaDireita } from "./tipos";

describe("as abas de Desenvolvimento (H18.3)", () => {
  it("a aba Sessões volta, entre o Kanban e os Testes", () => {
    expect(ABAS_DE_DESENVOLVIMENTO.map((a) => a.rotulo)).toEqual(["Kanban", "Sessões", "Testes", "Código"]);
  });

  it("o arquivo do ⌘K na aba Sessões abre no Código, porque ela não tem o painel da direita", () => {
    // O bug: na aba Sessões, o arquivo escolhido ia para o painel da direita, que ela não mostra,
    // e não aparecia em lugar nenhum. O mesmo nas visões de Requisitos.
    expect(temOPainelDaDireita("sessoes")).toBe(false);
    expect(temOPainelDaDireita("diamante")).toBe(false);
    expect(temOPainelDaDireita("codigo")).toBe(false);
    expect(temOPainelDaDireita("kanban")).toBe(true);
    expect(temOPainelDaDireita("testes")).toBe(true);
  });
});
