/// <reference types="vite/client" />
// Onda 16 do mapa de histórias do Dual-Track: os cenários da H16.2, o que espera o dono (UC27).
// As perguntas do quadro de construção, respondidas e abertas (RN-20).

import { describe, expect, it } from "vitest";
import { dataDeHoje, FICA_A_SUGERIDA, perguntasDoQuadro, perguntasAbertas, podeResponder, temSugerida } from "./perguntas";
// O mesmo exemplo dos testes do Rust (src-tauri/src/responder_tests.rs).
import ANTES from "./fixtures/perguntas-antes.md?raw";
import SECAO from "./fixtures/perguntas-secao.md?raw";
import DEPOIS from "./fixtures/perguntas-depois.md?raw";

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

describe("H16.4 · responder na tela", () => {
  it("cada pergunta guarda a seção como está no arquivo, para a resposta achar o lugar dela", () => {
    const texto = "# Perguntas\n\n## 09/12/2026 · E2.4 · O atalho na busca\n\nA busca ganha um atalho?\n\n## 09/12/2026 · E6.3 · O formato da data\n\nDia antes do mês?\n";
    expect(perguntasDoQuadro(texto).map((p) => p.secao)).toEqual([
      "## 09/12/2026 · E2.4 · O atalho na busca\n\nA busca ganha um atalho?\n",
      "## 09/12/2026 · E6.3 · O formato da data\n\nDia antes do mês?\n",
    ]);
    expect(perguntasDoQuadro("## 09/12/2026 · E1 · Sem fim\n\nE agora?")[0].secao).toBe("## 09/12/2026 · E1 · Sem fim\n\nE agora?");
  });

  it("ficar com a resposta sugerida só vale na pergunta que traz uma", () => {
    const [com, sem] = perguntasDoQuadro("## 09/12/2026 · E1 · Uma\n\n**Resposta sugerida.** a opção 1\n\n## 09/12/2026 · E2 · Outra\n\n**Sugestão.** a 2\n");
    expect([temSugerida(com), temSugerida(sem)]).toEqual([true, false]);
    expect(FICA_A_SUGERIDA).toBe("Fica a resposta sugerida.");
  });

  it("regressão: a caixa fica com a pergunta dela quando chega outra com o mesmo título", () => {
    const duas = "## 09/12/2026 · E1 · Uma\n\nprimeira\n\n## 09/12/2026 · E1 · Uma\n\nsegunda\n";
    const tres = `${duas}\n## 09/12/2026 · E1 · Uma\n\nterceira\n`;
    const chave = (texto: string, qual: string) => perguntasDoQuadro(texto).find((p) => p.texto === qual)?.chave;
    expect(new Set(perguntasDoQuadro(tres).map((p) => p.chave)).size).toBe(3);
    expect(["primeira", "segunda"].map((q) => chave(tres, q))).toEqual(["primeira", "segunda"].map((q) => chave(duas, q)));
  });

  it("regressão: a resposta que o Rust grava é a que a tela lê, e a seção é a que ele acha", () => {
    const antes = perguntasDoQuadro(ANTES);
    expect(antes.find((p) => p.referencia === "E2.4")?.secao).toBe(SECAO);
    const depois = perguntasDoQuadro(DEPOIS);
    expect(depois.find((p) => p.referencia === "E2.4")?.resposta).toMatch(/^Resposta do dono \(09\/12\/2026\): sim, com Ctrl\+K/);
    expect(depois.filter((p) => p.referencia !== "E2.4")).toEqual(antes.filter((p) => p.referencia !== "E2.4"));
    expect(perguntasAbertas(depois).map((p) => p.referencia)).toEqual(["E6.3"]);
  });

  it("regressão: a pergunta com um bloco de código que não fecha não tem caixa de resposta", () => {
    const [quebrada] = perguntasDoQuadro("## 09/12/2026 · E1 · Uma\n\n```ts\nconst x = 1;\n\n## 09/12/2026 · E6.3 · Outra\n");
    const [inteira] = perguntasDoQuadro(ANTES);
    expect([quebrada.respondivel, inteira.respondivel]).toEqual([false, true]);
  });

  it("a data do dia vai como dd/mm/aaaa, e sem texto não se responde", () => {
    expect(dataDeHoje(new Date(2026, 11, 9, 23, 59))).toBe("09/12/2026");
    expect(dataDeHoje(new Date(2027, 0, 1, 0, 0))).toBe("01/01/2027");
    expect([podeResponder("sim", false), podeResponder("  \n ", false), podeResponder("sim", true)]).toEqual([true, false, false]);
  });
});
