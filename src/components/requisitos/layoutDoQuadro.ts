// Os frames viram nós do React Flow, cada um no desenho do seu frame no board da oficina:
// colunas lado a lado, a árvore com ligações, os quatro quadrantes das premissas e o story
// map com as atividades em cima. Os post-its são filhos do frame, em posições relativas a ele.

import type { Edge, Node } from "@xyflow/react";
import type { Frame, Grupo, PostIt } from "../../lib/requisitos/quadro";

export const W = 168; // largura do post-it
export const H = 104; // altura do post-it
const G = 14; // espaço entre post-its
const PAD = 28; // margem interna do frame
const TOPO = 78; // o título e o aviso do frame
const TIT = 26; // o título de um grupo
const ENTRE_GRUPOS = 36;
const LINHA_MAXIMA = 7200; // largura em que os frames quebram para a linha de baixo

export type DadosFrame = { frame: Frame };
export type DadosPostIt = { postit: PostIt; grupo: string; frame: Frame };
export type DadosRotulo = { texto: string; vertical?: boolean };
export type DadosArea = { titulo: string; destaque?: boolean };

interface Caixa {
  nos: Node[];
  arestas: Edge[];
  largura: number;
  altura: number;
}

const extensao = (n: number, tamanho: number) => (n <= 0 ? 0 : n * tamanho + (n - 1) * G);

function no(id: string, type: string, x: number, y: number, largura: number, altura: number, data: Record<string, unknown>, pai?: string): Node {
  return {
    id,
    type,
    position: { x, y },
    data,
    width: largura,
    height: altura,
    style: { width: largura, height: altura },
    draggable: false,
    connectable: false,
    selectable: type === "postit",
    ...(pai ? { parentId: pai } : {}),
  };
}

function cartao(frame: Frame, grupo: Grupo, p: PostIt, x: number, y: number, largura = W): Node {
  return no(p.id, "postit", x, y, largura, H, { postit: p, grupo: grupo.titulo, frame }, `frame-${frame.id}`);
}

function colunas(frame: Frame): Caixa {
  const nos: Node[] = [];
  let x = PAD;
  let altura = 0;
  frame.grupos.forEach((grupo, gi) => {
    const n = grupo.itens.length;
    const cols = n <= 4 ? 1 : Math.min(8, Math.ceil(n / 6));
    const linhas = Math.max(1, Math.ceil(n / cols));
    const largura = extensao(cols, W);
    nos.push(no(`${frame.id}-g-${gi}`, "rotulo", x, TOPO, largura, TIT, { texto: grupo.titulo }, `frame-${frame.id}`));
    grupo.itens.forEach((p, i) => nos.push(cartao(frame, grupo, p, x + (i % cols) * (W + G), TOPO + TIT + Math.floor(i / cols) * (H + G))));
    altura = Math.max(altura, TIT + extensao(linhas, H));
    x += largura + ENTRE_GRUPOS;
  });
  return { nos, arestas: [], largura: x - ENTRE_GRUPOS + PAD, altura: TOPO + altura + PAD };
}

function arvore(frame: Frame): Caixa {
  const [resultados, oportunidades, solucoes] = ["Resultado", "Oportunidades", "Soluções"].map(
    (t) => frame.grupos.find((g) => g.titulo === t) ?? { titulo: t, itens: [] }
  );
  const filhos = (id: string) => solucoes.itens.filter((s) => frame.ligacoes.some(([de, para]) => de === id && para === s.id));
  const nos: Node[] = [];
  const yO = TOPO + H + 70;
  const yS = yO + H + 70;
  let x = PAD;
  for (const o of oportunidades.itens) {
    const sol = filhos(o.id);
    const bloco = Math.max(W, extensao(sol.length, W));
    nos.push(cartao(frame, oportunidades, o, x + (bloco - W) / 2, yO));
    sol.forEach((s, j) => nos.push(cartao(frame, solucoes, s, x + j * (W + G), yS)));
    x += bloco + 48;
  }
  const largura = Math.max(x - 48 + PAD, PAD * 2 + extensao(resultados.itens.length, 2 * W + G));
  const larguraR = extensao(resultados.itens.length, 2 * W + G);
  resultados.itens.forEach((r, i) => nos.push(cartao(frame, resultados, r, (largura - larguraR) / 2 + i * (2 * W + 2 * G), TOPO, 2 * W + G)));
  const arestas: Edge[] = frame.ligacoes.map(([de, para]) => ({
    id: `${de}->${para}`,
    source: de,
    target: para,
    type: "smoothstep",
    style: { stroke: "#5b6275", strokeWidth: 1.5 },
  }));
  return { nos, arestas, largura, altura: (solucoes.itens.length ? yS + H : oportunidades.itens.length ? yO + H : TOPO + H) + PAD };
}

// Importância no eixo vertical (alta em cima) e evidência no horizontal (muita à esquerda).
const POSICAO: Record<string, [number, number]> = {
  "Importante, com evidência": [0, 0],
  "Testar primeiro": [1, 0],
  "Menos importante, com evidência": [0, 1],
  "Menos importante, pouca evidência": [1, 1],
};

