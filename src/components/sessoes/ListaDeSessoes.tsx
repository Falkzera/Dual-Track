// A lista lateral das sessões do Claude abertas na máquina, por projeto. Um clique leva o
// painel inteiro (árvore, Kanban, código e terminal) para a pasta daquela sessão.

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { SessaoAoVivo } from "../../services/tauriBridge";
import { agentesRodando, agruparPorProjeto, estadoVisivel, tempoCurto } from "../../lib/sessoes";

interface Props {
  sessoes: SessaoAoVivo[];
  carregando: boolean;
  pastaAtual: string | null;
  escolhida: string | null;
  onEscolher: (sessao: SessaoAoVivo) => void;
}

export function ListaDeSessoes({ sessoes, carregando, pastaAtual, escolhida, onEscolher }: Props) {
  const [aberta, setAberta] = useState(true);
  const grupos = agruparPorProjeto(sessoes, pastaAtual);

  return (
    <div>
      <button
        type="button"
        onClick={() => setAberta((v) => !v)}
        className="w-full px-2 pb-1 flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-zinc-500 hover:text-zinc-300 cursor-pointer"
      >
        <span className="flex items-center gap-1">
          {aberta ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          Sessões do Claude ({sessoes.length})
        </span>
      </button>

      {aberta && (
        <div className="max-h-[42vh] overflow-y-auto space-y-2">
          {sessoes.length === 0 && (
            <p className="px-2 py-1 text-[11px] text-zinc-500 leading-snug">
              {carregando
                ? "Procurando as sessões abertas..."
                : "Nenhuma sessão aberta. Abra o Claude em qualquer pasta e ela aparece aqui sozinha."}
            </p>
          )}
          {grupos.map((grupo) => (
            <div key={grupo.chave}>
              <div className="px-2 text-[10px] text-zinc-600 truncate" title={grupo.chave}>
                {grupo.projeto}
              </div>
              {grupo.sessoes.map((s) => {
                const estado = estadoVisivel(s);
                const agentes = agentesRodando(s);
                const ativa = s.worktree_root === pastaAtual && (escolhida === null || escolhida === s.session_id);
                return (
                  <button
                    key={s.session_id || s.pid}
                    type="button"
                    onClick={() => onEscolher(s)}
                    title={`${estado.rotulo}. ${estado.dica}\n${s.folder}`}
                    className={`w-full text-left px-2 py-1 rounded cursor-pointer ${
                      ativa ? "bg-[#1a1f2b]" : "hover:bg-[#151922]"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="relative flex w-1.5 h-1.5 shrink-0">
                        {estado.pulsa && (
                          <span className={`absolute inline-flex h-full w-full rounded-full ${estado.ponto} opacity-60 animate-ping`} />
                        )}
                        <span className={`relative inline-flex w-1.5 h-1.5 rounded-full ${estado.ponto}`} />
                      </span>
                      <span className="font-mono text-[11px] text-zinc-200 truncate">{s.worktree_name}</span>
                      <span className="ml-auto shrink-0 text-[10px] text-zinc-500">{tempoCurto(s.activity_secs_ago)}</span>
                    </div>
                    <div className="pl-3 text-[10px] text-zinc-500 truncate">
                      {agentes.length > 1
                        ? `Workflow: ${agentes.length} agentes rodando`
                        : agentes.length === 1
                          ? `Workflow: ${agentes[0].label}`
                          : s.title || s.last_prompt || estado.rotulo}
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
