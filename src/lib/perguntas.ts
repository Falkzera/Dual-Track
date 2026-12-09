// As perguntas que os agentes deixam para o dono no quadro de construção (UC27, história H16.2
// do mapa): uma por seção `## <data> · <referência> · <assunto>` do arquivo de perguntas. A
// pergunta está respondida pela resposta escrita nela ("**Resposta ...:**" com texto) ou por uma
// resposta geral ("## Respostas ..." com a data) de um dia depois; a do mesmo dia responde, mas
// pede para conferir na mão, porque a pergunta pode ter vindo depois dela (RN-20).

import { limpo, semAcento } from "./requisitos/markdown";
import { cerca, fecha } from "./uml/markdown";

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

const DATA = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const DATA_NO_TEXTO = /(\d{2})\/(\d{2})\/(\d{4})/;

/** A data, quando é uma data possível (dia de 1 a 31, mês de 1 a 12); senão, vazia. */
function valida(m: RegExpExecArray | null): string {
  if (!m) return "";
  const [dia, mes] = [Number(m[1]), Number(m[2])];
  return dia >= 1 && dia <= 31 && mes >= 1 && mes <= 12 ? m[0] : "";
}

const ordem = (data: string) => {
  const m = DATA.exec(data);
  return m ? `${m[3]}${m[2]}${m[1]}` : "";
};

/** As seções `## ` do arquivo. O que está dentro de um bloco de código fica no corpo da seção. */
function secoesDoArquivo(texto: string): { titulo: string; corpo: string[] }[] {
  const secoes: { titulo: string; corpo: string[] }[] = [];
  let bloco: { c: string; n: number } | null = null;
  for (const linha of texto.replace(/\r\n/g, "\n").split("\n")) {
    if (bloco) {
      if (fecha(linha, bloco.c, bloco.n)) bloco = null;
    } else if (cerca(linha)) {
      bloco = cerca(linha);
    } else if (linha.startsWith("## ")) {
      secoes.push({ titulo: linha.slice(3).trim(), corpo: [] });
      continue;
    }
    secoes[secoes.length - 1]?.corpo.push(linha);
  }
  return secoes;
}

// "**Resposta do dono (09/12/2026):** sim." ou "**Resposta:** sim"; "Respostas" e "Resposta sugerida." não.
const RESPOSTA = /^\*\*Resposta(?:\s[^*]*?)?(?::\*\*|\*\*:)\s*(.*)$/;

/** A resposta escrita na seção, fora dos blocos de código e com texto, na linha dela ou na
 *  seguinte; vazia quando não há. */
function respostaEscrita(corpo: string[]): string {
  let bloco: { c: string; n: number } | null = null;
  const fora = corpo.filter((linha) => {
    if (bloco) {
      if (fecha(linha, bloco.c, bloco.n)) bloco = null;
      return false;
    }
    bloco = cerca(linha);
    return !bloco;
  });
  for (const [i, linha] of fora.entries()) {
    const m = RESPOSTA.exec(linha.trim());
    if (!m) continue;
    if (m[1].trim()) return limpo(linha.trim());
    const seguinte = fora.slice(i + 1).find((l) => l.trim())?.trim() ?? "";
    if (seguinte && !seguinte.startsWith("**") && !seguinte.startsWith("#")) return `${limpo(linha.trim())} ${limpo(seguinte)}`;
  }
  return "";
}

// A seção "Respostas" com uma data é resposta geral, e não pergunta; com uma data impossível, não
// responde nada. "Respostas" sem data é uma pergunta como outra.
const eRespostaGeral = (titulo: string) => semAcento(titulo).startsWith("respostas") && DATA_NO_TEXTO.test(titulo);

export function perguntasDoQuadro(texto: string): Pergunta[] {
  const secoes = secoesDoArquivo(texto);
  const gerais = secoes.filter((s) => eRespostaGeral(s.titulo)).map((s) => valida(DATA_NO_TEXTO.exec(s.titulo))).filter(Boolean);
  return secoes
    .filter((s) => !eRespostaGeral(s.titulo))
    .map(({ titulo, corpo }) => {
      const partes = titulo.split(" · ");
      const data = valida(DATA.exec(partes[0].trim()));
      const [referencia, assunto] = data ? (partes.length > 2 ? [partes[1], partes.slice(2).join(" · ")] : ["", partes.slice(1).join(" · ")]) : ["", titulo];
      const escrita = respostaEscrita(corpo);
      // A resposta geral de um dia depois responde; a do mesmo dia pode ter vindo antes da pergunta.
      const depois = data ? gerais.filter((g) => ordem(g) > ordem(data)).sort((a, b) => ordem(a).localeCompare(ordem(b)))[0] : undefined;
      const mesmoDia = data ? gerais.find((g) => g === data) : undefined;
      const resposta = escrita
        ? escrita
        : depois
          ? `pela resposta geral de ${depois}`
          : mesmoDia
            ? `pela resposta geral de ${mesmoDia}, do mesmo dia: conferir na mão se ela veio depois`
            : "";
      return { data, referencia: referencia.trim(), assunto: assunto.trim(), texto: corpo.join("\n").trim(), resposta };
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