function quadrantes(frame: Frame): Caixa {
  const nos: Node[] = [];
  const pai = `frame-${frame.id}`;
  const quadros = frame.grupos.filter((g) => POSICAO[g.titulo]);
  const maior = Math.max(1, ...quadros.map((g) => g.itens.length));
  const cols = 3;
  const qW = extensao(cols, W) + 32;
  const qH = TIT + extensao(Math.ceil(maior / cols), H) + 32;
  const x0 = PAD + 34;
  for (const g of quadros) {
    const [c, l] = POSICAO[g.titulo];
    const [qx, qy] = [x0 + c * (qW + G), TOPO + l * (qH + G)];
    nos.push(no(`${frame.id}-q-${c}${l}`, "area", qx, qy, qW, qH, { titulo: g.titulo, destaque: g.destaque }, pai));
    g.itens.forEach((p, i) => nos.push(cartao(frame, g, p, qx + 16 + (i % cols) * (W + G), qy + TIT + 8 + Math.floor(i / cols) * (H + G))));
  }
  const yBase = TOPO + 2 * qH + G;
  nos.push(no(`${frame.id}-eixo-i`, "rotulo", PAD - 6, TOPO, 30, 2 * qH + G, { texto: "Importância · alta em cima", vertical: true }, pai));
  nos.push(no(`${frame.id}-eixo-e`, "rotulo", x0, yBase + 8, 2 * qW + G, TIT, { texto: "Evidência · muita à esquerda, pouca à direita" }, pai));
  let altura = yBase + 8 + TIT;
  for (const [gi, g] of frame.grupos.filter((g) => !POSICAO[g.titulo]).entries()) {
    nos.push(no(`${frame.id}-g-${gi}`, "rotulo", x0, altura + 16, 2 * qW + G, TIT, { texto: g.titulo }, pai));
    g.itens.forEach((p, i) => nos.push(cartao(frame, g, p, x0 + (i % 6) * (W + G), altura + 16 + TIT + Math.floor(i / 6) * (H + G))));
    altura += 16 + TIT + extensao(Math.ceil(g.itens.length / 6), H);
  }
  return { nos, arestas: [], largura: x0 + 2 * qW + G + PAD, altura: altura + PAD };
}

// Uma célula (fatia × atividade) vira um post-it só, com os cartões dela em linhas. Um cartão
// por post-it empilhava 161 post-its numa coluna altíssima; o detalhe fica na aba Story map.
function linhas(frame: Frame): Caixa {
  const nos: Node[] = [];
  const pai = `frame-${frame.id}`;
  const atividades = frame.colunas ?? [];
  const ROTULO = 180;
  const x0 = PAD + ROTULO + G;
  let y = TOPO;
  for (const [gi, g] of frame.grupos.entries()) {
    nos.push(no(`${frame.id}-l-${gi}`, "rotulo", PAD, y, ROTULO, H, { texto: g.titulo }, pai));
    atividades.forEach((_, c) => {
      const cartoes = g.itens.filter((p) => p.coluna === c);
      if (cartoes.length === 0) return;
      const celula: PostIt = {
        ...cartoes[0],
        id: `${frame.id}-c-${gi}-${c}`,
        texto: cartoes.map((p) => p.texto).join("\n"),
        detalhe: cartoes.map((p) => p.detalhe ?? p.texto).join("\n"),
      };
      nos.push(cartao(frame, g, celula, x0 + c * (W + G), y));
    });
    y += H + G;
  }
  return { nos, arestas: [], largura: x0 + extensao(atividades.length, W) + PAD, altura: y - G + PAD };
}

function caixaDoFrame(frame: Frame): Caixa {
  if (frame.vazio) return { nos: [], arestas: [], largura: 560, altura: TOPO + 90 };
  if (frame.desenho === "arvore") return arvore(frame);
  if (frame.desenho === "quadrantes") return quadrantes(frame);
  if (frame.desenho === "linhas") return linhas(frame);
  return colunas(frame);
}

const DIAMANTE_DA_SOLUCAO = new Set(["desenvolver", "entregar"]);

/** Duas faixas, como os dois diamantes: o problema em cima (descobrir e definir) e a solução
 *  embaixo (desenvolver e entregar). Dentro da faixa, da esquerda para a direita. */
export function layoutDoQuadro(frames: Frame[]): { nos: Node[]; arestas: Edge[] } {
  const nos: Node[] = [];
  const arestas: Edge[] = [];
  let [x, y, alturaDaLinha] = [0, 0, 0];
  let naSolucao = false;
  for (const frame of frames) {
    const caixa = caixaDoFrame(frame);
    const largura = Math.max(caixa.largura, 560);
    const mudouDeDiamante = !naSolucao && DIAMANTE_DA_SOLUCAO.has(frame.fase);
    if (mudouDeDiamante) naSolucao = true;
    if (x > 0 && (mudouDeDiamante || x + largura > LINHA_MAXIMA)) {
      [x, y, alturaDaLinha] = [0, y + alturaDaLinha + 220, 0];
    }
    nos.push(no(`frame-${frame.id}`, "frame", x, y, largura, caixa.altura, { frame }));
    nos.push(...caixa.nos);
    arestas.push(...caixa.arestas);
    x += largura + 180;
    alturaDaLinha = Math.max(alturaDaLinha, caixa.altura);
  }
  return { nos, arestas };
}
