// As sessões do Claude Code abertas na máquina, do jeito que a tela mostra: o estado em
// palavras, o tempo curto, o verbo de cada ação e o agrupamento por projeto.

import type { AgenteAoVivo, SessaoAoVivo } from "../services/tauriBridge";

export type EstadoDaSessao = SessaoAoVivo["state"];

export const ESTADOS_DA_SESSAO: Record<EstadoDaSessao, { rotulo: string; dica: string; ponto: string; pulsa: boolean }> = {
  TRABALHANDO: {
    rotulo: "Trabalhando",
    dica: "O Claude está no meio de uma resposta.",
    ponto: "bg-emerald-400",
    pulsa: true,
  },
  ESPERANDO_VOCE: {
    rotulo: "Esperando o modelo",
    dica: "Pediu a resposta ao modelo e aguarda. Com esforço alto isso leva minutos; se passar de muito tempo, pode ser limite de uso ou conexão, ou uma permissão pedida no terminal da sessão.",
    ponto: "bg-amber-400",
    pulsa: true,
  },
  PARADA: {
    rotulo: "Parada",
    dica: "Terminou a última resposta e espera o próximo pedido.",
    ponto: "bg-zinc-500",
    pulsa: false,
  },
  DESCONHECIDO: {
    rotulo: "Estado desconhecido",
    dica: "O Claude Code gravou um estado que o painel ainda não conhece.",
    ponto: "bg-zinc-700",
    pulsa: false,
  },
};

export function estadoDaSessao(estado: string) {
  return ESTADOS_DA_SESSAO[estado as EstadoDaSessao] ?? ESTADOS_DA_SESSAO.DESCONHECIDO;
}

/** Esperar o modelo por mais que isso já não é pensar: a sessão travou. */
const ESPERA_QUE_TRAVOU_S = 30 * 60;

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
  if (sessao.state === "ESPERANDO_VOCE" && (sessao.state_secs_ago ?? 0) > ESPERA_QUE_TRAVOU_S) {
    return {
      ...ESTADOS_DA_SESSAO.ESPERANDO_VOCE,
      rotulo: "Travada esperando o modelo",
      dica: `Pediu a resposta ao modelo ${tempoCurto(sessao.state_secs_ago)} e não recebeu. Pode ter batido no limite de uso; vale olhar o terminal dela ou fechá-la.`,
      pulsa: false,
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
  projeto: string;
  sessoes: SessaoAoVivo[];
}

function pertence(pasta: string, raiz: string): boolean {
  return pasta === raiz || pasta.startsWith(`${raiz}/`);
}

/**
 * As sessões por projeto (o repositório). O projeto da pasta que a tela lê vem primeiro; os
 * outros ficam na ordem que o Rust mandou, que já põe a sessão mais urgente na frente.
 */
export function agruparPorProjeto(sessoes: SessaoAoVivo[], pastaAtual: string | null): GrupoDeSessoes[] {
  const grupos = new Map<string, GrupoDeSessoes>();
  for (const s of sessoes) {
    const chave = s.repo_path || s.worktree_root;
    const grupo = grupos.get(chave) ?? { chave, projeto: s.repo_name || chave, sessoes: [] };
    grupo.sessoes.push(s);
    grupos.set(chave, grupo);
  }
  const lista = [...grupos.values()];
  if (!pastaAtual) return lista;
  const daPasta = (g: GrupoDeSessoes) =>
    g.sessoes.some((s) => s.worktree_root === pastaAtual) || pertence(pastaAtual, g.chave);
  return [...lista.filter(daPasta), ...lista.filter((g) => !daPasta(g))];
}

/** As sessões que rodam na pasta que a tela lê. */
export function sessoesDaPasta(sessoes: SessaoAoVivo[], pasta: string | null): SessaoAoVivo[] {
  return pasta ? sessoes.filter((s) => s.worktree_root === pasta) : [];
}

/** A sessão do painel: a escolhida, se ainda roda nesta pasta; senão a mais urgente dela. */
export function sessaoEmFoco(
  sessoes: SessaoAoVivo[],
  pasta: string | null,
  escolhida: string | null,
): SessaoAoVivo | null {
  const daPasta = sessoesDaPasta(sessoes, pasta);
  return daPasta.find((s) => s.session_id === escolhida) ?? daPasta[0] ?? null;
}
