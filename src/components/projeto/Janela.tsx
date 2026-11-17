// Uma janela por cima da tela, com o título, o X e o Escape para fechar.

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

interface Props {
  titulo: string;
  onFechar: () => void;
  children: ReactNode;
  rodape?: ReactNode;
  largura?: string;
}

export function Janela({ titulo, onFechar, children, rodape, largura = "max-w-xl" }: Props) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onFechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onFechar]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={onFechar}>
      <div
        role="dialog"
        aria-label={titulo}
        onMouseDown={(e) => e.stopPropagation()}
        className={`w-full ${largura} max-h-[85vh] flex flex-col rounded-xl border border-borda-forte bg-painel shadow-2xl shadow-black/40`}
      >
        <header className="flex items-center gap-2 px-5 pt-4 pb-3">
          <h2 className="text-sm font-semibold text-zinc-100">{titulo}</h2>
          <button
            type="button"
            onClick={onFechar}
            title="Fechar (Esc)"
            className="ml-auto p-1 rounded text-zinc-500 hover:text-zinc-200 hover:bg-elevado cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>
        <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-4">{children}</div>
        {rodape && <footer className="px-5 py-3 border-t border-borda flex items-center gap-2">{rodape}</footer>}
      </div>
    </div>
  );
}
