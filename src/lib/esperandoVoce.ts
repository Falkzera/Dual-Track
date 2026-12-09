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
  /** O arquivo de perguntas que existe, mas não se deixou ler; vazio quando foi lido. */
  ilegivel: string;
  /** O que conta no sino: as abertas, as tarefas com achados e o arquivo que não se deixou ler. */
  total: number;
}

export function esperandoDoQuadro(quadro: QuadroDeConstrucao | null): EsperandoDoQuadro {
  if (!quadro) return { abertas: [], respondidas: [], achados: [], ilegivel: "", total: 0 };
  const perguntas = perguntasDoQuadro(quadro.perguntas ?? "");
  const abertas = perguntasAbertas(perguntas);
  const feitas = new Set(quadro.tarefas.filter((t) => t.fim).map((t) => t.id));
  const achados = (quadro.supervisao ?? []).filter((a) => !feitas.has(a.id));
  const ilegivel = quadro.perguntas_ilegiveis ? quadro.arquivo_de_perguntas : "";
  return { abertas, respondidas: perguntas.filter((p) => p.resposta), achados, ilegivel, total: abertas.length + achados.length + (ilegivel ? 1 : 0) };
}

/** As tarefas que a referência da pergunta cita, em minúsculas: "E2.4", "E2.4 e E2.5", "E2.4/E2.5",
 *  com ou sem negrito e crase, como o quadro separa as dependências. */
export function tarefasDaPergunta(p: Pergunta): string[] {
  return p.referencia
    .split(/\s*(?:[,;/]|\s[eE]\s)\s*/)
    .map((r) => r.replace(/^[*`_\s]+|[*`_\s]+$/g, "").toLowerCase())
    .filter(Boolean);
}

/** O número do sino: as sessões que esperam e o que vem do quadro. */
export const contaDoSino = (sessoes: number, doQuadro: EsperandoDoQuadro) => sessoes + doQuadro.total;

/** Sem nada do quadro, o sino leva direto à sessão que espera, como antes; com algo, abre a janela. */
export function oQueOSinoFaz(sessoes: number, doQuadro: number): "nada" | "sessão" | "janela" {
  if (doQuadro > 0) return "janela";
  return sessoes > 0 ? "sessão" : "nada";
}
