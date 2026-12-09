// O quadro dos requisitos: os frames de uma oficina de discovery (matriz CSD, falas,
// persona, árvore, premissas, Lean Inception, story map e métricas) montados a partir do
// documento de produto e do mapa de histórias da pasta lida. O quadro só desenha o que está
// escrito: seção que falta vira frame vazio com o aviso de onde ela deveria estar.

import {
  acharSecao,
  itensDaCelula,
  limpo,
  porVirgula,
  secoes,
  semAcento,
  tabelas,
  textosEmOrdem,
  type Doc,
  type Secao,
} from "./markdown";

export type { Doc } from "./markdown";
export type Cor = "rosa" | "verde" | "amarelo" | "vermelho" | "laranja" | "ciano" | "roxo" | "cinza";
export type Fase = "descobrir" | "definir" | "desenvolver" | "entregar";
export type Desenho = "colunas" | "arvore" | "quadrantes" | "linhas";

export interface PostIt {
  id: string;
  texto: string;
  detalhe?: string;
  cor: Cor;
  /** No story map, a atividade (coluna) em que o cartão fica. */
  coluna?: number;
}

export interface Grupo {
  titulo: string;
  itens: PostIt[];
  destaque?: boolean;
}

export interface Frame {
  id: string;
  titulo: string;
  fase: Fase;
  desenho: Desenho;
  fonte: string;
  vazio: boolean;
  /** O que falta nos documentos para o frame ficar completo. Vazio quando não falta nada. */
  aviso: string;
  /** Cada seção que o frame procura: o documento (null quando não existe), se achou e qual se espera. */
  pecas: { arquivo: string | null; achou: boolean; nome: string; esperado: string }[];
  grupos: Grupo[];
  ligacoes: [string, string][];
  /** No story map, as atividades do usuário, da esquerda para a direita. */
  colunas?: string[];
}

const PRODUTO_ESPERADO = "docs/produto.md ou docs/00-produto.md";
const MAPA_ESPERADO = "docs/mapa-de-historias.md ou docs/02-mapa-de-historias.md";

/** Uma peça do frame: a seção que se procura, como ela se chama no aviso, e o documento. */
interface Peca {
  secao: Secao | null;
  nome: string;
  doc: Doc | null;
  esperado: string;
}

function peca(doc: Doc | null, padrao: RegExp, nome: string, esperado: string): Peca {
  return { secao: acharSecao(doc, padrao), nome, doc, esperado };
}

function avisoDoQueFalta(pecas: Peca[]): string {
  const faltam = pecas.filter((p) => !p.secao);
  const semDoc = [...new Set(faltam.filter((p) => !p.doc).map((p) => p.esperado))];
  const semSecao = faltam.filter((p) => p.doc).map((p) => `a seção ${p.nome} em ${p.doc?.arquivo}`);
  return [...semDoc.map((e) => `o documento ${e}`), ...semSecao].map((f) => `Falta ${f}.`).join(" ");
}

function frame(
  id: string,
  titulo: string,
  fase: Fase,
  desenho: Desenho,
  pecas: Peca[],
  grupos: Grupo[],
  ligacoes: [string, string][] = []
): Frame {
  const fonte = pecas
    .filter((p) => p.secao && p.doc)
    .map((p) => `${p.doc?.arquivo} › ${p.nome.split(" ou ")[0]}`)
    .join(" · ");
  return {
    id,
    titulo,
    fase,
    desenho,
    fonte,
    vazio: grupos.every((g) => g.itens.length === 0),
    aviso: avisoDoQueFalta(pecas),
    pecas: pecas.map((p) => ({ arquivo: p.doc?.arquivo ?? null, achou: !!p.secao, nome: p.nome, esperado: p.esperado })),
    grupos,
    ligacoes,
  };
}

/** Os grupos da seção, por subseção `###`: a tabela com a coluna de rótulo (`| | Certeza | Fonte |`)
 *  vira um grupo com um cartão por linha e as outras colunas no detalhe; a sem rótulo (É, Não é),
 *  um grupo por coluna; a subseção sem tabela, um grupo com os itens dela. */
