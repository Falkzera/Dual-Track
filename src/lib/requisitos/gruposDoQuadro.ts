// Os grupos de post-its de cada frame do quadro, tirados das tabelas, das listas e dos
// parágrafos de uma seção ou de uma parte em negrito (RN-24). Só desenham o que está escrito.

import {
  ehColunaDeNumero,
  itensDaCelula,
  limpo,
  porVirgula,
  secoes,
  semAcento,
  tabelas,
  temColunaDeRotulo,
  textosEmOrdem,
  type Secao,
} from "./markdown";
import type { Cor, Grupo, PostIt } from "./quadro";

export function postIt(id: string, texto: string, cor: Cor = "rosa", detalhe?: string): PostIt {
  return detalhe ? { id, texto, cor, detalhe } : { id, texto, cor };
}

export function coluna(cabecalho: string[], padrao: RegExp): number {
  return cabecalho.findIndex((h) => padrao.test(semAcento(h)));
}

export function corDaConfianca(confianca: string): Cor {
  const c = semAcento(confianca);
  if (c.startsWith("verde")) return "verde";
  if (c.startsWith("amarel")) return "amarelo";
  if (c.startsWith("vermelh")) return "vermelho";
  return "cinza";
}

/** As linhas de uma tabela como cartões: o rótulo curto (J1, P1) na frente do texto principal. */
export function cartoesDasLinhas(tabela: string[][], prefixo: string, cor: Cor = "rosa"): PostIt[] {
  const [cabecalho, ...linhas] = tabela;
  const comRotulo = !limpo(cabecalho[0] ?? "") || temColunaDeRotulo(tabela);
  return linhas.map((l, i) => {
    const texto = comRotulo ? `${limpo(l[0] ?? "")} ${limpo(l[1] ?? "")}` : `${limpo(l[0] ?? "")}: ${limpo(l[1] ?? "")}`;
    const resto = cabecalho
      .map((h, c) => (c > 1 && limpo(l[c] ?? "") ? `${limpo(h)}: ${limpo(l[c])}` : ""))
      .filter(Boolean)
      .join("\n");
    return postIt(`${prefixo}-${i}`, texto.trim(), cor, resto || undefined);
  });
}

/** Os grupos da seção, por subseção `###`: a tabela com a coluna de rótulo (`| | Certeza | Fonte |`
 *  ou `| # | Certeza | Evidência |` com C1, C2) vira um grupo com um cartão por linha e as outras
 *  colunas no detalhe; a sem rótulo (É, Não é), um grupo por coluna, sem a coluna de numeração; a
 *  subseção sem tabela, um grupo com os itens dela. */
export function gruposPorColuna(secao: Secao | null, prefixo: string): Grupo[] {
  if (!secao) return [];
  const sub = secoes(secao.corpo, 3);
  const grupos: Grupo[] = [];
  const id = () => `${prefixo}-${grupos.length}`;
  for (const s of sub.length ? sub : [secao]) {
    const daSecao = tabelas(s.corpo);
    if (!daSecao.length && sub.length) grupos.push({ titulo: s.titulo, itens: textosEmOrdem(s.corpo).map((t, i) => postIt(`${id()}-${i}`, t)) });
    for (const tabela of daSecao) {
      const [cabecalho, ...linhas] = tabela;
      if (temColunaDeRotulo(tabela)) {
        grupos.push({ titulo: limpo(cabecalho[1]), itens: cartoesDasLinhas(tabela, id()) });
        continue;
      }
      cabecalho.forEach((titulo, c) => {
        if (c === 0 && ehColunaDeNumero(titulo)) return;
        const itens = linhas.flatMap((l) => itensDaCelula(l[c] ?? ""));
        grupos.push({ titulo: limpo(titulo), itens: itens.map((texto, i) => postIt(`${id()}-${i}`, texto)) });
      });
    }
  }
  if (grupos.length) return grupos;
  return [{ titulo: secao.titulo, itens: textosEmOrdem(secao.corpo).map((t, i) => postIt(`${prefixo}-0-${i}`, t)) }];
}

/** Tabelas linha a linha e o texto corrido da seção, num grupo só. */
export function grupoPorLinha(secao: Secao | null, titulo: string, prefixo: string): Grupo[] {
  if (!secao) return [];
  const linhas = tabelas(secao.corpo).flatMap((t, n) => cartoesDasLinhas(t, `${prefixo}-t${n}`));
  const textos = textosEmOrdem(secao.corpo).map((t, i) => postIt(`${prefixo}-p${i}`, t));
  return [{ titulo, itens: [...textos, ...linhas] }];
}

/** As falas: um grupo por conversa (subseção `###`) ou, sem subseções, um grupo só. O que vem
 *  antes da primeira conversa fica num grupo com o título da seção. */
