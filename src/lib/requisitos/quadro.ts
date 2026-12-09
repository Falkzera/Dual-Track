// O quadro dos requisitos: os frames de uma oficina de discovery (matriz CSD, falas,
// persona, árvore, premissas, Lean Inception, story map e métricas) montados a partir do
// documento de produto, do de discovery e do mapa de histórias da pasta lida. O quadro só
// desenha o que está escrito: a parte que não está fica pendente, com o aviso de onde ela
// deveria estar (RN-24).

import { acharParte, acharSecao, itensDaCelula, limpo, secaoDasTabelas, tabelas, textosEmOrdem, type Doc, type Secao } from "./markdown";
import {
  arvore,
  coluna,
  corDaConfianca,
  gruposDasFalas,
  gruposDasFuncionalidades,
  grupoPorLinha,
  gruposPorColuna,
  postIt,
  premissas,
  sequenciador,
} from "./gruposDoQuadro";

export type { Doc } from "./markdown";
export { coluna, corDaConfianca } from "./gruposDoQuadro";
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

/** Uma parte que o frame procura: onde ela está (ou deveria estar) e se está escrita. */
export interface ParteDoFrame {
  /** O documento em que a parte está ou, pendente, o primeiro que existe dos que podem tê-la; null quando nenhum existe. */
  arquivo: string | null;
  achou: boolean;
  /** Achou a parte e ela tem algo que o quadro lê; só então ela conta como escrita (RN-24). */
  escrita: boolean;
  /** Como o aviso chama a parte (`## Matriz CSD`). */
  nome: string;
  /** Como a parte foi achada (`a seção ## Matriz CSD`, `a parte **Visão**`); null quando não foi. */
  onde: string | null;
  /** O nome curto, no Diamante (Matriz CSD). */
  rotulo: string;
  /** Os documentos que podem ter a parte, quando nenhum existe. */
  esperado: string;
  /** A linha em que a parte começa no documento; null quando está pendente. */
  linha: number | null;
}

export interface Frame {
  id: string;
  titulo: string;
  fase: Fase;
  desenho: Desenho;
  fonte: string;
  vazio: boolean;
  /** O que está pendente nos documentos para o frame ficar completo. Vazio quando não falta nada. */
  aviso: string;
  pecas: ParteDoFrame[];
  grupos: Grupo[];
  ligacoes: [string, string][];
  /** No story map, as atividades do usuário, da esquerda para a direita. */
  colunas?: string[];
}

const PRODUTO_ESPERADO = "docs/produto.md ou docs/00-produto.md";
const DISCOVERY_ESPERADO = "docs/discovery.md ou docs/produto.md";
const MAPA_ESPERADO = "docs/mapa-de-historias.md ou docs/02-mapa-de-historias.md";

/** Uma peça do frame: a parte que se procura, como ela se chama, o documento e, quando ela não
 *  é uma seção nem uma parte em negrito, como a fonte a descreve. */
interface Peca {
  secao: Secao | null;
  nome: string;
  rotulo: string;
  doc: Doc | null;
  esperado: string;
  fonte?: string;
}

type Achar = (doc: Doc | null, padrao: RegExp) => Secao | null;

/** A parte procurada nos documentos, na ordem, e em cada um pelos padrões, na ordem (RN-24).
 *  Sem ela, o primeiro documento que existe é onde ela deveria estar. */
function peca(docs: (Doc | null)[], padroes: RegExp | RegExp[], nome: string, rotulo: string, esperado: string, achar: Achar = acharParte): Peca {
  for (const doc of docs) {
    for (const padrao of [padroes].flat()) {
      const secao = achar(doc, padrao);
      if (secao) return { secao, nome, rotulo, doc, esperado };
    }
  }
  return { secao: null, nome, rotulo, doc: docs.find((d): d is Doc => d !== null) ?? null, esperado };
}

/** Das opções para a mesma parte, a primeira com algo que o quadro leia; sem nenhuma, a primeira
 *  achada, para o aviso de vazia; sem nenhuma achada, a primeira, para o aviso de pendente. */
function escolher(...opcoes: [Peca, Grupo[]][]): [Peca, Grupo[]] {
  return opcoes.find(([p, g]) => p.secao && g.some((x) => x.itens.length > 0)) ?? opcoes.find(([p]) => p.secao) ?? opcoes[0];
}

