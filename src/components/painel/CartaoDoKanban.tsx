// Um cartão do Kanban: o código, a etapa quando anda, o título, a última nota, o que espera o
// dono, a fonte, a onda e a worktree. Embaixo, as sessões do Claude que trabalham na tarefa
// (RN-23), no mesmo cartão da aba que existia antes, e a borda âmbar quando uma delas espera.

import type { SessaoAoVivo } from "../../services/tauriBridge";
import type { UserStoryCard } from "../../types";
import { esperaODono, etapaDoCartao } from "../../lib/kanbanComSessoes";
import type { Arrumacoes } from "../../lib/sessoesArrumadas";
import { CartaoDaSessao } from "../sessoes/CartaoDaSessao";

interface Props {
  cartao: UserStoryCard;
  selecionado: boolean;
  pastaAtual: string | null;
  sessoes: SessaoAoVivo[];
  sessaoEscolhida: string | null;
  arrumacoes: Arrumacoes;
  onAbrir: () => void;
  onEscolherSessao: (s: SessaoAoVivo) => void;
}

const pasta = (caminho: string) => caminho.split("/").pop() ?? caminho;

export function CartaoDoKanban({ cartao, selecionado, pastaAtual, sessoes, sessaoEscolhida, arrumacoes, onAbrir, onEscolherSessao }: Props) {
  const etapa = etapaDoCartao(cartao);
  const aprovados = cartao.gherkinScenarios.filter((s) => s.status === "PASSED").length;
  const feitas = cartao.tasks.filter((t) => t.status === "DONE").length;
  const progresso = cartao.tasks.length > 0 ? Math.round((feitas / cartao.tasks.length) * 100) : 0;
  const borda = esperaODono(sessoes) ? "border-amber-400/70" : selecionado ? "border-indigo-500/60" : "border-borda hover:border-borda-forte";

  return (
    <div className={`rounded-md border transition ${selecionado ? "bg-elevado" : "bg-painel"} ${borda}`}>
      <button type="button" onClick={onAbrir} className="w-full text-left p-3 cursor-pointer">
        <div className="flex items-center gap-2 mb-1.5 min-w-0">
          <span className="font-mono text-xs font-semibold text-zinc-100 truncate">{cartao.code}</span>
          {etapa && (
            <span className="shrink-0 flex items-center gap-1 text-[10px] text-zinc-400">
              <span className={`w-1.5 h-1.5 rounded-full ${etapa.ponto}`} />
              {etapa.titulo}
            </span>
          )}
          <span className="ml-auto flex items-center gap-1.5 text-[10px] font-mono shrink-0">
            {cartao.gherkinScenarios.length > 0 && (
              <span className="text-zinc-400">
                {aprovados}/{cartao.gherkinScenarios.length} BDD
              </span>
            )}
            {cartao.fonte && (
              <span className="text-zinc-500" title={cartao.origem ? `De onde veio o estado deste cartão: ${cartao.origem}` : "De onde veio o estado deste cartão"}>
                {cartao.fonte}
              </span>
            )}
          </span>
        </div>

        <p className="text-xs text-zinc-300 leading-snug mb-1.5">{cartao.title}</p>
        {cartao.nota && (
          <p className="text-[10px] text-zinc-400 leading-snug mb-1.5 line-clamp-2" title={cartao.nota}>
            {cartao.nota}
          </p>
        )}
        {cartao.esperando && <p className="text-[10px] text-amber-300 leading-snug mb-1.5">{cartao.esperando}</p>}
        {cartao.avisoDaFonte && <p className="text-[10px] text-amber-300 leading-snug mb-1.5">{cartao.avisoDaFonte}</p>}

        {(cartao.waveNumber > 0 || cartao.worktreePath) && (
          <p className="text-[10px] font-mono text-zinc-500 truncate mb-1.5" title={cartao.worktreePath || cartao.epicTitle}>
            {cartao.waveNumber > 0 && `Onda ${cartao.waveNumber}`}
            {cartao.worktreePath && (
              <span className={cartao.worktreePath === pastaAtual ? "text-zinc-400" : "text-indigo-300"}>
                {cartao.waveNumber > 0 ? " · " : ""}
                {pasta(cartao.worktreePath)}
              </span>
            )}
          </p>
        )}

        {cartao.tasks.length > 0 && (
          <div className="w-full h-1 bg-ativo rounded-full overflow-hidden mb-1.5">
            <div className={`h-full transition-all ${progresso === 100 ? "bg-emerald-400" : "bg-indigo-400"}`} style={{ width: `${progresso}%` }} />
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-zinc-500">
          <span className="truncate text-zinc-400" title={cartao.activeAgent}>
            {cartao.activeAgent}
          </span>
          {cartao.tasks.length > 0 && (
            <span className="shrink-0">
              {feitas}/{cartao.tasks.length} tarefas
            </span>
          )}
        </div>
      </button>

      {sessoes.length > 0 && (
        <div className="px-2 pb-2 space-y-2">
          {sessoes.map((s) => (
            <CartaoDaSessao
              key={s.session_id || s.pid}
              sessao={s}
              arrumacao={arrumacoes[s.session_id]}
              escolhida={s.session_id === sessaoEscolhida}
              onEscolher={() => onEscolherSessao(s)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
