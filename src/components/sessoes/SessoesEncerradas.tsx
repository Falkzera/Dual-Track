// As sessões do projeto que terminaram nas últimas 8 horas, recolhidas no fim da aba Sessões.
// "Retomar aqui" deixa o `claude --resume` no terminal integrado, e o dono confere e dá o Enter.
// A lista é lida a cada 30 s, só com a aba aberta, e de novo na hora em que a pasta lida muda
// (outro projeto ou outra worktree), para não sobrar a lista do projeto de antes.

import { useEffect, useState } from "react";
import { ChevronDown, ChevronRight, History } from "lucide-react";
import { listarEncerradas, type SessaoEncerrada } from "../../services/tauriBridge";
import { tempoCurto } from "../../lib/sessoes";
import { comandoParaRetomar } from "../../lib/sessoesArrumadas";
import { useArrumacoes } from "./useArrumacoes";

function useEncerradas(pasta: string | null, intervaloMs = 30_000) {
  const [lista, setLista] = useState<SessaoEncerrada[]>([]);
  useEffect(() => {
    // A guarda é de cada montagem: uma guarda só, presa na leitura da montagem que já saiu,
    // deixava a nova sem ler até a volta seguinte, 30 s depois.
    let montado = true;
    let lendo = false;
    setLista([]);
    async function ler() {
      if (lendo) return;
      lendo = true;
      try {
        const encerradas = await listarEncerradas();
        if (montado) setLista(encerradas);
      } finally {
        lendo = false;
      }
    }
    void ler();
    const id = window.setInterval(() => void ler(), intervaloMs);
    return () => {
      montado = false;
      window.clearInterval(id);
    };
  }, [pasta, intervaloMs]);
  return lista;
}

interface Props {
  /** A pasta que o painel lê: mudou, a lista é relida. */
  pasta: string | null;
  /** Os ids das sessões abertas agora: a que acabou de reabrir sai da lista na hora. */
  abertas: Set<string>;
  onRetomar: (comando: string) => void;
}

export function SessoesEncerradas({ pasta, abertas, onRetomar }: Props) {
  const [aberta, setAberta] = useState(false);
  const { arrumacoes } = useArrumacoes();
  const lista = useEncerradas(pasta).filter((s) => !abertas.has(s.session_id));
  if (lista.length === 0) return null;

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => setAberta((v) => !v)}
        title="Conversas deste projeto que mexeram nas últimas 8 horas e cujo Claude já fechou"
        className="flex items-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-300 cursor-pointer"
      >
        {aberta ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        Encerradas nas últimas 8 h ({lista.length})
      </button>
      {aberta && (
        <ul className="space-y-1.5">
          {lista.map((s) => (
            <li key={s.session_id} className="flex items-center gap-3 rounded-md border border-borda bg-painel px-3 py-2">
              <div className="min-w-0 flex-1">
                <div className="text-xs text-zinc-200 truncate">{arrumacoes[s.session_id]?.nome || s.title || s.last_prompt}</div>
                <div className="text-[10px] font-mono text-zinc-500 truncate" title={s.folder}>
                  {s.worktree_name}
                  {s.branch && s.branch !== "HEAD" ? ` · ${s.branch}` : ""} · {tempoCurto(s.secs_ago)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onRetomar(comandoParaRetomar(s))}
                title={`Deixa no terminal: ${comandoParaRetomar(s)}`}
                className="shrink-0 px-2 py-1 rounded-md border border-borda-forte bg-elevado hover:bg-ativo text-[11px] text-zinc-200 flex items-center gap-1 cursor-pointer"
              >
                <History className="w-3 h-3" />
                Retomar aqui
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
