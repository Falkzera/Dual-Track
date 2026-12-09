// O Kanban do projeto (UC19 e UC12, história H18.1 do mapa): as histórias de todas as worktrees
// do repositório, as tarefas do quadro de construção, os branches e PRs do git e a fila do mapa,
// em três raias (Fila, Em andamento e Feita), e as sessões do Claude no cartão da tarefa em que
// trabalham (RN-23). A sessão escolhida abre o detalhe ao lado, no lugar do cartão da história.

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ArquivoEmComum, SessaoAoVivo } from "../../services/tauriBridge";
import type { UserStoryCard } from "../../types";
import { contarSessoes, feitaAbertaDeInicio, raiasDoKanban, sessoesNoKanban, trilhasDasRaias, type RaiaDoKanban } from "../../lib/kanbanComSessoes";
import { AvisoDeConflito } from "../sessoes/AvisoDeConflito";
import { PainelDaSessao } from "../sessoes/PainelDaSessao";
import { SessoesNoTopo } from "../sessoes/SessoesNoTopo";
import { useArrumacoes } from "../sessoes/useArrumacoes";
import { CartaoDoKanban } from "./CartaoDoKanban";

interface Props {
  projeto: string;
  pastaAtual: string | null;
  conflitos: ArquivoEmComum[];
  cartoes: UserStoryCard[];
  selectedStory: UserStoryCard | undefined;
  onAbrirCartao: (cartao: UserStoryCard) => void;
  /** As sessões abertas no projeto, de qualquer worktree. */
  sessoes: SessaoAoVivo[];
  carregandoSessoes: boolean;
  sessaoEscolhida: string | null;
  onEscolherSessao: (s: SessaoAoVivo) => void;
  onFecharSessao: () => void;
  /** Abre o arquivo; com `raiz`, antes leva o painel para aquela worktree. */
  onAbrirArquivo: (caminho: string, raiz?: string) => void;
  /** Deixa o comando no terminal integrado, sem executar. */
  onRetomar: (comando: string) => void;
}

const PONTO_DA_RAIA: Record<RaiaDoKanban["id"], string> = { fila: "bg-zinc-500", andando: "bg-indigo-400", feita: "bg-emerald-400" };

export function QuadroKanban(props: Props) {
  const { projeto, pastaAtual, conflitos, cartoes, selectedStory, onAbrirCartao, sessoes, carregandoSessoes, sessaoEscolhida } = props;
  const { arrumacoes } = useArrumacoes();
  const raias = useMemo(() => raiasDoKanban(cartoes), [cartoes]);
  const noKanban = useMemo(() => sessoesNoKanban(cartoes, sessoes), [cartoes, sessoes]);
  const [feitaEscolhida, setFeitaEscolhida] = useState<boolean | null>(null);
  const feitaAberta = feitaEscolhida ?? feitaAbertaDeInicio(raias);
  const emFoco = sessoes.find((s) => s.session_id === sessaoEscolhida) ?? null;
  const ativas = sessoes.filter((s) => !noKanban.quietas.includes(s));
  const [fila, andando, feita] = raias;

  const cartaoDe = (c: UserStoryCard) => (
    <CartaoDoKanban
      key={c.id}
      cartao={c}
      selecionado={!emFoco && selectedStory?.code === c.code}
      pastaAtual={pastaAtual}
      sessoes={noKanban.doCartao.get(c.id) ?? []}
      sessaoEscolhida={sessaoEscolhida}
      arrumacoes={arrumacoes}
      onAbrir={() => onAbrirCartao(c)}
      onEscolherSessao={props.onEscolherSessao}
    />
  );

  const raia = (r: RaiaDoKanban, vazia: string) => (
    <div key={r.id} className="bg-painel border border-borda rounded-lg flex flex-col overflow-hidden min-h-0">
      <div className="px-2.5 py-2 border-b border-borda flex items-center gap-1.5">
        <span className={`w-2 h-2 shrink-0 rounded-full ${PONTO_DA_RAIA[r.id]}`} />
        <h3 className="text-xs font-medium text-zinc-200">{r.titulo}</h3>
        <span className="text-[11px] font-mono text-zinc-500">{r.cartoes.length}</span>
        {r.id === "feita" && (
          <button type="button" onClick={() => setFeitaEscolhida(false)} title="Recolher a Feita" className="ml-auto text-zinc-500 hover:text-zinc-300 cursor-pointer">
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      <div className="p-2 space-y-2 flex-1 overflow-y-auto">
        {r.cartoes.length === 0 ? <p className="px-1 py-2 text-[11px] text-zinc-500">{vazia}</p> : r.cartoes.map(cartaoDe)}
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex min-h-0">
      <div className="flex-1 min-w-0 flex flex-col min-h-0">
        <div className="h-8 px-4 border-b border-borda flex items-center gap-3 text-[11px] shrink-0 min-w-0">
          <span className="font-medium text-xs text-zinc-200 truncate">Kanban de {projeto}</span>
          <span className="text-zinc-400 shrink-0">
            {andando.cartoes.length} em andamento · {fila.cartoes.length} na fila · {feita.cartoes.length} feitas
          </span>
          <span className="ml-auto flex items-center gap-3 shrink-0 text-zinc-400">
            {contarSessoes(ativas).map((c) => (
              <span key={c.rotulo} className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${c.ponto}`} />
                <b className="font-medium text-zinc-200">{c.n}</b> {c.rotulo}
              </span>
            ))}
            {sessoes.length === 0 && !carregandoSessoes && (
              <span className="text-zinc-500" title="Abra o Claude no terminal (⌘`) ou em qualquer worktree do projeto, e a sessão aparece aqui sozinha.">
                nenhuma sessão aberta
              </span>
            )}
          </span>
        </div>

        <div className="flex-1 p-3 overflow-auto flex flex-col min-h-0">
          <AvisoDeConflito conflitos={conflitos} />
          <SessoesNoTopo
            semCartao={noKanban.semCartao}
            quietas={noKanban.quietas}
            abertas={sessoes}
            pastaAtual={pastaAtual}
            escolhida={sessaoEscolhida}
            arrumacoes={arrumacoes}
            onEscolher={props.onEscolherSessao}
            onRetomar={props.onRetomar}
          />
          {cartoes.length === 0 && (
            <p className="mb-3 p-3 rounded-md border border-borda bg-painel text-xs text-zinc-400">
              Nenhuma história andando, na fila ou feita. Quando o projeto ainda não tem o mapa de histórias com as ondas, o diagnóstico, no menu do
              projeto, monta com o Claude.
            </p>
          )}
          <div className="grid gap-3 flex-1 min-h-[420px]" style={{ gridTemplateColumns: trilhasDasRaias(feitaAberta) }}>
            {raia(fila, "Nada na fila.")}
            {raia(andando, "Nada em andamento.")}
            {feitaAberta ? (
              raia(feita, "Nada feito ainda.")
            ) : (
              <button
                type="button"
                onClick={() => setFeitaEscolhida(true)}
                title="Abrir a Feita"
                className="bg-painel border border-borda rounded-lg flex flex-col items-center gap-2 py-2 text-zinc-400 hover:text-zinc-200 hover:border-borda-forte cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="[writing-mode:vertical-rl] text-xs font-medium">Feita · {feita.cartoes.length}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {emFoco && (
        <aside className="w-[360px] shrink-0 border-l border-borda bg-painel overflow-y-auto">
          <PainelDaSessao sessao={emFoco} conflitos={conflitos} onFechar={props.onFecharSessao} onAbrirArquivo={props.onAbrirArquivo} />
        </aside>
      )}
    </div>
  );
}
