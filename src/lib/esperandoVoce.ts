// O que espera o dono no quadro de construção (UC27, história H16.2 do mapa): as perguntas que os
// agentes deixaram, separadas das respondidas (RN-20), e os achados da supervisão das tarefas que
// não estão feitas. O sino soma isso às sessões que esperam, e o cartão de cada tarefa diz o dela.

import type { AchadoDaSupervisao, QuadroDeConstrucao } from "../services/quadro";
import { perguntasAbertas, perguntasDoQuadro, type Pergunta } from "./perguntas";

export interface EsperandoDoQuadro {
  /** As perguntas abertas, da mais nova para a mais velha. */
  abertas: Pergunta[];
  /** As respondidas, na ordem do arquivo, cada uma dizendo como foi respondida. */
  respondidas: Pergunta[];
  /** Os achados da supervisão das tarefas que não estão feitas. */
  achados: AchadoDaSupervisao[];
  /** O que conta no sino: as abertas e as tarefas com achados. */
  total: number;
}

export function esperandoDoQuadro(quadro: QuadroDeConstrucao | null): EsperandoDoQuadro {
  if (!quadro) return { abertas: [], respondidas: [], achados: [], total: 0 };
  const perguntas = perguntasDoQuadro(quadro.perguntas ?? "");
  const abertas = perguntasAbertas(perguntas);
  const feitas = new Set(quadro.tarefas.filter((t) => t.fim).map((t) => t.id));
  const achados = (quadro.supervisao ?? []).filter((a) => !feitas.has(a.id));
  return { abertas, respondidas: perguntas.filter((p) => p.resposta), achados, total: abertas.length + achados.length };
}

/** As tarefas que a referência da pergunta cita, como "E2.4" ou "E2.4 e E2.5". */
export function tarefasDaPergunta(p: Pergunta): string[] {
  return p.referencia.split(/\s*(?:,|;|\be\b)\s*/).map((r) => r.trim()).filter(Boolean);
}

/** Sem nada do quadro, o sino leva direto à sessão que espera, como antes; com algo, abre a janela. */
export function oQueOSinoFaz(sessoes: number, doQuadro: number): "nada" | "sessão" | "janela" {
  if (doQuadro > 0) return "janela";
  return sessoes > 0 ? "sessão" : "nada";
}
