// A engrenagem do topo e o que ela abre: o tema, os avisos e os atalhos de teclado.

import { useEffect, useRef, useState } from "react";
import { Monitor, Moon, Settings, Sun } from "lucide-react";
import type { Ajustes as AjustesDaTela, Tema } from "../../lib/aparencia";

interface Props {
  ajustes: AjustesDaTela;
  mudar: (parte: Partial<AjustesDaTela>) => void;
}

const TEMAS: { id: Tema; rotulo: string; icone: typeof Sun }[] = [
  { id: "claro", rotulo: "Claro", icone: Sun },
  { id: "escuro", rotulo: "Escuro", icone: Moon },
  { id: "sistema", rotulo: "Como o macOS", icone: Monitor },
];

const ATALHOS: [string, string][] = [
  ["⌘K", "buscar um arquivo"],
  ["⌘J", "abrir ou fechar o painel da história"],
  ["⌘`", "abrir ou fechar o terminal"],
  ["⌘B", "a árvore de arquivos, no Código"],
];

function Marcar({ marcado, onMudar, children }: { marcado: boolean; onMudar: (v: boolean) => void; children: string }) {
  return (
    <label className="flex items-start gap-2 text-xs text-zinc-300 cursor-pointer">
      <input type="checkbox" checked={marcado} onChange={(e) => onMudar(e.target.checked)} className="mt-0.5 accent-indigo-500" />
      <span className="leading-snug">{children}</span>
    </label>
  );
}

export function Ajustes({ ajustes, mudar }: Props) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("mousedown", fora);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("mousedown", fora);
      window.removeEventListener("keydown", esc);
    };
  }, [aberto]);

  return (
    <div ref={caixa} className="relative">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        title="Ajustes"
        className={`h-7 w-7 rounded-md flex items-center justify-center cursor-pointer transition ${
          aberto ? "bg-ativo text-zinc-100" : "text-zinc-500 hover:text-zinc-200 hover:bg-elevado"
        }`}
      >
        <Settings className="w-4 h-4" />
      </button>

      {aberto && (
        <div className="absolute right-0 top-9 z-50 w-80 rounded-lg border border-borda-forte bg-painel shadow-xl shadow-black/30 p-4 space-y-4">
          <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Ajustes</div>

          <section className="space-y-2">
            <div className="text-xs text-zinc-300">Tema</div>
            <div className="grid grid-cols-3 rounded-md border border-borda overflow-hidden">
              {TEMAS.map(({ id, rotulo, icone: Icone }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => mudar({ tema: id })}
                  className={`px-2 py-1.5 text-[11px] flex flex-col items-center gap-1 cursor-pointer transition ${
                    ajustes.tema === id ? "bg-indigo-600 text-white" : "text-zinc-400 hover:bg-elevado hover:text-zinc-200"
                  }`}
                >
                  <Icone className="w-3.5 h-3.5" />
                  {rotulo}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-2">
            <Marcar marcado={ajustes.avisar} onMudar={(avisar) => mudar({ avisar })}>
              Avisar com uma notificação quando uma sessão passar a esperar por mim ou terminar
            </Marcar>
            <div className={`pl-5 ${ajustes.avisar ? "" : "opacity-40 pointer-events-none"}`}>
              <Marcar marcado={ajustes.som} onMudar={(som) => mudar({ som })}>
                Com som
              </Marcar>
            </div>
            <p className="text-[10px] text-zinc-500 leading-snug">O número no Dock e no título da janela continua contando as que esperam.</p>
          </section>

          <section className="space-y-1.5 border-t border-borda pt-3">
            <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Atalhos</div>
            {ATALHOS.map(([tecla, faz]) => (
              <div key={tecla} className="flex items-baseline gap-2 text-[11px] text-zinc-400">
                <kbd className="w-7 shrink-0 font-mono text-zinc-300">{tecla}</kbd>
                {faz}
              </div>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