export function gruposDasFalas(secao: Secao | null, titulo: string): Grupo[] {
  const conversas = secao ? secoes(secao.corpo, 3) : [];
  if (!secao || !conversas.length) return grupoPorLinha(secao, titulo, "02");
  const antes = grupoPorLinha({ titulo, corpo: secao.corpo.split(/^###\s/m)[0] }, titulo, "02-i").filter((g) => g.itens.length);
  return [...antes, ...conversas.flatMap((c, n) => grupoPorLinha(c, c.titulo, `02-${n}`))];
}

const FUNCIONALIDADE = /^funcionalidade/;
const OPORTUNIDADE = /^oportunidade/;

function tabelaDasFuncionalidades(secao: Secao | null): string[][] | undefined {
  return secao ? tabelas(secao.corpo).find((t) => coluna(t[0], FUNCIONALIDADE) >= 0) : undefined;
}

/** As funcionalidades do produto (a parte **Funcionalidades**), pintadas pela confiança. */
export function gruposDasFuncionalidades(secao: Secao | null): Grupo[] {
  const tabela = tabelaDasFuncionalidades(secao);
  if (!tabela) return [];
  const cC = coluna(tabela[0], /^confianca/);
  const itens = cartoesDasLinhas(tabela, "06-p").map((c, i) => ({ ...c, cor: cC >= 0 ? corDaConfianca(tabela[i + 1][cC] ?? "") : c.cor }));
  return [{ titulo: "Funcionalidades", itens }];
}

const CODIGOS = /\b[A-Z]{1,4}-?\d+[a-z]?\b/g;

/** As funcionalidades de cada oportunidade, pelos códigos da coluna "Oportunidade" da tabela
 *  delas, com qualquer separador (`OP1, OP2`, `OP1 · OP2`, `OP2 (agenda)`). */
function funcionalidadesPorOportunidade(secao: Secao | null): Map<string, string[]> {
  const porCodigo = new Map<string, string[]>();
  const tabela = tabelaDasFuncionalidades(secao);
  if (!tabela || !temColunaDeRotulo(tabela) || coluna(tabela[0], OPORTUNIDADE) < 0) return porCodigo;
  const [cF, cO] = [coluna(tabela[0], FUNCIONALIDADE), coluna(tabela[0], OPORTUNIDADE)];
  for (const l of tabela.slice(1)) {
    const texto = `${limpo(l[0] ?? "")} ${limpo(l[cF] ?? "")}`.trim();
    for (const codigo of limpo(l[cO] ?? "").match(CODIGOS) ?? []) porCodigo.set(codigo, [...(porCodigo.get(codigo) ?? []), texto]);
  }
  return porCodigo;
}

// A coluna depois da oportunidade é a das soluções, menos quando é a da evidência.
const EVIDENCIA = /^(evidencia|fonte|origem)/;

/** A árvore: o resultado liga a cada oportunidade, e cada oportunidade ao que a atende, pela
 *  coluna ao lado dela ou, sem essa coluna, pela tabela das funcionalidades. */
export function arvore(secao: Secao | null, funcionalidades: Secao | null): { grupos: Grupo[]; ligacoes: [string, string][] } {
  if (!secao) return { grupos: [], ligacoes: [] };
  const paragrafos = textosEmOrdem(secao.corpo.split("\n").filter((l) => !/^\s*(?:[-*]|\d+\.)\s/.test(l)).join("\n"));
  const resultados = paragrafos.filter((p) => /resultado/i.test(p));
  const resultado = (resultados.length ? resultados : paragrafos.slice(0, 1)).map((t, i) => postIt(`04-r${i}`, t, "roxo"));
  const oportunidades: PostIt[] = [];
  const solucoes: PostIt[] = [];
  const ligacoes: [string, string][] = [];
  const tabela = tabelas(secao.corpo).find((t) => coluna(t[0], /oportunidade/) >= 0);
  if (tabela) {
    const c = coluna(tabela[0], /oportunidade/);
    const comRotulo = c > 0 && temColunaDeRotulo(tabela);
    const aoLado = tabela[0].length > c + 1 && !EVIDENCIA.test(semAcento(limpo(tabela[0][c + 1])));
    const porCodigo = funcionalidadesPorOportunidade(funcionalidades);
    tabela.slice(1).forEach((l, i) => {
      const id = `04-o${i}`;
      oportunidades.push(postIt(id, `${comRotulo ? `${limpo(l[0])} ` : ""}${limpo(l[c] ?? "")}`.trim()));
      const atende = l[c + 1] ?? "";
      const partes = aoLado
        ? atende.includes(" · ")
          ? itensDaCelula(atende)
          : porVirgula(atende)
        : comRotulo
          ? porCodigo.get(limpo(l[0])) ?? []
          : [];
      partes.forEach((s, j) => solucoes.push(postIt(`${id}-s${j}`, s, "cinza")));
    });
  } else {
    textosEmOrdem(secao.corpo)
      .filter((t) => !resultado.some((r) => r.texto === t))
      .forEach((t, i) => oportunidades.push(postIt(`04-o${i}`, t)));
  }
  for (const r of resultado) oportunidades.forEach((o) => ligacoes.push([r.id, o.id]));
  for (const s of solucoes) ligacoes.push([s.id.replace(/-s\d+$/, ""), s.id]);
  return {
    grupos: [
      { titulo: "Resultado", itens: resultado },
      { titulo: "Oportunidades", itens: oportunidades },
      { titulo: "Soluções", itens: solucoes },
    ],
    ligacoes,
  };
}

const QUADRANTES = [
  "Testar primeiro",
  "Importante, com evidência",
  "Menos importante, pouca evidência",
  "Menos importante, com evidência",
] as const;

function corDoTipo(tipo: string): Cor {
  const t = semAcento(tipo);
  if (/desej/.test(t)) return "laranja";
  if (/factib|tecnic/.test(t)) return "ciano";
  if (/viab|negocio/.test(t)) return "roxo";
  return "cinza";
}

export function premissas(secao: Secao | null): Grupo[] {
  if (!secao) return [];
  const grupos: Grupo[] = QUADRANTES.map((titulo, i) => ({ titulo, itens: [], destaque: i === 0 }));
  const semClasse: Grupo = { titulo: "Sem importância ou evidência declarada", itens: [] };
  const tabela = tabelas(secao.corpo).find((t) => coluna(t[0], /premissa/) >= 0);
  if (!tabela) {
    semClasse.itens = textosEmOrdem(secao.corpo).map((t, i) => postIt(`05-x${i}`, t, "cinza"));
    return [...grupos, semClasse];
  }
  const [cab, ...linhas] = tabela;
  const [cP, cT, cI, cE] = [/premissa/, /tipo/, /importancia/, /evidencia/].map((p) => coluna(cab, p));
  linhas.forEach((l, i) => {
    const rotulo = cP > 0 && temColunaDeRotulo(tabela) ? `${limpo(l[0])} ` : "";
    const detalhe = cab.map((h, c) => (c !== cP && c > 0 && limpo(l[c] ?? "") ? `${limpo(h)}: ${limpo(l[c])}` : "")).filter(Boolean).join("\n");
    const cartao = postIt(`05-${i}`, `${rotulo}${limpo(l[cP] ?? "")}`, cT >= 0 ? corDoTipo(l[cT] ?? "") : "cinza", detalhe || undefined);
    if (cI < 0 || cE < 0) {
      semClasse.itens.push(cartao);
      return;
    }
    const alta = /^alta/.test(semAcento(l[cI] ?? ""));
    const pouca = /^(nenhum|sem\b|nao ha|pouca|baixa|fraca|-|—|$)/.test(semAcento(limpo(l[cE] ?? "")));
    grupos[(alta ? 0 : 2) + (pouca ? 0 : 1)].itens.push(cartao);
  });
  return semClasse.itens.length ? [...grupos, semClasse] : grupos;
}

/** O sequenciador: uma onda por linha, com o que ela entrega ou, sem isso, as funcionalidades
 *  dela; com a coluna dos cartões, eles ficam no detalhe. */
export function sequenciador(secao: Secao | null): Grupo[] {
  if (!secao) return [];
  const itens = tabelas(secao.corpo)
    .filter((t) => coluna(t[0], /^onda/) >= 0 && [/entrega/, /cartoes/, /^funcionalidades/].some((p) => coluna(t[0], p) >= 0))
    .flatMap((t) => {
      const [cab, ...linhas] = t;
      const cO = coluna(cab, /^onda/);
      // O texto da onda: o que ela entrega; com a coluna dos cartões, nenhum (eles vão para o
      // detalhe); sem as duas, as funcionalidades.
      const [cEntrega, cCartoes] = [coluna(cab, /entrega/), coluna(cab, /cartoes/)];
      const cE = cEntrega >= 0 || cCartoes >= 0 ? cEntrega : coluna(cab, /^funcionalidades/);
      return linhas.map((l) => ({
        texto: [`Onda ${limpo(l[cO] ?? "")}`, cE >= 0 ? limpo(l[cE] ?? "") : ""].filter(Boolean).join(" · "),
        detalhe: cab.map((h, c) => (c !== cO && c !== cE && limpo(l[c] ?? "") ? `${limpo(h)}: ${limpo(l[c])}` : "")).filter(Boolean).join("\n"),
      }));
    })
    .map((o, i) => postIt(`06-s${i}`, o.texto, "rosa", o.detalhe || undefined));
  return [{ titulo: "Sequenciador", itens }];
}
