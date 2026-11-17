// A árvore que o cartão da sessão desenha: o agente principal e quem ele pôs para trabalhar
// (os subagentes e os agentes de workflow), cada um com o passo em que está.

import type { SessaoAoVivo } from "../services/tauriBridge";
import { resumoDaAcao, tempoCurto } from "./sessoes";

export interface NoDoAgente {
  id: string;
  tipo: string;
  titulo: string;
  rodando: boolean;
  passo: string;
}

export interface ArvoreDaSessao {
  principal: { passo: string; resumo: string };
  filhos: NoDoAgente[];
  /** Os terminados que não cabem no cartão. */
  escondidos: number;
}

const CONCLUIDOS_NA_TELA = 3;

function passoDoPrincipal(sessao: SessaoAoVivo): string {
  if (sessao.state === "ESPERANDO_VOCE") return `Esperando ${sessao.waiting_for || "você"}`;
  const acao = sessao.recent_actions.find((a) => a.running) ?? (sessao.state === "TRABALHANDO" ? sessao.recent_actions[0] : undefined);
  if (acao) return resumoDaAcao(acao);
  return sessao.last_text || (sessao.state === "TRABALHANDO" ? "Pensando" : "Pronto para o próximo pedido");
}

/** Os que rodam vêm primeiro; dos terminados, os 3 mais recentes, e o resto vira um número. */
export function arvoreDaSessao(sessao: SessaoAoVivo): ArvoreDaSessao {
  const doWorkflow: NoDoAgente[] = (sessao.workflows ?? []).flatMap((w) =>
    w.agents_running.map((a) => ({
      id: `${w.id}/${a.agent_id}`,
      tipo: `workflow · ${a.phase || w.phase}`,
      titulo: a.label,
      rodando: true,
      passo: a.recent_actions[0] ? resumoDaAcao(a.recent_actions[0]) : "Trabalhando",
    })),
  );
  const subagentes: NoDoAgente[] = (sessao.subagents ?? []).map((s) => ({
    id: s.id,
    tipo: s.agent_type || "subagente",
    titulo: s.description || s.agent_type,
    rodando: s.running,
    passo: s.running ? (s.last_action ? resumoDaAcao(s.last_action) : "Trabalhando") : `Concluído ${tempoCurto(s.activity_secs_ago)}`,
  }));
  const rodando = [...doWorkflow, ...subagentes.filter((s) => s.rodando)];
  const concluidos = subagentes.filter((s) => !s.rodando);
  const partes = [rodando.length && `${rodando.length} rodando`, concluidos.length && `${concluidos.length} concluídos`].filter(Boolean);
  return {
    principal: { passo: passoDoPrincipal(sessao), resumo: partes.join(" · ") || "Sem subagentes" },
    filhos: [...rodando, ...concluidos.slice(0, CONCLUIDOS_NA_TELA)],
    escondidos: Math.max(0, concluidos.length - CONCLUIDOS_NA_TELA),
  };
}
