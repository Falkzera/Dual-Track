// O cartão de uma sessão do Claude: o estado, a pasta, do que ela trata, o seu último pedido e a
// árvore de quem está trabalhando (o agente principal e os subagentes e agentes de workflow que
// ele lançou), cada um com o passo em que está. O jeito de mostrar veio do vAgents.

import type { SessaoAoVivo } from "../../services/tauriBridge";
import { arvoreDaSessao } from "../../lib/arvoreDaSessao";
import { estadoVisivel, tempoCurto } from "../../lib/sessoes";
import { CORES_DA_SESSAO, tituloDaSessao, type Arrumacao } from "../../lib/sessoesArrumadas";

/** As cores de cada estado, as mesmas no cartão da sessão e no destaque do Kanban. */
export const COR_DO_ESTADO: Record<string, { barra: string; selo: string }> = {
  "Esperando você": { barra: "bg-amber-400", selo: "bg-amber-500/15 text-amber-300" },
  Trabalhando: { barra: "bg-emerald-400", selo: "bg-emerald-500/15 text-emerald-300" },
  "Workflow trabalhando": { barra: "bg-emerald-400", selo: "bg-emerald-500/15 text-emerald-300" },
};
const COR_PARADA = { barra: "bg-zinc-600", selo: "bg-elevado text-zinc-400" };

interface Props {
  sessao: SessaoAoVivo;
  /** O nome, a cor e o grupo que o dono deu. */
  arrumacao?: Arrumacao;
  escolhida: boolean;
  onEscolher: () => void;
}

export function CartaoDaSessao({ sessao, arrumacao, escolhida, onEscolher }: Props) {
  const estado = estadoVisivel(sessao);
  const cor = COR_DO_ESTADO[estado.rotulo] ?? COR_PARADA;
  const arvore = arvoreDaSessao(sessao);
  const { titulo, subtitulo } = tituloDaSessao(sessao, arrumacao);

  return (
    <button
      type="button"
      onClick={onEscolher}
      title={estado.dica}
      className={`relative w-full text-left rounded-lg border bg-painel overflow-hidden cursor-pointer transition ${
        escolhida ? "border-indigo-500/70 ring-1 ring-indigo-500/40" : "border-borda hover:border-borda-forte"
      }`}
    >
      <div className={`h-0.5 ${cor.barra}`} />
      {arrumacao?.cor && <span className={`absolute left-0 inset-y-0 w-1 ${CORES_DA_SESSAO[arrumacao.cor]}`} />}
      <div className="p-3 space-y-2">
        <div className="flex items-center gap-2 text-[10px] min-w-0">
          <span className={`shrink-0 px-1.5 py-0.5 rounded font-medium ${cor.selo}`}>{estado.rotulo}</span>
          <span className="font-mono text-zinc-500 truncate">
            {sessao.worktree_name}
            {sessao.branch && sessao.branch !== "HEAD" ? ` · ${sessao.branch}` : ""}
          </span>
          <span className="ml-auto shrink-0 text-zinc-500">{tempoCurto(sessao.activity_secs_ago)}</span>
        </div>

        <div>
          <div className="text-[13px] font-medium text-zinc-100 leading-snug line-clamp-1">{titulo}</div>
          {subtitulo && <p className="mt-0.5 text-[11px] text-zinc-500 leading-snug line-clamp-2">{subtitulo}</p>}
        </div>

        <div className="rounded-md bg-elevado px-2.5 py-1.5">
          <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-wider text-zinc-500">
            <span className={`w-1.5 h-1.5 rounded-full ${estado.ponto} ${estado.pulsa ? "animate-pulse" : ""}`} />
            Agente principal
            <span className="ml-auto normal-case tracking-normal">{arvore.principal.resumo}</span>
          </div>
          <div className="mt-0.5 text-[11px] text-zinc-300 truncate">{arvore.principal.passo}</div>
        </div>

        {arvore.filhos.length > 0 && (
          <ul className="ml-3">
            {arvore.filhos.map((f, i) => {
              const ultimo = i === arvore.filhos.length - 1 && arvore.escondidos === 0;
              return (
                <li key={f.id} className="relative pl-4 pt-1.5">
                  <span className={`absolute left-0 top-0 border-l border-borda-forte ${ultimo ? "h-[22px]" : "h-full"}`} />
                  <span className="absolute left-0 top-[22px] w-3 border-t border-borda-forte" />
                  <div className={`rounded-md border px-2.5 py-1.5 ${f.rodando ? "border-borda-forte" : "border-borda opacity-70"}`}>
                    <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-wider text-zinc-500 min-w-0">
                      <span className={`shrink-0 w-1.5 h-1.5 rounded-full ${f.rodando ? "bg-sky-400 animate-pulse" : "bg-zinc-600"}`} />
                      <span className="truncate">{f.tipo}</span>
                    </div>
                    <div className="text-[11px] text-zinc-200 truncate">{f.titulo}</div>
                    <div className={`text-[10px] truncate ${f.rodando ? "text-sky-300" : "text-zinc-500"}`}>{f.passo}</div>
                  </div>
                </li>
              );
            })}
            {arvore.escondidos > 0 && (
              <li className="relative pl-4 pt-1.5 text-[10px] text-zinc-500">
                <span className="absolute left-0 top-0 h-[14px] border-l border-borda-forte" />
                <span className="absolute left-0 top-[14px] w-3 border-t border-borda-forte" />
                mais {arvore.escondidos} concluídos
              </li>
            )}
          </ul>
        )}
      </div>
    </button>
  );
}
