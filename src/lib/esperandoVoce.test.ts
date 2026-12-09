// Onda 16 do mapa de histórias do Dual-Track: os cenários da H16.2, o que espera o dono (UC27).
// O que conta no sino, o que o clique nele faz e o aviso no cartão da tarefa.

import { describe, expect, it } from "vitest";
import { contaDoSino, esperandoDoQuadro, oQueOSinoFaz } from "./esperandoVoce";
import { cartoesDoQuadro } from "./quadroDeConstrucao";
import type { QuadroDeConstrucao, TarefaDoQuadro } from "../services/quadro";

function tarefa(id: string, parcial: Partial<TarefaDoQuadro> = {}): TarefaDoQuadro {
  return { id, titulo: id, depende: [], tipo: "", pasta: false, quem: "", inicio: "", ultima_nota: "", notas: 0, fim: "", resumo: "", largadas: 0, ...parcial };
}

const PERGUNTAS = `## Respostas do dono · 08/12/2026, 22h50 · ficam as sugestões das perguntas anteriores

## 08/12/2026 · E0.5 · A exportação mensal

**A pergunta.** De onde?

## 09/12/2026 · E6.3 · O formato

**Resposta do dono (09/12/2026):** sim.

## 09/12/2026 · E2.4 · O atalho na busca

**A pergunta.** O atalho fica?

## 09/12/2026 · E2.4 · A tela de onde a pessoa veio

**A pergunta.** Só ele?
`;

const QUADRO: QuadroDeConstrucao = {
  raiz: "/p/projeto",
  arquivo: "construcao/QUADRO.md",
  tarefas: [tarefa("E1.1", { pasta: true, fim: "2026-12-08 15:51" }), tarefa("E1.2", { pasta: true, quem: "agente A" }), tarefa("E2.4")],
  perguntas: PERGUNTAS,
  perguntas_ilegiveis: false,
  arquivo_de_perguntas: "construcao/perguntas.md",
  supervisao: [
    { id: "E1.1", arquivo: "construcao/supervisao/E1.1.md", texto: "1. Já consertado." },
    { id: "E1.2", arquivo: "construcao/supervisao/E1.2.md", texto: "1. Falta o teste." },
  ],
};

describe("H16.2 · o que espera o dono", () => {
  it("as abertas e as respondidas ficam separadas, e a supervisão de uma tarefa feita não conta", () => {
    const e = esperandoDoQuadro(QUADRO);
    expect(e.abertas.map((p) => p.assunto)).toEqual(["A tela de onde a pessoa veio", "O atalho na busca"]);
    expect(e.respondidas.map((p) => [p.assunto, p.resposta])).toEqual([
      ["A exportação mensal", "pela resposta geral de 08/12/2026, do mesmo dia: conferir na mão se ela veio depois"],
      ["O formato", "Resposta do dono (09/12/2026): sim."],
    ]);
    expect(e.achados.map((a) => a.id)).toEqual(["E1.2"]);
    expect(e.total).toBe(3);
  });

  it("a pergunta da tarefa e a supervisão aparecem no cartão dela", () => {
    const cs = cartoesDoQuadro(QUADRO, new Date(2026, 11, 9, 12, 0));
    expect(cs.map((c) => [c.code, c.esperando ?? ""])).toEqual([
      ["E1.1", ""],
      ["E1.2", "a supervisão deixou achados"],
      ["E2.4", "2 perguntas esperando você"],
    ]);
  });

  it("sem nada do quadro, o sino leva direto à sessão, como antes; com algo do quadro, abre a janela", () => {
    expect([oQueOSinoFaz(0, 0), oQueOSinoFaz(1, 0), oQueOSinoFaz(1, 1), oQueOSinoFaz(0, 2)]).toEqual(["nada", "sessão", "janela", "janela"]);
    expect(esperandoDoQuadro(null)).toEqual({ abertas: [], respondidas: [], achados: [], ilegivel: "", total: 0 });
  });

  it("regressão: a referência escrita de outro jeito chega ao cartão, e uma pergunta só diz 1", () => {
    const perguntas = "## 09/12/2026 · e2.4 · Uma\n\n## 09/12/2026 · `**E1.2**`/E2.4 · Duas\n\n## 09/12/2026 · E1.2 E E2.4 · Três\n";
    const cs = cartoesDoQuadro({ ...QUADRO, perguntas, supervisao: [] }, new Date(2026, 11, 9, 12, 0));
    expect(cs.map((c) => [c.code, c.esperando ?? ""])).toEqual([
      ["E1.1", ""],
      ["E1.2", "2 perguntas esperando você"],
      ["E2.4", "3 perguntas esperando você"],
    ]);
    const uma = cartoesDoQuadro({ ...QUADRO, perguntas: "## 09/12/2026 · E2.4 · Uma\n", supervisao: [] }, new Date(2026, 11, 9, 12, 0));
    expect(uma[2].esperando).toBe("1 pergunta esperando você");
  });

  it("regressão: as perguntas que não se deixam ler contam no sino, como pendentes", () => {
    const e = esperandoDoQuadro({ ...QUADRO, perguntas: "", perguntas_ilegiveis: true });
    expect([e.ilegivel, e.abertas.length, e.total]).toEqual(["construcao/perguntas.md", 0, 2]);
  });

  it("o sino soma as sessões que esperam e o que vem do quadro", () => {
    expect(contaDoSino(1, esperandoDoQuadro(QUADRO))).toBe(4);
    expect(contaDoSino(2, esperandoDoQuadro(null))).toBe(2);
  });
});
