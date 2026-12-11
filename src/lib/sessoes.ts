// As sessões do Claude Code abertas na máquina, do jeito que a tela mostra: o estado em
// palavras, o tempo curto, o verbo de cada ação e o agrupamento por projeto.

import type { AgenteAoVivo, SessaoAoVivo } from "../services/tauriBridge";

export type EstadoDaSessao = SessaoAoVivo["state"];

export const ESTADOS_DA_SESSAO: Record<
  EstadoDaSessao,
  { rotulo: string; dica: string; ponto: string; texto: string; pulsa: boolean }
> = {
  TRABALHANDO: {
    rotulo: "Trabalhando",
    dica: "O Claude está no meio de uma resposta.",
    ponto: "bg-emerald-400",
    texto: "text-emerald-400",
    pulsa: true,
  },
  ESPERANDO_VOCE: {
    rotulo: "Esperando você",
    dica: "A sessão espera você no terminal dela: uma permissão ou uma resposta.",
    ponto: "bg-amber-400",
    texto: "text-amber-300",
    pulsa: true,
  },
  PARADA: {
    rotulo: "Parada",
    dica: "Terminou a última resposta e espera o próximo pedido.",
    ponto: "bg-zinc-500",
    texto: "text-zinc-500",
    pulsa: false,
  },
  DESCONHECIDO: {
    rotulo: "Estado desconhecido",
    dica: "O Claude Code gravou um estado que o painel ainda não conhece.",
    ponto: "bg-zinc-700",
    texto: "text-zinc-600",
    pulsa: false,
  },
};

export function estadoDaSessao(estado: string) {
  return ESTADOS_DA_SESSAO[estado as EstadoDaSessao] ?? ESTADOS_DA_SESSAO.DESCONHECIDO;
}

/** Sem trabalhar e sem mudar de estado há mais que isso, a sessão ficou quieta: vai para o
 *  grupo recolhido da lista, para de piscar e sai do sino e do Dock (a mesma conta do Rust). */
export const QUIETA_S = 60 * 60;

/** Os agentes de workflow que estão rodando agora, em todos os workflows da sessão. */
export function agentesRodando(sessao: SessaoAoVivo): AgenteAoVivo[] {
  return (sessao.workflows ?? []).flatMap((w) => w.agents_running);
}

/**
 * O estado que a tela mostra. A sessão principal pode estar parada com um workflow dela
 * trabalhando em segundo plano: aí ela aparece trabalhando, e a dica diz que é o workflow.
 */
export function estadoVisivel(sessao: SessaoAoVivo) {
  const agentes = agentesRodando(sessao).length;
  if (sessao.state === "ESPERANDO_VOCE") {
    const ha = sessao.state_secs_ago ?? 0;
    return {
      ...ESTADOS_DA_SESSAO.ESPERANDO_VOCE,
      dica: `Espera ${sessao.waiting_for || "você"} no terminal dela${ha ? `, ${tempoCurto(ha)}` : ""}.`,
      pulsa: !sessaoQuieta(sessao),
    };
  }
  if (agentes > 0 && (sessao.state === "PARADA" || sessao.state === "DESCONHECIDO")) {
    return {
      ...ESTADOS_DA_SESSAO.TRABALHANDO,
      rotulo: "Workflow trabalhando",
      dica: `A conversa principal está parada, e ${agentes === 1 ? "um agente" : `${agentes} agentes`} do workflow dela trabalham em segundo plano.`,
    };
  }
  return estadoDaSessao(sessao.state);
}

export function sessaoQuieta(sessao: SessaoAoVivo): boolean {
  return sessao.state !== "TRABALHANDO" && agentesRodando(sessao).length === 0 && (sessao.state_secs_ago ?? 0) > QUIETA_S;
}

/** As cores de cada estado, as mesmas no cartão da sessão e no destaque do Kanban. */
export const COR_DO_ESTADO: Record<string, { barra: string; selo: string }> = {
  "Esperando você": { barra: "bg-amber-400", selo: "bg-amber-500/15 text-amber-300" },
  Trabalhando: { barra: "bg-emerald-400", selo: "bg-emerald-500/15 text-emerald-300" },
  "Workflow trabalhando": { barra: "bg-emerald-400", selo: "bg-emerald-500/15 text-emerald-300" },
};

/** A conta do topo da aba Sessões: esperando você, trabalhando e paradas, só as que têm alguma. */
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

/** As que esperam você e não estão quietas, a que passou a esperar por último primeiro. */
export function esperandoVoce(sessoes: SessaoAoVivo[]): SessaoAoVivo[] {
  return sessoes
    .filter((s) => s.state === "ESPERANDO_VOCE" && !sessaoQuieta(s))
    .sort((a, b) => (a.state_secs_ago ?? Infinity) - (b.state_secs_ago ?? Infinity));
}

