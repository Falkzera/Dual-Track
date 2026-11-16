// O Kanban do projeto, e não de uma pasta. No desenvolvimento contínuo cada onda tem uma
// história e roda numa worktree própria, e o quadro de uma pasta só mostrava um cartão. Aqui
// entram as histórias da onda de cada worktree do repositório (pelo diário) e a fila do mapa.

import type { LiveWorktreeSnapshot } from "../services/tauriBridge";
import type { UserStoryCard } from "../types";
import { COLUNAS_DO_KANBAN, cartoesDaFoto } from "./telemetria";

export interface OndaDaFila {
  numero: number;
  titulo: string;
  quando: string;
  cartoes: { codigo: string; titulo: string }[];
}

const QUANDO_NA_FILA = ["agora", "em seguida"];

/**
 * As ondas do mapa que vêm agora ou em seguida, a de agora primeiro e depois pelo número. O
 * item é o da seção "As ondas por tema": `- **Onda <n> · <título>** (<quando>): Cxx <título>; ...`.
 */
export function filaDoMapa(mapa: string): OndaDaFila[] {
  const ondas: OndaDaFila[] = [];
  for (const linha of mapa.split("\n")) {
    const item = /^- \*\*Onda (\d+) · (.+?)\*\* \(([^)]+)\):\s*(.+)$/.exec(linha.trim());
    if (!item || !QUANDO_NA_FILA.includes(item[3])) continue;
    const cartoes = item[4]
      .split(";")
      .map((parte) => /^(C\d+)\s+(.+)$/.exec(parte.trim()))
      .filter((c): c is RegExpExecArray => c !== null)
      .map((c) => ({ codigo: c[1], titulo: c[2].trim() }));
    ondas.push({ numero: Number(item[1]), titulo: item[2], quando: item[3], cartoes });
  }
  return ondas.sort((a, b) => QUANDO_NA_FILA.indexOf(a.quando) - QUANDO_NA_FILA.indexOf(b.quando) || a.numero - b.numero);
}

const ordem = (c: UserStoryCard) => COLUNAS_DO_KANBAN.findIndex((col) => col.id === c.column);

function cartaoDaFila(onda: OndaDaFila, cartao: { codigo: string; titulo: string }): UserStoryCard {
  return {
    id: `fila-${cartao.codigo}`,
    code: cartao.codigo,
    cardCode: cartao.codigo,
    title: cartao.titulo,
    waveNumber: onda.numero,
    epicTitle: `Onda ${onda.numero} · ${onda.titulo}`,
    storyPoints: 0,
    column: "BACKLOG",
    activeAgent: onda.quando,
    worktreePath: "",
    branchName: "",
    asA: "",
    iWant: "",
    soThat: "",
    originEvidence: "",
    opportunityTitle: "",
    gherkinScenarios: [],
    tasks: [],
    files: [],
    schemaImpact: [],
    screens: [],
    comments: [],
  };
}

/** As histórias de todas as worktrees (a mesma em duas fica na mais adiantada) e, na Fila, os
 *  cartões do mapa que ainda não viraram história em nenhuma delas. */
export function cartoesDoProjeto(fotos: LiveWorktreeSnapshot[], fila: OndaDaFila[]): UserStoryCard[] {
  const historias = new Map<string, UserStoryCard>();
  for (const foto of fotos) {
    for (const cartao of cartoesDaFoto(foto) ?? []) {
      const antes = historias.get(cartao.code);
      if (!antes || ordem(cartao) > ordem(antes)) historias.set(cartao.code, cartao);
    }
  }
  const vistos = new Set([...historias.values()].map((c) => c.cardCode).filter(Boolean));
  const naFila: UserStoryCard[] = [];
  for (const onda of fila) {
    for (const cartao of onda.cartoes) {
      if (vistos.has(cartao.codigo)) continue;
      vistos.add(cartao.codigo);
      naFila.push(cartaoDaFila(onda, cartao));
    }
  }
  return [...historias.values(), ...naFila];
}
