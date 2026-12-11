// O Kanban do projeto (UC19, histórias H18.1 e H18.3 do mapa): as histórias de todas as worktrees
// do repositório, as tarefas do quadro de construção, os branches e PRs do git e a fila do mapa,
// em três raias (Fila, Em andamento e Feita). O cartão da tarefa em que uma sessão do Claude
// trabalha agora ganha o destaque (RN-23), e o topo conta o que está sendo feito; as sessões em
// si ficam na aba Sessões (UC12).

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ArquivoEmComum, SessaoAoVivo } from "../../services/tauriBridge";
import type { UserStoryCard } from "../../types";
import { contarDestaques, destaquesDoKanban, feitaAberta, raiasDoKanban, resumoDasRaias, trilhasDasRaias, type RaiaDoKanban } from "../../lib/kanbanComSessoes";
import { AvisoDeConflito } from "../sessoes/AvisoDeConflito";
import { useArrumacoes } from "../sessoes/useArrumacoes";
import { CartaoDoKanban } from "./CartaoDoKanban";

interface Props {
  projeto: string;
  pastaAtual: string | null;
  conflitos: ArquivoEmComum[];
  cartoes: UserStoryCard[];
  selectedStory: UserStoryCard | undefined;
  onAbrirCartao: (cartao: UserStoryCard) => void;
  /** As sessões abertas no projeto, de qualquer worktree: dão o destaque aos cartões. */
  sessoes: SessaoAoVivo[];
  /** Abre a sessão na aba Sessões, com o detalhe dela ao lado. */
  onVerSessao: (s: SessaoAoVivo) => void;
  /** Abre a aba Sessões. */
  onVerSessoes: () => void;
}

const PONTO_DA_RAIA: Record<RaiaDoKanban["id"], string> = { fila: "bg-zinc-500", andando: "bg-indigo-400", feita: "bg-emerald-400" };

export function QuadroKanban(props: Props) {
  const { projeto, pastaAtual, conflitos, cartoes, selectedStory, onAbrirCartao, sessoes } = props;
  const { arrumacoes } = useArrumacoes();
  const raias = useMemo(() => raiasDoKanban(cartoes), [cartoes]);
  const destaques = useMemo(() => destaquesDoKanban(cartoes, sessoes), [cartoes, sessoes]);
  // A Feita do projeto: a escolha do dono, ou aberta quando nada anda; a que abriu sozinha não
  // se recolhe sozinha (o projeto em que ela já abriu fica guardado).
  const [escolha, setEscolha] = useState<{ projeto: string; aberta: boolean } | null>(null);
  const jaAbriu = useRef<string | null>(null);
  const escolhaAqui = escolha?.projeto === projeto ? escolha.aberta : null;
  const aberta = feitaAberta(escolhaAqui, jaAbriu.current === projeto, raias);
  useEffect(() => {
    if (aberta && escolhaAqui === null) jaAbriu.current = projeto;
  }, [aberta, escolhaAqui, projeto]);
  const setFeitaEscolhida = (v: boolean) => setEscolha({ projeto, aberta: v });
  const [fila, andando, feita] = raias;

  const cartaoDe = (c: UserStoryCard) => (
    <CartaoDoKanban
      key={c.id}
      cartao={c}
      selecionado={selectedStory?.code === c.code}
      pastaAtual={pastaAtual}
      destaque={destaques.doCartao.get(c.id) ?? null}
      arrumacoes={arrumacoes}
      onAbrir={() => onAbrirCartao(c)}
      onVerSessao={props.onVerSessao}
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
    <div className="flex-1 min-w-0 flex flex-col min-h-0">
      <div className="h-8 px-4 border-b border-borda flex items-center gap-3 text-[11px] shrink-0 min-w-0">
        <span className="font-medium text-xs text-zinc-200 truncate">Kanban de {projeto}</span>
        <span className="text-zinc-400 shrink-0">{resumoDasRaias(raias)}</span>
        <span className="ml-auto flex items-center gap-3 shrink-0 text-zinc-400">
          {contarDestaques(destaques).map((c) =>
            c.chave === "semCartao" ? (
              <button
                key={c.chave}
                type="button"
                onClick={props.onVerSessoes}
                title="Sessões que trabalham ou esperam numa worktree sem um só cartão em andamento: o painel não sabe em qual tarefa elas estão"
                className="flex items-center gap-1.5 hover:text-zinc-200 hover:underline cursor-pointer"
              >
                <span className={`w-1.5 h-1.5 rounded-full ${c.ponto}`} />
                <b className="font-medium text-zinc-200">{c.n}</b> {c.rotulo}
              </button>
            ) : (
              <span key={c.chave} className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${c.ponto}`} />
                <b className="font-medium text-zinc-200">{c.n}</b> {c.rotulo}
              </span>
            ),
          )}
        </span>
      </div>

      <div className="flex-1 p-3 overflow-auto flex flex-col min-h-0">
        <AvisoDeConflito conflitos={conflitos} />
        {cartoes.length === 0 && (
          <p className="mb-3 p-3 rounded-md border border-borda bg-painel text-xs text-zinc-400">
            Nenhuma história andando, na fila ou feita. Quando o projeto ainda não tem o mapa de histórias com as ondas, o diagnóstico, no menu do
            projeto, monta com o Claude.
            {sessoes.length > 0 && (
              <>
                {" "}
                <button type="button" onClick={props.onVerSessoes} className="text-indigo-300 hover:underline cursor-pointer">
                  Veja o que as sessões do Claude estão fazendo.
                </button>
              </>
            )}
          </p>
        )}
        <div className="grid gap-3 flex-1 min-h-[420px]" style={{ gridTemplateColumns: trilhasDasRaias(aberta) }}>
          {raia(fila, "Nada na fila.")}
          {raia(andando, "Nada em andamento.")}
          {aberta ? (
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
  );
}
