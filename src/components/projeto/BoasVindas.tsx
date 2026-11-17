// A tela de quando nenhum projeto está aberto: abrir a pasta de um projeto, voltar a um dos
// abertos por último ou ver como o Dual-Track funciona.

import { BookOpen, FolderOpen } from "lucide-react";
import type { Projeto } from "../../services/tauriBridge";

interface Props {
  recentes: Projeto[];
  erro: string;
  onAbrir: (recente?: string) => void;
  onComoUsar: () => void;
}

export function BoasVindas({ recentes, erro, onAbrir, onComoUsar }: Props) {
  return (
    <div className="h-screen w-screen flex items-center justify-center bg-fundo text-zinc-200 select-none">
      <div className="w-full max-w-md px-6 space-y-8">
        <div className="space-y-2">
          <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Dual-Track Studio</div>
          <h1 className="text-xl font-semibold text-zinc-100">Abra a pasta de um projeto</h1>
          <p className="text-[13px] text-zinc-400 leading-relaxed">
            O Dual-Track acompanha o git, as branches, as worktrees e as sessões do Claude do projeto, lê os requisitos dele e
            diz o que falta para acompanhar o desenvolvimento.
          </p>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onAbrir()}
            className="w-full h-10 rounded-lg flex items-center justify-center gap-2 text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-500 cursor-pointer"
          >
            <FolderOpen className="w-4 h-4" />
            Abrir pasta...
          </button>
          {erro && <p className="text-[11px] text-red-300">{erro}</p>}
        </div>

        {recentes.length > 0 && (
          <div className="space-y-1">
            <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Recentes</div>
            {recentes.map((r) => (
              <button
                key={r.raiz}
                type="button"
                onClick={() => onAbrir(r.raiz)}
                className="w-full flex items-baseline gap-3 px-2 py-1.5 -mx-2 rounded-md text-left hover:bg-elevado cursor-pointer"
              >
                <span className="text-[13px] text-indigo-300">{r.nome}</span>
                <span className="ml-auto truncate font-mono text-[10px] text-zinc-500">{r.raiz.replace(/^\/Users\/[^/]+/, "~")}</span>
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onComoUsar}
          className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5" />
          Como usar o Dual-Track
        </button>
      </div>
    </div>
  );
}
