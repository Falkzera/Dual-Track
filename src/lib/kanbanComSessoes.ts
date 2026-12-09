// O Kanban com as sessões (UC19 e UC12, história H18.1 do mapa): três raias (Fila, Em andamento
// e Feita), com a etapa escrita no cartão em andamento, e cada sessão aberta do Claude no cartão
// da tarefa em que ela trabalha. A coluna de cada cartão continua a das fontes (RN-14, RN-17);
// aqui muda só o jeito de mostrar.

import type { SessaoAoVivo } from "../services/tauriBridge";
import type { KanbanColumnId, UserStoryCard } from "../types";
import { estadoVisivel, sessaoQuieta } from "./sessoes";
import { COLUNAS_DO_KANBAN } from "./telemetria";

export type Raia = "fila" | "andando" | "feita";

export interface RaiaDoKanban {
  id: Raia;
  titulo: string;
  cartoes: UserStoryCard[];
}

/** As etapas de Em andamento, da mais perto de esperar o dono à mais longe. */
const ETAPAS: KanbanColumnId[] = ["HUMAN_APPROVAL", "QA_REVIEW", "CODING_GREEN", "TDD_RED"];

export function raiaDoCartao(c: Pick<UserStoryCard, "column">): Raia {
  return c.column === "BACKLOG" ? "fila" : c.column === "DONE" ? "feita" : "andando";
}

/** A etapa do cartão em andamento (o título e o ponto da coluna dele); fora dele, nenhuma. */
export function etapaDoCartao(c: Pick<UserStoryCard, "column">): { titulo: string; ponto: string } | null {
  if (raiaDoCartao(c) !== "andando") return null;
  const coluna = COLUNAS_DO_KANBAN.find((col) => col.id === c.column);
  return coluna ? { titulo: coluna.title, ponto: coluna.dotColor } : null;
}

/** As três raias, com os cartões na ordem em que vieram; Em andamento por etapa. */
export function raiasDoKanban(cartoes: UserStoryCard[]): RaiaDoKanban[] {
  const da = (raia: Raia) => cartoes.filter((c) => raiaDoCartao(c) === raia);
  const andando = da("andando");
  return [
    { id: "fila", titulo: "Fila", cartoes: da("fila") },
    { id: "andando", titulo: "Em andamento", cartoes: ETAPAS.flatMap((etapa) => andando.filter((c) => c.column === etapa)) },
    { id: "feita", titulo: "Feita", cartoes: da("feita") },
  ];
}

const quantos = (raias: RaiaDoKanban[], id: Raia) => raias.find((r) => r.id === id)?.cartoes.length ?? 0;
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** A Feita começa recolhida, e aberta só quando nada anda nem espera na fila. */
export function feitaAbertaDeInicio(raias: RaiaDoKanban[]): boolean {
  return quantos(raias, "fila") === 0 && quantos(raias, "andando") === 0 && quantos(raias, "feita") > 0;
}

/** A Feita aberta ou recolhida: a escolha do dono, quando ele fez uma; senão, aberta quando nada
 *  anda nem espera, e a que já abriu sozinha não se recolhe sozinha quando algo começa a andar. */
export function feitaAberta(escolha: boolean | null, jaAbriu: boolean, raias: RaiaDoKanban[]): boolean {
  return escolha ?? (jaAbriu || feitaAbertaDeInicio(raias));
}

/** A conta do topo: "2 em andamento · 3 na fila · 1 feita". */
export function resumoDasRaias(raias: RaiaDoKanban[]): string {
  return `${quantos(raias, "andando")} em andamento · ${quantos(raias, "fila")} na fila · ${plural(quantos(raias, "feita"), "feita", "feitas")}`;
}

export interface SessoesNoKanban {
  /** As sessões de cada cartão, pelo id dele. */
  doCartao: Map<string, SessaoAoVivo[]>;
  /** As ativas sem cartão em andamento na worktree delas, ou com mais de um. */
  semCartao: SessaoAoVivo[];
  /** As quietas há mais de 1 h (RN-07), recolhidas no topo. */
  quietas: SessaoAoVivo[];
}

/**
 * Onde cada sessão aparece (RN-23), uma vez só. A ativa vai para o cartão em andamento da
 * worktree em que roda, quando a worktree tem um só. Sem nenhum, ou com mais de um (as
 * histórias de uma onda do diário, que não diz qual delas roda agora), fica sem cartão: o
 * painel não escolhe por ela. A quieta fica recolhida, fora dos cartões.
 */
export function sessoesNoKanban(cartoes: UserStoryCard[], sessoes: SessaoAoVivo[]): SessoesNoKanban {
  const andandoNaPasta = new Map<string, UserStoryCard[]>();
  for (const c of cartoes) {
    if (!c.worktreePath || raiaDoCartao(c) !== "andando") continue;
    andandoNaPasta.set(c.worktreePath, [...(andandoNaPasta.get(c.worktreePath) ?? []), c]);
  }
  const doCartao = new Map<string, SessaoAoVivo[]>();
  const semCartao: SessaoAoVivo[] = [];
  const quietas: SessaoAoVivo[] = [];
  for (const s of sessoes) {
    if (sessaoQuieta(s)) {
      quietas.push(s);
      continue;
    }
    const daPasta = andandoNaPasta.get(s.worktree_root) ?? [];
    if (daPasta.length !== 1) {
      semCartao.push(s);
      continue;
    }
    const id = daPasta[0].id;
    doCartao.set(id, [...(doCartao.get(id) ?? []), s]);
  }
  return { doCartao, semCartao, quietas };
}

/** Alguma das sessões espera o dono agora. */
export function esperaODono(sessoes: SessaoAoVivo[]): boolean {
  return sessoes.some((s) => s.state === "ESPERANDO_VOCE" && !sessaoQuieta(s));
}

/** A conta do topo: esperando você, trabalhando e paradas, só as que têm alguma. */
export function contarSessoes(sessoes: SessaoAoVivo[]) {
  const rotulos = sessoes.map((s) => estadoVisivel(s).rotulo);
  return [
    { rotulo: "esperando você", n: rotulos.filter((r) => r === "Esperando você").length, ponto: "bg-amber-400" },
    { rotulo: "trabalhando", n: rotulos.filter((r) => r.endsWith("rabalhando")).length, ponto: "bg-emerald-400" },
    { rotulo: "parada", n: rotulos.filter((r) => r === "Parada").length, ponto: "bg-zinc-500" },
  ]
    .filter((c) => c.n > 0)
    .map((c) => (c.rotulo === "parada" && c.n > 1 ? { ...c, rotulo: "paradas" } : c));
}

/** As trilhas das raias (grid-template-columns): Em andamento com o dobro das outras e a Feita
 *  recolhida estreita, para as três caberem ao lado do inspetor. */
export function trilhasDasRaias(feitaAberta: boolean): string {
  return `minmax(200px, 1fr) minmax(300px, 2fr) ${feitaAberta ? "minmax(200px, 1fr)" : "minmax(40px, 40px)"}`;
}
