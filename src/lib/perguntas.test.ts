// Onda 16 do mapa de histórias do Dual-Track: os cenários da H16.2, o que espera o dono (UC27).
// As perguntas do quadro de construção, respondidas e abertas (RN-20).

import { describe, expect, it } from "vitest";
import { perguntasDoQuadro, perguntasAbertas } from "./perguntas";

const ARQUIVO = `# Perguntas para o dono

Texto antes das perguntas.

## Respostas do dono · 08/12/2026, 22h50 · valem as sugestões de todas as perguntas abaixo

Nas palavras dele: "vou seguir as sugestões".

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
      ["08/12/2026", "E0.5", "A exportação mensal"],
      ["09/12/2026", "E6.3", "O formato da data"],
      ["09/12/2026", "E2.4", "O atalho na busca"],
      ["09/12/2026", "Supervisão", "O cadastro sem e-mail"],
      ["", "", "Uma pergunta sem data"],
    ]);
    expect(ps[2].texto).toBe('**A pergunta.** O atalho fica?');
  });

  it("a pergunta respondida diz como foi, pela resposta escrita ou pela resposta geral até a data dela", () => {
    expect(ps.map((p) => p.resposta)).toEqual(["pela resposta geral de 08/12/2026", "Resposta do dono (09/12/2026): sim.", "", "", ""]);
  });

  it("as abertas vêm da mais nova para a mais velha, e a sem data fica no fim", () => {
    expect(perguntasAbertas(ps).map((p) => p.assunto)).toEqual(["O cadastro sem e-mail", "O atalho na busca", "Uma pergunta sem data"]);
  });

  it("sem resposta geral, a pergunta antiga continua aberta, e o arquivo vazio não tem pergunta", () => {
    const sem = perguntasDoQuadro(ARQUIVO.replace(/## Respostas do dono[^\n]*\n/, ""));
    expect(sem.find((p) => p.referencia === "E0.5")?.resposta).toBe("");
    expect(perguntasDoQuadro("")).toEqual([]);
  });
});