const ondeAchou = (p: Peca) => p.fonte ?? (p.secao?.negrito ? `**${p.secao.titulo}**` : `## ${p.secao?.titulo}`);

/** `a seção ## X`, `a parte **X**` ou, para as tabelas achadas pelo cabeçalho, `a parte das tabelas É e Faz`. */
const descrever = (texto: string) => (texto.startsWith("##") ? `a seção ${texto}` : texto.startsWith("**") ? `a parte ${texto}` : `a parte das ${texto}`);

function avisoDoQuePende(partes: [Peca, boolean][]): string {
  const faltam = partes.filter(([p]) => !p.secao).map(([p]) => p);
  const semDoc = [...new Set(faltam.filter((p) => !p.doc).map((p) => p.esperado))];
  const semSecao = faltam.filter((p) => p.doc).map((p) => `${descrever(p.nome)} em ${p.doc?.arquivo}`);
  const vazias = partes
    .filter(([p, escrita]) => p.secao && !escrita)
    .map(([p]) => `${descrever(ondeAchou(p))} em ${p.doc?.arquivo} está vazia ou noutro formato`);
  return [...semDoc.map((e) => `o documento ${e}`), ...semSecao, ...vazias].map((f) => `Pendente: ${f}.`).join(" ");
}

/** O frame, com cada peça e os post-its que saíram dela. */
function frame(
  id: string,
  titulo: string,
  fase: Fase,
  desenho: Desenho,
  partes: [Peca, Grupo[]][],
  ligacoes: [string, string][] = []
): Frame {
  const grupos = partes.flatMap(([, g]) => g);
  const comEscrita = partes.map(([p, g]): [Peca, boolean] => [p, !!p.secao && g.some((x) => x.itens.length > 0)]);
  const fonte = partes
    .filter(([p]) => p.secao && p.doc)
    .map(([p]) => `${p.doc?.arquivo} › ${ondeAchou(p)}`)
    .join(" · ");
  return {
    id,
    titulo,
    fase,
    desenho,
    fonte,
    vazio: grupos.every((g) => g.itens.length === 0),
    aviso: avisoDoQuePende(comEscrita),
    pecas: comEscrita.map(([p, escrita]) => ({
      arquivo: p.doc?.arquivo ?? null,
      achou: !!p.secao,
      escrita,
      nome: p.nome,
      onde: p.secao ? descrever(ondeAchou(p)) : null,
      rotulo: p.rotulo,
      esperado: p.esperado,
      linha: p.secao?.linha ?? null,
    })),
    grupos,
    ligacoes,
  };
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
  const p = peca([mapa], /^(o )?story map/, "## O story map", "Story map", MAPA_ESPERADO, acharSecao);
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
  return { ...frame("07", "07 · Story map", "entregar", "linhas", [[p, grupos]]), colunas: sm?.atividades ?? [] };
}

/** Os oito frames, de 01 a 08, a partir do documento de produto, do mapa e do de discovery
 *  (qualquer um pode faltar). A CSD e as falas vêm primeiro do discovery; o mapa, só pelos
 *  títulos, porque o formato dele em outras partes fica com o C52 (RN-24). */
