// As perguntas que os agentes deixam para o dono no quadro de construção (UC27, história H16.2
// do mapa): uma por seção `## <data> · <referência> · <assunto>` do arquivo de perguntas. A
// pergunta está respondida pela resposta escrita nela (a linha que começa com "**Resposta") ou
// por uma resposta geral ("## Respostas ..." com a data) que vem na data dela ou depois (RN-20).

import { limpo, semAcento } from "./requisitos/markdown";

export interface Pergunta {
  /** A data do título, como "09/12/2026"; vazia quando o título não tem data. */
  data: string;
  /** O ID da tarefa, ou o que vier no lugar dele, como "Supervisão". */
  referencia: string;
  assunto: string;
  /** O corpo da seção, sem o título. */
  texto: string;
  /** Como foi respondida; vazia quando está aberta. */
  resposta: string;
}

const DATA = /(\d{2})\/(\d{2})\/(\d{4})/;
const ordem = (data: string) => {
  const m = DATA.exec(data);
  return m ? `${m[3]}${m[2]}${m[1]}` : "";
};

export function perguntasDoQuadro(texto: string): Pergunta[] {
  const secoes = texto.replace(/\r\n/g, "\n").split(/^## /m).slice(1);
  const gerais = secoes
    .map((s) => s.split("\n")[0])
    .filter((t) => semAcento(t).startsWith("respostas"))
    .map((t) => DATA.exec(t)?.[0] ?? "")
    .filter(Boolean)
    .sort((a, b) => ordem(a).localeCompare(ordem(b)));
  return secoes
    .filter((s) => !semAcento(s.split("\n")[0]).startsWith("respostas"))
    .map((s) => {
      const [titulo, ...resto] = s.split("\n");
      const partes = titulo.trim().split(" · ");
      const comData = DATA.test(partes[0] ?? "") && /^\d{2}\/\d{2}\/\d{4}$/.test(partes[0].trim());
      const data = comData ? partes[0].trim() : "";
      const [referencia, assunto] = comData ? (partes.length > 2 ? [partes[1], partes.slice(2).join(" · ")] : ["", partes.slice(1).join(" · ")]) : ["", titulo.trim()];
      const corpo = resto.join("\n").trim();
      const escrita = corpo.split("\n").find((l) => l.trim().startsWith("**Resposta"));
      const geral = data ? gerais.find((g) => ordem(g) >= ordem(data)) : undefined;
      const resposta = escrita ? limpo(escrita) : geral ? `pela resposta geral de ${geral}` : "";
      return { data, referencia: referencia.trim(), assunto: assunto.trim(), texto: corpo, resposta };
    });
}

/** As abertas, da mais nova para a mais velha; a sem data fica no fim. */
export function perguntasAbertas(perguntas: Pergunta[]): Pergunta[] {
  return perguntas
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => !p.resposta)
    .sort((a, b) => ordem(b.p.data).localeCompare(ordem(a.p.data)) || b.i - a.i)
    .map(({ p }) => p);
}
