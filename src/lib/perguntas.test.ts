// Onda 16 do mapa de histórias do Dual-Track: os cenários da H16.2, o que espera o dono (UC27).
// As perguntas do quadro de construção, respondidas e abertas (RN-20).

import { describe, expect, it } from "vitest";
import { perguntasDoQuadro, perguntasAbertas } from "./perguntas";

const ARQUIVO = `# Perguntas para o dono

Texto antes das perguntas.

## Respostas do dono · 08/12/2026, 22h50 · ficam as sugestões das perguntas anteriores

As sugestões ficam valendo.

## 07/12/2026 · E0.4 · O nome do relatório

**A pergunta.** Fica assim?

## 08/12/2026 · E0.5 · A exportação mensal

**A pergunta.** O arquivo vem de onde?

**Sugestão.** A opção 1.

## 09/12/2026 · E6.3 · O formato da data

**A pergunta.** O serviço fica?

**Resposta do dono (09/12/2026):** sim.

## 09/12/2026 · E2.4 · O atalho na busca

**A pergunta.** O atalho fica?

## 09/12/2026 · Supervisão · O cadastro sem e-mail

**A pergunta.** O cadastro some da lista?

## Uma pergunta sem data

**A pergunta.** E esta?
`;

describe("H16.2 · as perguntas do quadro", () => {
  const ps = perguntasDoQuadro(ARQUIVO);

  it("cada seção é uma pergunta, com a data, a referência e o assunto, e a resposta geral não é pergunta", () => {
    expect(ps.map((p) => [p.data, p.referencia, p.assunto])).toEqual([
      ["07/12/2026", "E0.4", "O nome do relatório"],
      ["08/12/2026", "E0.5", "A exportação mensal"],
      ["09/12/2026", "E6.3", "O formato da data"],
      ["09/12/2026", "E2.4", "O atalho na busca"],
      ["09/12/2026", "Supervisão", "O cadastro sem e-mail"],
      ["", "", "Uma pergunta sem data"],
    ]);
    expect(ps[3].texto).toBe('**A pergunta.** O atalho fica?');
  });

  it("a pergunta respondida diz como foi, pela resposta escrita ou pela resposta geral até a data dela", () => {
    expect(ps.map((p) => p.resposta)).toEqual([
      "pela resposta geral de 08/12/2026",
      "pela resposta geral de 08/12/2026, do mesmo dia: conferir na mão se ela veio depois",
      "Resposta do dono (09/12/2026): sim.",
      "",
      "",
      "",
    ]);
  });

  it("as abertas vêm da mais nova para a mais velha, e a sem data fica no fim", () => {
    expect(perguntasAbertas(ps).map((p) => p.assunto)).toEqual(["O cadastro sem e-mail", "O atalho na busca", "Uma pergunta sem data"]);
  });

  it("sem resposta geral, a pergunta antiga continua aberta, e o arquivo vazio não tem pergunta", () => {
    const sem = perguntasDoQuadro(ARQUIVO.replace(/## Respostas do dono[^\n]*\n/, ""));
    expect(sem.find((p) => p.referencia === "E0.5")?.resposta).toBe("");
    expect(perguntasDoQuadro("")).toEqual([]);
  });

  it("regressão: só a resposta escrita, com texto, responde; a sugestão, as possíveis e o rótulo vazio, não", () => {
    const secao = (corpo: string) => perguntasDoQuadro(`## 09/12/2026 · E1 · Uma\n\n**A pergunta.** Fica?\n\n${corpo}\n`)[0].resposta;
    expect(secao("**Respostas possíveis.** 1) sim 2) não")).toBe("");
    expect(secao("**Resposta sugerida.** a opção 1")).toBe("");
    expect(secao("**Resposta do dono:**")).toBe("");
    expect(secao("**Resposta do dono:**\n\nsim, pode.")).toBe("Resposta do dono: sim, pode.");
    expect(secao("```\n**Resposta do dono:** exemplo\n```")).toBe("");
  });

  it("regressão: o título dentro de um bloco de código não é pergunta, e não corta a pergunta de antes", () => {
    const ps = perguntasDoQuadro("## 09/12/2026 · E1 · Uma\n\nO formato é:\n\n```\n## <data> · <referência> · <assunto>\n```\n\nFim.\n");
    expect(ps.map((p) => p.assunto)).toEqual(["Uma"]);
    expect(ps[0].texto).toContain("Fim.");
  });

  it("regressão: a data impossível não conta, e o título \"Respostas\" sem data é pergunta", () => {
    const ps = perguntasDoQuadro("## Respostas · 99/99/2026\n\n## 09/12/2026 · E1 · Uma\n\n## Respostas em cache, pode?\n\n**A pergunta.** Pode?\n");
    expect(ps.map((p) => [p.assunto, p.resposta])).toEqual([
      ["Uma", ""],
      ["Respostas em cache, pode?", ""],
    ]);
  });
});
