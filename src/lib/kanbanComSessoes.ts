// O Kanban (UC19): três raias (Fila, Em andamento e Feita), com a etapa escrita no cartão em
// andamento (H18.1), e o destaque do cartão da tarefa em que uma sessão do Claude trabalha agora
// (H18.3, RN-23). As sessões em si ficam na aba Sessões (UC12). A coluna de cada cartão continua
// a das fontes (RN-14, RN-17); aqui muda só o jeito de mostrar.

import type { SessaoAoVivo } from "../services/tauriBridge";
import type { KanbanColumnId, UserStoryCard } from "../types";
import { esperandoVoce, estadoVisivel, sessaoQuieta } from "./sessoes";
import { COLUNAS_DO_KANBAN } from "./telemetria";

const rotulo = (n: number, um: string, varios: string) => (n === 1 ? um : varios);
const plural = (n: number, um: string, varios: string) => `${n} ${rotulo(n, um, varios)}`;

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

export type TomDoDestaque = "trabalhando" | "esperando";

export interface Destaque {
  tom: TomDoDestaque;
  /** O estado em palavras, o mesmo da aba Sessões ("Trabalhando", "Esperando você"). */
  rotulo: string;
  /** A sessão que dá o destaque, aberta na aba Sessões pelo clique no cartão. */
  sessao: SessaoAoVivo;
}

/** O destaque que as sessões dão a um cartão: a que espera o dono na frente (a que passou a
 *  esperar por último, a mesma do sino), depois a que trabalha (ou cujo workflow trabalha). A
 *  parada, a desconhecida e a quieta não destacam. */
export function destaqueDasSessoes(sessoes: SessaoAoVivo[]): Destaque | null {
  const vivas = sessoes.filter((s) => !sessaoQuieta(s));
  const espera = esperandoVoce(vivas)[0];
  if (espera) return { tom: "esperando", rotulo: estadoVisivel(espera).rotulo, sessao: espera };
  const trabalha = vivas.find((s) => estadoVisivel(s).rotulo.endsWith("rabalhando"));
  return trabalha ? { tom: "trabalhando", rotulo: estadoVisivel(trabalha).rotulo, sessao: trabalha } : null;
}

export interface DestaquesDoKanban {
  /** O destaque de cada cartão, pelo id dele. */
  doCartao: Map<string, Destaque>;
  /** As sessões que trabalham ou esperam sem um só cartão em andamento na worktree delas. */
  semCartao: SessaoAoVivo[];
}

/**
 * O cartão que cada sessão destaca (RN-23). A sessão destaca o cartão em andamento da worktree
 * em que roda, quando a worktree tem um só. Sem nenhum, ou com mais de um (as histórias de uma
 * onda do diário, que não diz qual delas roda agora), nenhum cartão se destaca, e a sessão que
 * trabalha ou espera conta entre as sem cartão: o painel não escolhe por ela.
 */
export function destaquesDoKanban(cartoes: UserStoryCard[], sessoes: SessaoAoVivo[]): DestaquesDoKanban {
  const andandoNaPasta = new Map<string, UserStoryCard[]>();
  for (const c of cartoes) {
    if (!c.worktreePath || raiaDoCartao(c) !== "andando") continue;
    andandoNaPasta.set(c.worktreePath, [...(andandoNaPasta.get(c.worktreePath) ?? []), c]);
  }
  const doCartao = new Map<string, Destaque>();
  const semCartao: SessaoAoVivo[] = [];
  for (const [pasta, daPasta] of andandoNaPasta) {
    if (daPasta.length !== 1) continue;
    const destaque = destaqueDasSessoes(sessoes.filter((s) => s.worktree_root === pasta));
    if (destaque) doCartao.set(daPasta[0].id, destaque);
  }
  for (const s of sessoes) {
    if (andandoNaPasta.get(s.worktree_root)?.length === 1) continue;
    if (destaqueDasSessoes([s])) semCartao.push(s);
  }
  return { doCartao, semCartao };
}

/** A conta do topo: os cartões sendo feitos agora, os que esperam o dono e as sessões sem
 *  cartão, só as que têm alguma. A das sem cartão fica âmbar quando uma delas espera o dono. */
export function contarDestaques({ doCartao, semCartao }: DestaquesDoKanban) {
  const tons = [...doCartao.values()].map((d) => d.tom);
  const trabalhando = tons.filter((t) => t === "trabalhando").length;
  const semCartaoEspera = esperandoVoce(semCartao).length > 0;
  return [
    { chave: "trabalhando", n: trabalhando, rotulo: rotulo(trabalhando, "sendo feita agora", "sendo feitas agora"), ponto: "bg-emerald-400" },
    { chave: "esperando", n: tons.length - trabalhando, rotulo: "esperando você", ponto: "bg-amber-400" },
    { chave: "semCartao", n: semCartao.length, rotulo: rotulo(semCartao.length, "sessão sem cartão", "sessões sem cartão"), ponto: semCartaoEspera ? "bg-amber-400" : "bg-zinc-500" },
  ].filter((c) => c.n > 0);
}

/** As trilhas das raias (grid-template-columns): Em andamento com o dobro das outras e a Feita
 *  recolhida estreita, para as três caberem ao lado do inspetor. */
export function trilhasDasRaias(feitaAberta: boolean): string {
  return `minmax(200px, 1fr) minmax(300px, 2fr) ${feitaAberta ? "minmax(200px, 1fr)" : "minmax(40px, 40px)"}`;
}