function gruposPorColuna(secao: Secao | null, prefixo: string): Grupo[] {
  if (!secao) return [];
  const sub = secoes(secao.corpo, 3);
  const grupos: Grupo[] = [];
  const id = () => `${prefixo}-${grupos.length}`;
  for (const s of sub.length ? sub : [secao]) {
    const daSecao = tabelas(s.corpo);
    if (!daSecao.length && sub.length) grupos.push({ titulo: s.titulo, itens: textosEmOrdem(s.corpo).map((t, i) => postIt(`${id()}-${i}`, t)) });
    for (const tabela of daSecao) {
      const [cabecalho, ...linhas] = tabela;
      if (!limpo(cabecalho[0] ?? "") && cabecalho.length > 1) {
        grupos.push({ titulo: limpo(cabecalho[1]), itens: cartoesDasLinhas(tabela, id()) });
        continue;
      }
      cabecalho.forEach((titulo, c) => {
        const itens = linhas.flatMap((l) => itensDaCelula(l[c] ?? ""));
        grupos.push({ titulo: limpo(titulo), itens: itens.map((texto, i) => postIt(`${id()}-${i}`, texto)) });
      });
    }
  }
  if (grupos.length) return grupos;
  return [{ titulo: secao.titulo, itens: textosEmOrdem(secao.corpo).map((t, i) => postIt(`${prefixo}-0-${i}`, t)) }];
}

function postIt(id: string, texto: string, cor: Cor = "rosa", detalhe?: string): PostIt {
  return detalhe ? { id, texto, cor, detalhe } : { id, texto, cor };
}

/** As linhas de uma tabela como cartões: o rótulo curto (J1, P1) na frente do texto principal. */
function cartoesDasLinhas(tabela: string[][], prefixo: string, cor: Cor = "rosa"): PostIt[] {
  const [cabecalho, ...linhas] = tabela;
  const comRotulo = !limpo(cabecalho[0] ?? "");
  return linhas.map((l, i) => {
    const texto = comRotulo ? `${limpo(l[0] ?? "")} ${limpo(l[1] ?? "")}` : `${limpo(l[0] ?? "")}: ${limpo(l[1] ?? "")}`;
    const resto = cabecalho
      .map((h, c) => (c > 1 && limpo(l[c] ?? "") ? `${limpo(h)}: ${limpo(l[c])}` : ""))
      .filter(Boolean)
      .join("\n");
    return postIt(`${prefixo}-${i}`, texto.trim(), cor, resto || undefined);
  });
}

/** Tabelas linha a linha e o texto corrido da seção, num grupo só. */
function grupoPorLinha(secao: Secao | null, titulo: string, prefixo: string): Grupo[] {
  if (!secao) return [];
  const linhas = tabelas(secao.corpo).flatMap((t, n) => cartoesDasLinhas(t, `${prefixo}-t${n}`));
  const textos = textosEmOrdem(secao.corpo).map((t, i) => postIt(`${prefixo}-p${i}`, t));
  return [{ titulo, itens: [...textos, ...linhas] }];
}

export function coluna(cabecalho: string[], padrao: RegExp): number {
  return cabecalho.findIndex((h) => padrao.test(semAcento(h)));
}

