// O topo do Kanban, para as sessões que não estão no cartão de uma tarefa (RN-23): as ativas sem
// cartão em andamento, agrupadas pelos grupos do dono e depois pela worktree (UC13), e,
// recolhidas, as quietas há mais de 1 h e as encerradas nas últimas 8 h (UC14).

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { SessaoAoVivo } from "../../services/tauriBridge";
import { agruparSessoes, type Arrumacoes } from "../../lib/sessoesArrumadas";
import { CartaoDaSessao } from "./CartaoDaSessao";
import { SessoesEncerradas } from "./SessoesEncerradas";

interface Props {
  semCartao: SessaoAoVivo[];
  quietas: SessaoAoVivo[];
  /** Todas as sessões abertas: a encerrada que acabou de reabrir sai da lista na hora. */
  abertas: SessaoAoVivo[];
  pastaAtual: string | null;
  escolhida: string | null;
  arrumacoes: Arrumacoes;
  onEscolher: (s: SessaoAoVivo) => void;
  onRetomar: (comando: string) => void;
}

export function SessoesNoTopo({ semCartao, quietas, abertas, pastaAtual, escolhida, arrumacoes, onEscolher, onRetomar }: Props) {
  const [quietasAbertas, setQuietasAbertas] = useState(false);

  const grupos = (lista: SessaoAoVivo[]) =>
    agruparSessoes(lista, pastaAtual, arrumacoes).map((grupo) => (
      <section key={grupo.chave} className="space-y-2">
        <h3 className="text-[11px] text-zinc-400" title={grupo.chave.startsWith("grupo:") ? "Grupo que você deu" : grupo.chave}>
          <span className="font-mono font-medium text-zinc-300">{grupo.rotulo}</span>
          <span className="text-zinc-600"> · {grupo.sessoes.length === 1 ? "1 sessão" : `${grupo.sessoes.length} sessões`}</span>
        </h3>
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(300px,1fr))] items-start">
          {grupo.sessoes.map((s) => (
            <CartaoDaSessao key={s.session_id || s.pid} sessao={s} arrumacao={arrumacoes[s.session_id]} escolhida={s.session_id === escolhida} onEscolher={() => onEscolher(s)} />
          ))}
        </div>
      </section>
    ));

  return (
    <div className="space-y-3 mb-3">
      {semCartao.length > 0 && (
        <div className="space-y-3">
          <h2
            className="text-[11px] font-medium text-zinc-300"
            title="Sessões cuja worktree não tem um cartão em andamento, ou tem mais de um e o painel não sabe em qual delas a sessão trabalha"
          >
            Sessões sem cartão
          </h2>
          {grupos(semCartao)}
        </div>
      )}

      <div className="flex items-start gap-6">
        {quietas.length > 0 && (
          <button
            type="button"
            onClick={() => setQuietasAbertas((v) => !v)}
            title="Abertas, mas sem trabalhar e sem mudar de estado há mais de 1 hora"
            className="flex items-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-300 cursor-pointer"
          >
            {quietasAbertas ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            Quietas há mais de 1 h ({quietas.length})
          </button>
        )}
        <div className="flex-1 min-w-0">
          <SessoesEncerradas pasta={pastaAtual} abertas={new Set(abertas.map((s) => s.session_id))} onRetomar={onRetomar} />
        </div>
      </div>
      {quietasAbertas && quietas.length > 0 && <div className="opacity-60 space-y-6">{grupos(quietas)}</div>}
    </div>
  );
}
