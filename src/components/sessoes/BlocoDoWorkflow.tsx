// O workflow em segundo plano de uma sessão: a fase, quantos agentes já terminaram e, de cada
// agente que está rodando, o que ele faz agora e os arquivos que escreveu. É onde aparece o
// trabalho de verdade quando a conversa principal só disparou o workflow e ficou esperando.

import type { WorkflowAoVivo } from "../../services/tauriBridge";
import { resumoDaAcao, tempoCurto } from "../../lib/sessoes";

interface Props {
  workflow: WorkflowAoVivo;
  /** A worktree da sessão: o agente que trabalha noutra mostra o nome dela. */
  raizDaSessao: string;
  onAbrirArquivo: (caminho: string, raiz?: string) => void;
}

export function BlocoDoWorkflow({ workflow, raizDaSessao, onAbrirArquivo }: Props) {
  const { agents_running: agentes } = workflow;
  return (
    <div className="rounded-md border border-borda bg-painel p-3 space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-2 text-[11px]">
        <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Workflow</span>
        <span className="text-zinc-300 truncate" title={workflow.id}>
          {workflow.phase || "sem fase"}
        </span>
        <span className="text-zinc-500 shrink-0">
          · {workflow.agents_done} {workflow.agents_done === 1 ? "terminou" : "terminaram"}
          {workflow.agents_failed > 0 ? `, ${workflow.agents_failed} falharam` : ""}
        </span>
        <span className="ml-auto text-zinc-600">{tempoCurto(workflow.activity_secs_ago)}</span>
      </div>

      {agentes.length === 0 && <p className="text-xs text-zinc-500">Nenhum agente rodando agora.</p>}

      {agentes.map((agente) => {
        const agora = agente.recent_actions[0];
        const dentro = agente.edited_files.filter((f) => f.inside_worktree);
        return (
          <div key={agente.agent_id} className="border-t border-borda pt-2 space-y-1.5">
            <div className="flex items-center gap-2 text-xs min-w-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span className="text-zinc-100 truncate">{agente.label}</span>
              <span className="ml-auto shrink-0 text-[10px] text-zinc-600">{tempoCurto(agente.activity_secs_ago)}</span>
            </div>
            <p className="text-[10px] text-zinc-500 truncate">
              {agente.phase}
              {agente.worktree_root && agente.worktree_root !== raizDaSessao && (
                <span className="font-mono text-sky-300" title={agente.worktree_root}>
                  {" "}· na worktree {agente.worktree_name}
                </span>
              )}
            </p>
            {agora && (
              <p
                className={`text-[11px] font-mono truncate ${agora.running ? "text-emerald-300" : "text-zinc-300"}`}
                title={resumoDaAcao(agora)}
              >
                {resumoDaAcao(agora)}
              </p>
            )}
            {agente.last_text && <p className="text-[11px] text-zinc-400 leading-snug">{agente.last_text}</p>}
            {agente.recent_actions.length > 1 && (
              <ul className="space-y-0.5">
                {agente.recent_actions.slice(1, 4).map((acao, i) => (
                  <li key={i} className="flex gap-2 text-[10px] text-zinc-500">
                    <span className="font-mono truncate">{resumoDaAcao(acao)}</span>
                    <span className="ml-auto shrink-0">{tempoCurto(acao.secs_ago)}</span>
                  </li>
                ))}
              </ul>
            )}
            {dentro.length > 0 && (
              <div className="space-y-0.5 pt-0.5">
                {dentro.map((f) => (
                  <button
                    key={f.path}
                    type="button"
                    onClick={() => onAbrirArquivo(f.path, agente.worktree_root)}
                    title="Abrir o que mudou neste arquivo"
                    className="block w-full text-left truncate text-[10px] font-mono text-indigo-300 hover:underline cursor-pointer"
                  >
                    {f.path.replace(/^\.claude\/worktrees\/[^/]+\//, "")}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
