// Um cartão do Kanban: o código, a etapa quando anda, o título, a última nota, o que espera o
// dono, a fonte, a onda e a worktree. O cartão da tarefa em que uma sessão do Claude trabalha
// agora ganha o destaque das sessões (RN-23, H18.3): a faixa e a borda verdes, ou âmbar quando
// ela espera o dono, e em cima o estado com o ponto pulsando, que abre a sessão na aba dela.

import type { SessaoAoVivo } from "../../services/tauriBridge";
import type { UserStoryCard } from "../../types";
import { etapaDoCartao, type Destaque } from "../../lib/kanbanComSessoes";
import { tituloDaSessao, type Arrumacoes } from "../../lib/sessoesArrumadas";
import { COR_DO_ESTADO } from "../sessoes/CartaoDaSessao";

interface Props {
  cartao: UserStoryCard;
  selecionado: boolean;
  pastaAtual: string | null;
  /** O destaque da sessão que trabalha ou espera na tarefa; sem ela, nenhum. */
  destaque: Destaque | null;
  arrumacoes: Arrumacoes;
  onAbrir: () => void;
  onVerSessao: (s: SessaoAoVivo) => void;
}

/** A borda do destaque; a faixa, o ponto e o selo vêm do cartão da sessão (`COR_DO_ESTADO`). */
const BORDA_DO_DESTAQUE = { trabalhando: "border-emerald-400/70", esperando: "border-amber-400/70" };

const pasta = (caminho: string) => caminho.split("/").pop() ?? caminho;

export function CartaoDoKanban({ cartao, selecionado, pastaAtual, destaque, arrumacoes, onAbrir, onVerSessao }: Props) {
  const etapa = etapaDoCartao(cartao);
  const aprovados = cartao.gherkinScenarios.filter((s) => s.status === "PASSED").length;
  const feitas = cartao.tasks.filter((t) => t.status === "DONE").length;
  const progresso = cartao.tasks.length > 0 ? Math.round((feitas / cartao.tasks.length) * 100) : 0;
  const cor = destaque ? COR_DO_ESTADO[destaque.rotulo] : null;
  // O cartão escolhido destacado guarda a marca da escolha num anel, por fora da borda do destaque.
  const borda = destaque
    ? `${BORDA_DO_DESTAQUE[destaque.tom]} ${selecionado ? "ring-2 ring-indigo-500/60" : ""}`
    : selecionado
      ? "border-indigo-500/60"
      : "border-borda hover:border-borda-forte";

  return (
    <div className={`rounded-md border overflow-hidden transition ${selecionado ? "bg-elevado" : "bg-painel"} ${borda}`}>
      {destaque && cor && (
        <>
          <div className={`h-0.5 ${cor.barra}`} />
          <button
            type="button"
            onClick={() => onVerSessao(destaque.sessao)}
            title="Abrir a sessão na aba Sessões"
            className="w-full px-3 pt-2.5 flex items-center gap-2 text-[10px] text-left cursor-pointer group min-w-0"
          >
            <span className={`shrink-0 flex items-center gap-1.5 px-1.5 py-0.5 rounded font-medium ${cor.selo}`}>
              <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${cor.barra}`} />
              {destaque.rotulo}
            </span>
            <span className="truncate text-zinc-400 group-hover:text-zinc-200 group-hover:underline">{tituloDaSessao(destaque.sessao, arrumacoes[destaque.sessao.session_id]).titulo}</span>
          </button>
        </>
      )}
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
    </div>
  );
}