/** A linha da sessão na lista: do que ela trata, o estado em palavras e a worktree, só quando
 *  não é a pasta principal do projeto (o projeto já está no título do grupo). */
export function linhaDaSessao(sessao: SessaoAoVivo) {
  const agentes = agentesRodando(sessao);
  const visivel = estadoVisivel(sessao);
  const estado =
    agentes.length > 1
      ? `Workflow · ${agentes.length} agentes rodando`
      : agentes.length === 1
        ? `Workflow · ${agentes[0].label}`
        : `${visivel.rotulo}${sessao.waiting_for ? ` · ${sessao.waiting_for}` : ""}`;
  return {
    titulo: sessao.title || sessao.last_prompt || sessao.worktree_name,
    estado,
    worktree: sessao.worktree_name !== sessao.repo_name ? sessao.worktree_name : null,
    visivel,
  };
}

export function tempoCurto(segundos: number | null | undefined): string {
  if (segundos == null) return "";
  if (segundos < 10) return "agora";
  if (segundos < 60) return `há ${segundos} s`;
  const minutos = Math.floor(segundos / 60);
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `há ${horas} h`;
  const dias = Math.floor(horas / 24);
  return dias === 1 ? "há 1 dia" : `há ${dias} dias`;
}

const VERBOS: Record<string, string> = {
  Edit: "Editou",
  MultiEdit: "Editou",
  NotebookEdit: "Editou",
  Write: "Escreveu",
  Read: "Leu",
  Bash: "Rodou",
  Grep: "Buscou",
  Glob: "Procurou",
  Agent: "Delegou",
  Task: "Delegou",
  WebFetch: "Abriu",
  WebSearch: "Pesquisou",
  Skill: "Usou a skill",
  AskUserQuestion: "Perguntou a você",
};

/** O verbo da ação que ainda está rodando: "Rodando pnpm e2e", e não "Rodou". */
const GERUNDIOS: Record<string, string> = {
  Edit: "Editando",
  MultiEdit: "Editando",
  NotebookEdit: "Editando",
  Write: "Escrevendo",
  Read: "Lendo",
  Bash: "Rodando",
  Grep: "Buscando",
  Glob: "Procurando",
  Agent: "Delegando",
  Task: "Delegando",
  WebFetch: "Abrindo",
  WebSearch: "Pesquisando",
  Skill: "Usando a skill",
  AskUserQuestion: "Perguntando a você",
};

export function verboDaAcao(ferramenta: string, rodando = false): string {
  if (rodando) return GERUNDIOS[ferramenta] ?? `Usando ${ferramenta}`;
  return VERBOS[ferramenta] ?? `Usou ${ferramenta}`;
}

export function resumoDaAcao(acao: { tool: string; target: string; running?: boolean }): string {
  return `${verboDaAcao(acao.tool, acao.running)} ${acao.target}`.trim();
}

export interface GrupoDeSessoes {
  chave: string;
  rotulo: string;
  sessoes: SessaoAoVivo[];
}

function pertence(pasta: string, raiz: string): boolean {
  return pasta === raiz || pasta.startsWith(`${raiz}/`);
}

/** As sessões do projeto aberto: as de qualquer worktree dele, dentro ou fora da pasta. */
export function sessoesDoProjeto(sessoes: SessaoAoVivo[], raiz: string | null): SessaoAoVivo[] {
  return raiz ? sessoes.filter((s) => s.repo_path === raiz || pertence(s.worktree_root, raiz)) : [];
}

/**
 * As sessões por worktree, com a branch no rótulo. A pasta que a tela lê vem primeiro; as
 * outras ficam na ordem que o Rust mandou, que já põe a sessão mais urgente na frente.
 */
export function agruparPorPasta(sessoes: SessaoAoVivo[], pastaAtual: string | null): GrupoDeSessoes[] {
  const grupos = new Map<string, GrupoDeSessoes>();
  for (const s of sessoes) {
    const ramo = s.branch && s.branch !== "HEAD" && s.branch !== s.worktree_name ? ` · ${s.branch}` : "";
    const grupo = grupos.get(s.worktree_root) ?? { chave: s.worktree_root, rotulo: `${s.worktree_name}${ramo}`, sessoes: [] };
    grupo.sessoes.push(s);
    grupos.set(s.worktree_root, grupo);
  }
  const lista = [...grupos.values()];
  return [...lista.filter((g) => g.chave === pastaAtual), ...lista.filter((g) => g.chave !== pastaAtual)];
}

/** As sessões que rodam na pasta que a tela lê. */
export function sessoesDaPasta(sessoes: SessaoAoVivo[], pasta: string | null): SessaoAoVivo[] {
  return pasta ? sessoes.filter((s) => s.worktree_root === pasta) : [];
}