export function montarQuadro(produto: Doc | null, mapa: Doc | null, discovery: Doc | null): Frame[] {
  const P = (padrao: RegExp, nome: string, rotulo: string) => peca([produto], padrao, nome, rotulo, PRODUTO_ESPERADO);
  const D = (padroes: RegExp | RegExp[], nome: string, rotulo: string) => peca([discovery, produto], padroes, nome, rotulo, DISCOVERY_ESPERADO);
  const M = (padrao: RegExp, nome: string, rotulo: string) => peca([mapa], padrao, nome, rotulo, MAPA_ESPERADO, acharSecao);

  const csd = D(/^(matriz csd|csd\b|certezas)/, "## Matriz CSD", "Matriz CSD");
  // O registro das conversas vem antes de uma seção de entrevistas, que pode ser o roteiro.
  const falas = D(
    [/^registro( das (falas|conversas|entrevistas))?$/, /^(a primeira conversa|evidencias|falas|entrevistas|sintese)/],
    "## A primeira conversa, ## Falas ou ## Registro",
    "Falas"
  );
  const paraQuem = P(/^(para quem|personas?\b)/, "## Para quem ou ## Persona", "Persona");
  const jobs = P(/^job stories/, "## Job stories ou a parte **Job stories**", "Job stories");
  const oport = P(/^(resultado e oportunidades|arvore de oportunidades|oportunidades|resultado esperado)/, "## Resultado e oportunidades ou a parte **Resultado esperado.**", "Oportunidades");
  const prem = P(/^premissas/, "## Premissas", "Premissas");
  const visao = P(/^visao\b/, "## Visão ou a parte **Visão.**", "Visão");
  const limitesPorTitulo = P(/^(e, nao e|e e nao e)|nao faz/, "## É, não é, faz, não faz", "É, não é, faz, não faz");
  const limitesPorTabela = secaoDasTabelas(produto, "É, não é, faz, não faz", /^(e|faz)$/);
  const limites = limitesPorTitulo.secao || !limitesPorTabela ? limitesPorTitulo : { ...limitesPorTitulo, secao: limitesPorTabela, fonte: "tabelas É e Faz" };
  const revisaoDoBacklog = M(SECAO_DA_REVISAO, "## O backlog ou ## A revisão das funcionalidades", "Funcionalidades");
  const funcionalidades = P(/^(as )?funcionalidades$/, "**Funcionalidades.**", "Funcionalidades");
  const backlog = escolher([revisaoDoBacklog, revisao(revisaoDoBacklog.secao)], [funcionalidades, gruposDasFuncionalidades(funcionalidades.secao)]);
  const [ondasDoMapa, sequenciadorDoProduto] = [M(/^(as )?ondas\b/, "## As ondas", "Ondas"), P(/^sequenciador\b/, "**Sequenciador.**", "Ondas")];
  const ondas = escolher([ondasDoMapa, sequenciador(ondasDoMapa.secao)], [sequenciadorDoProduto, sequenciador(sequenciadorDoProduto.secao)]);
  const metricas = P(/^metricas/, "## Métricas ou a parte **Métricas**", "Métricas");
  const a = arvore(oport.secao, funcionalidades.secao);

  return [
    frame("01", "01 · Matriz CSD", "descobrir", "colunas", [[csd, gruposPorColuna(csd.secao, "01")]]),
    frame("02", "02 · Falas e síntese", "descobrir", "colunas", [[falas, gruposDasFalas(falas.secao, falas.secao?.titulo ?? "Falas")]]),
    frame("03", "03 · Persona e job stories", "definir", "colunas", [
      [paraQuem, grupoPorLinha(paraQuem.secao, "Para quem", "03p")],
      [jobs, grupoPorLinha(jobs.secao, "Job stories", "03j")],
    ]),
    frame("04", "04 · Árvore de oportunidades", "definir", "arvore", [[oport, a.grupos]], a.ligacoes),
    frame("05", "05 · Mapa de premissas", "definir", "quadrantes", [[prem, premissas(prem.secao)]]),
    frame("06", "06 · Lean Inception", "desenvolver", "colunas", [
      [visao, visao.secao ? [{ titulo: "Visão", itens: textosEmOrdem(visao.secao.corpo).map((t, i) => postIt(`06-v${i}`, t, "roxo")) }] : []],
      [limites, gruposPorColuna(limites.secao, "06b")],
      backlog,
      ondas,
    ]),
    storyMapFrame(mapa),
    frame("08", "08 · Métricas", "entregar", "colunas", [[metricas, grupoPorLinha(metricas.secao, "Métricas", "08")]]),
  ];
}

/** A visão e o "para quem" do produto, que entram no contexto do agente. Vazio quando não há. */
export function contextoDoProduto(produto: Doc | null): { visao: string; paraQuem: string } {
  const primeiro = (padrao: RegExp) => {
    const s = acharParte(produto, padrao);
    return s ? textosEmOrdem(s.corpo)[0] ?? "" : "";
  };
  return { visao: primeiro(/^visao\b/), paraQuem: primeiro(/^(para quem|personas?\b)/) };
}
