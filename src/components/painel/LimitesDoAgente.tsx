// Os limites do agente: o que ele não faz nesta pasta. Toda regra entra no contexto do
// Claude aberto pelo terminal, e com `[bloqueia: termos]` no fim também barra comandos da
// leitura rápida. Ficam guardados no aparelho.

import { useState, type Dispatch, type SetStateAction } from "react";
import { Lock, Plus, X } from "lucide-react";

interface Props {
  doesNotList: string[];
  setDoesNotList: Dispatch<SetStateAction<string[]>>;
}

export function LimitesDoAgente({ doesNotList, setDoesNotList }: Props) {
  const [nova, setNova] = useState("");

  function adicionar(e: React.FormEvent) {
    e.preventDefault();
    if (!nova.trim()) return;
    setDoesNotList((lista) => [...lista, nova.trim()]);
    setNova("");
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-3">
      <p className="text-[11px] text-zinc-500 mb-2">
        Toda regra vai no contexto do agente (botão "Claude com contexto"). Com
        <code className="mx-1 font-mono text-zinc-400">[bloqueia: termo1, termo2]</code>
        no fim, ela também barra os comandos da leitura rápida que tiverem esses termos. O "não faz" do produto está no Quadro.
      </p>
      {doesNotList.length === 0 && <p className="text-xs text-zinc-500 mb-2">Nenhum limite nesta máquina.</p>}
      <ul className="space-y-1.5 text-xs text-zinc-300 mb-3">
        {doesNotList.map((item, i) => (
          <li key={`${i}-${item}`} className="px-2.5 py-2 rounded bg-[#13161f] border border-[#1e2330] flex items-start gap-2">
            {/\[bloqueia:/i.test(item) ? (
              <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <X className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
            )}
            <span className="flex-1">{item}</span>
            <button
              type="button"
              onClick={() => setDoesNotList((lista) => lista.filter((_, j) => j !== i))}
              title="Tirar esta regra"
              className="text-zinc-600 hover:text-zinc-300 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={adicionar} className="flex gap-2">
        <input
          type="text"
          value={nova}
          onChange={(e) => setNova(e.target.value)}
          placeholder="Novo limite (ex: Não usa lib de animação [bloqueia: gsap, framer-motion])"
          className="flex-1 bg-[#13161f] border border-[#232836] rounded px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Adicionar
        </button>
      </form>
    </div>
  );
}
