// Converte a foto que o Rust tira da worktree (mapa + diário + git) nos cartões do Kanban.
// Antes os cartões eram as quatro histórias fixas da Onda 30, e a telemetria só trocava a
// coluna delas; uma onda nova não aparecia no quadro.

import type { KanbanColumnId, UserStoryCard } from "../types";
import type { LiveStoryTelemetry, LiveWorktreeSnapshot } from "../services/tauriBridge";

export const COLUNAS_DO_KANBAN: { id: KanbanColumnId; title: string; dotColor: string }[] = [
  { id: "BACKLOG", title: "Fila", dotColor: "bg-zinc-500" },
  { id: "TDD_RED", title: "Teste (vermelho)", dotColor: "bg-rose-400" },
  { id: "CODING_GREEN", title: "Construção", dotColor: "bg-indigo-400" },
  { id: "QA_REVIEW", title: "Revisão e conserto", dotColor: "bg-amber-400" },
  { id: "HUMAN_APPROVAL", title: "Validação humana", dotColor: "bg-sky-400" },
  { id: "DONE", title: "Feita", dotColor: "bg-emerald-400" },
];

/**
 * As trilhas do quadro (grid-template-columns), na ordem das colunas. A coluna com cartão
 * ocupa o espaço e a vazia encolhe, para as seis caberem ao lado do inspetor. Com a mesma
 * largura para todas, a coluna Feita ficava fora da tela e a onda terminada parecia vazia.
 */
export function trilhasDoQuadro(cartoesPorColuna: number[]): string {
  return cartoesPorColuna.map((n) => (n > 0 ? "minmax(180px, 1fr)" : "minmax(84px, 0.5fr)")).join(" ");
}

/** "31.1 (C93)"; o cartão do backlog que ainda não virou história é só "C93". */
export function codigoDoCartao(t: Pick<LiveStoryTelemetry, "story_id" | "card_code">): string {
  return t.card_code && t.card_code !== t.story_id ? `${t.story_id} (${t.card_code})` : t.story_id;
}

export function cartaoDaTelemetria(
  t: LiveStoryTelemetry,
  foto: Pick<LiveWorktreeSnapshot, "wave_id" | "worktree_path" | "branch">,
): UserStoryCard {
  return {
    id: `live-${t.story_id}`,
    code: codigoDoCartao(t),
    cardCode: t.card_code,
    title: t.title || `História ${t.story_id}`,
    waveNumber: Number(foto.wave_id) || 0,
    epicTitle: "",
    storyPoints: 0,
    column: t.kanban_column,
    activeAgent: t.active_agent_label,
    fonte: "diário",
    worktreePath: foto.worktree_path,
    branchName: foto.branch,
    asA: "",
    iWant: "",
    soThat: "",
    originEvidence: "",
    opportunityTitle: "",
    gherkinScenarios: t.scenarios.map((s) => ({
      id: s.id,
      title: s.title,
      given: s.given,
      when: s.when,
      then: s.then,
      status: s.status,
      reason: s.reason,
      tests: s.tests,
    })),
    tasks: t.tasks.map((tarefa) => ({
      id: tarefa.id,
      title: tarefa.title,
      layer: tarefa.layer,
      status: tarefa.status,
      assignedAgent: "",
      targetFile: tarefa.primary_file,
    })),
    files: [],
    schemaImpact: [],
    screens: [],
    comments: [],
  };
}

/** Os cartões da onda que a worktree está rodando, ou `null` quando não há onda nela. */
export function cartoesDaFoto(foto: LiveWorktreeSnapshot | null): UserStoryCard[] | null {
  if (!foto || !foto.wave_id) return null;
  return foto.stories_telemetry.map((t) => cartaoDaTelemetria(t, foto));
}

/** A história do passo em andamento ("31.2-2-construcao" → "31.2"). */
export function historiaDoPasso(passo: string): string | null {
  const achado = /^(\d+\.\d+)-\d+-/.exec(passo);
  return achado ? achado[1] : null;
}

/**
 * O texto do passo no topo. Sem passo rodando, o Rust manda o último que terminou; antes
 * ele aparecia igual ao que está rodando, e "Onda 31 · cenarios" parecia ainda em curso.
 */
/** Os papéis dos passos do diário, em palavras. */
const PAPEL_DO_PASSO: Record<string, string> = {
  teste: "no teste",
  construcao: "no código",
  revisao: "na revisão",
  "revisao-seguranca": "na revisão de segurança",
  conserto: "no conserto",
  plano: "o plano",
  cenarios: "os cenários",
  final: "a verificação final",
  fechamento: "o fechamento",
};

/** "0.3-2-construcao" vira "0.3 no código"; o passo da onda inteira, como "fechamento", vira "o fechamento". */
export function rotuloDoPasso(rotulo: string, passo: string, terminados: string[]): string {
  const daHistoria = /^(\d+\.\d+)-\d+-(.+)$/.exec(passo);
  const papel = daHistoria ? PAPEL_DO_PASSO[daHistoria[2]] : PAPEL_DO_PASSO[passo];
  const texto = papel ? (daHistoria ? `${daHistoria[1]} ${papel}` : papel) : passo;
  return `${rotulo} · ${texto}${terminados.includes(passo) ? " (feito)" : ""}`;
}

export function rotuloDaOnda(foto: LiveWorktreeSnapshot | null): string {
  if (!foto?.wave_id) return "Onda";
  return `Onda ${foto.wave_id}`;
}

/** A história e os cenários dela em texto, para o contexto do agente. */
export function gherkinDaHistoria(historia: UserStoryCard | undefined): string {
  if (!historia) return "";
  const cenarios = historia.gherkinScenarios
    .map((sc) => `Dado ${sc.given} / Quando ${sc.when} / Então ${sc.then}`)
    .join("\n    ");
  return `História ${historia.code}: ${historia.title}\n    ${cenarios}`;
}