function arvore(secao: Secao | null): { grupos: Grupo[]; ligacoes: [string, string][] } {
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
    const comRotulo = c > 0 && !limpo(tabela[0][0]);
    tabela.slice(1).forEach((l, i) => {
      const id = `04-o${i}`;
      oportunidades.push(postIt(id, `${comRotulo ? `${limpo(l[0])} ` : ""}${limpo(l[c] ?? "")}`.trim()));
      const atende = l[c + 1] ?? "";
      const partes = atende.includes(" · ") ? itensDaCelula(atende) : porVirgula(atende);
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

function premissas(secao: Secao | null): Grupo[] {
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
    const rotulo = cP > 0 && !limpo(cab[0]) ? `${limpo(l[0])} ` : "";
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

export function corDaConfianca(confianca: string): Cor {
  const c = semAcento(confianca);
  if (c.startsWith("verde")) return "verde";
  if (c.startsWith("amarel")) return "amarelo";
  if (c.startsWith("vermelh")) return "vermelho";
  return "cinza";
}

/** Um cartão da revisão das funcionalidades: o esforço (E), o valor de negócio ($), o valor
 *  para quem usa (♥) e a confiança, que dá a cor. */
export interface CartaoRevisado {
  codigo: string;
  titulo: string;
  oQueE: string;
  atividade: string;
  origem: string;
  esforco: string;
  valor: string;
  amor: string;
  confianca: string;
  onda: string;
  cor: Cor;
}

export const SECAO_DA_REVISAO = /^(o )?backlog|^(a )?revisao das funcionalidades/;

function cartoesRevisados(secao: Secao | null): CartaoRevisado[] {
  const tabela = secao && tabelas(secao.corpo).find((t) => coluna(t[0], /cartao/) >= 0);
  if (!tabela) return [];
  const [cab, ...linhas] = tabela;
  const [cC, cA, cQ, cE, cD, cV, cConf, cO, cOr] = [/cartao/, /atividade/, /o que e/, /^e$/, /^\$$/, /^♥$/, /confianca/, /^onda/, /^origem/].map((p) => coluna(cab, p));
  return linhas.map((l) => {
    const valor = (c: number) => (c >= 0 ? limpo(l[c] ?? "") : "");
    const oQueE = valor(cQ);
    return {
      codigo: valor(cC),
      titulo: oQueE.split(". ")[0].replace(/\.$/, ""),
      oQueE,
      atividade: valor(cA),
      origem: valor(cOr),
      esforco: valor(cE),
      valor: valor(cD),
      amor: valor(cV),
      confianca: valor(cConf),
      onda: valor(cO),
      cor: corDaConfianca(valor(cConf)),
    };
  });
}

/** Os cartões revisados do mapa, pelo código (C01...). Vazio quando o mapa não tem a revisão. */
export function revisaoDoMapa(mapa: Doc | null): Map<string, CartaoRevisado> {
  return new Map(cartoesRevisados(acharSecao(mapa, SECAO_DA_REVISAO)).map((c) => [c.codigo, c]));
}

function revisao(secao: Secao | null): Grupo[] {
  const cartoes = cartoesRevisados(secao);
  if (!cartoes.length) return [];
  const itens = cartoes.map((c, i) => {
    const notas = [c.esforco, c.valor, c.amor].filter(Boolean).join(" · ");
    const detalhe = [c.atividade, `${notas} · confiança ${c.confianca || "?"} · onda ${c.onda || "?"}`].filter(Boolean).join("\n");
    return postIt(`06-f${i}`, `${c.codigo} ${c.oQueE}`.trim(), c.cor, detalhe);
  });
  return [{ titulo: "Funcionalidades revisadas", itens }];
}

function sequenciador(secao: Secao | null): Grupo[] {
  if (!secao) return [];
  const itens = tabelas(secao.corpo)
    .filter((t) => coluna(t[0], /^onda/) >= 0 && (coluna(t[0], /entrega/) >= 0 || coluna(t[0], /cartoes/) >= 0))
    .flatMap((t) => {
      const [cab, ...linhas] = t;
      const [cO, cE] = [coluna(cab, /^onda/), coluna(cab, /entrega/)];
      return linhas.map((l) => ({
        texto: [`Onda ${limpo(l[cO] ?? "")}`, cE >= 0 ? limpo(l[cE] ?? "") : ""].filter(Boolean).join(" · "),
        detalhe: cab.map((h, c) => (c !== cO && c !== cE && limpo(l[c] ?? "") ? `${limpo(h)}: ${limpo(l[c])}` : "")).filter(Boolean).join("\n"),
      }));
    })
    .map((o, i) => postIt(`06-s${i}`, o.texto, "rosa", o.detalhe || undefined));
  return [{ titulo: "Sequenciador", itens }];
}

export interface StoryMap {
  atividades: string[];
  fatias: { rotulo: string; celulas: string[][] }[];
}

/** A tabela do story map: as atividades no cabeçalho e uma fatia por linha. */
export function storyMapDoMapa(mapa: Doc | null): StoryMap | null {
  const secao = acharSecao(mapa, /^(o )?story map/);
  const tabela = secao ? tabelas(secao.corpo)[0] : undefined;
  if (!tabela) return null;
  const [cab, ...linhas] = tabela;
  const atividades = cab.slice(1).map(limpo);
  const fatias = linhas.map((l) => ({
    rotulo: limpo(l[0] ?? ""),
    celulas: atividades.map((_, c) => itensDaCelula(l[c + 1] ?? "")),
  }));
  return { atividades, fatias };
}

function storyMapFrame(mapa: Doc | null): Frame {
  const p = peca(mapa, /^(o )?story map/, "## O story map", MAPA_ESPERADO);
  const sm = storyMapDoMapa(mapa);
  const grupos: Grupo[] = sm
    ? [
        { titulo: "Atividades", itens: sm.atividades.map((a, c) => ({ ...postIt(`07-a${c}`, a, "roxo"), coluna: c })) },
        ...sm.fatias.map((f, r) => ({
          titulo: f.rotulo,
          itens: f.celulas.flatMap((cel, c) => cel.map((t, i) => ({ ...postIt(`07-${r}-${c}-${i}`, t), coluna: c }))),
        })),
      ]
    : [];
  return { ...frame("07", "07 · Story map", "entregar", "linhas", [p], grupos), colunas: sm?.atividades ?? [] };
}

/** Os oito frames, de 01 a 08, a partir do documento de produto e do mapa (qualquer um pode faltar). */
export function montarQuadro(produto: Doc | null, mapa: Doc | null): Frame[] {
  const P = (padrao: RegExp, nome: string) => peca(produto, padrao, nome, PRODUTO_ESPERADO);
  const M = (padrao: RegExp, nome: string) => peca(mapa, padrao, nome, MAPA_ESPERADO);

  const csd = P(/^(matriz csd|csd\b|certezas)/, "## Matriz CSD");
  const falas = P(/^(a primeira conversa|evidencias|falas|entrevistas|sintese)/, "## A primeira conversa ou ## Falas");
  const paraQuem = P(/^(para quem|personas?\b)/, "## Para quem ou ## Persona");
  const jobs = P(/^job stories/, "## Job stories");
  const oport = P(/^(resultado e oportunidades|arvore de oportunidades|oportunidades)/, "## Resultado e oportunidades");
  const prem = P(/^premissas/, "## Premissas");
  const visao = P(/^visao\b/, "## Visão");
  const limites = P(/^(e, nao e|e e nao e)|nao faz/, "## É, não é, faz, não faz");
  const backlog = M(SECAO_DA_REVISAO, "## O backlog ou ## A revisão das funcionalidades");
  const ondas = M(/^(as )?ondas\b/, "## As ondas");
  const metricas = P(/^metricas/, "## Métricas");
  const a = arvore(oport.secao);

  return [
    frame("01", "01 · Matriz CSD", "descobrir", "colunas", [csd], gruposPorColuna(csd.secao, "01")),
    frame("02", "02 · Falas e síntese", "descobrir", "colunas", [falas], grupoPorLinha(falas.secao, falas.secao?.titulo ?? "Falas", "02")),
    frame("03", "03 · Persona e job stories", "definir", "colunas", [paraQuem, jobs], [
      ...grupoPorLinha(paraQuem.secao, "Para quem", "03p"),
      ...grupoPorLinha(jobs.secao, "Job stories", "03j"),
    ]),
    frame("04", "04 · Árvore de oportunidades", "definir", "arvore", [oport], a.grupos, a.ligacoes),
    frame("05", "05 · Mapa de premissas", "definir", "quadrantes", [prem], premissas(prem.secao)),
    frame("06", "06 · Lean Inception", "desenvolver", "colunas", [visao, limites, backlog, ondas], [
      ...(visao.secao ? [{ titulo: "Visão", itens: textosEmOrdem(visao.secao.corpo).map((t, i) => postIt(`06-v${i}`, t, "roxo")) }] : []),
      ...gruposPorColuna(limites.secao, "06b"),
      ...revisao(backlog.secao),
      ...sequenciador(ondas.secao),
    ]),
    storyMapFrame(mapa),
    frame("08", "08 · Métricas", "entregar", "colunas", [metricas], grupoPorLinha(metricas.secao, "Métricas", "08")),
  ];
}

/** A visão e o "para quem" do produto, que entram no contexto do agente. Vazio quando não há. */
export function contextoDoProduto(produto: Doc | null): { visao: string; paraQuem: string } {
  const primeiro = (padrao: RegExp) => {
    const s = acharSecao(produto, padrao);
    return s ? textosEmOrdem(s.corpo)[0] ?? "" : "";
  };
  return { visao: primeiro(/^visao\b/), paraQuem: primeiro(/^(para quem|personas?\b)/) };
}
