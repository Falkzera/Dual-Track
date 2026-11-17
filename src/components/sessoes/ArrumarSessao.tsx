// O nome, a cor e o grupo da sessão, no detalhe dela. Ficam no aparelho e nunca no projeto. O
// texto se guarda ao sair do campo ou no Enter, e a cor no clique.

import type { KeyboardEvent } from "react";
import type { SessaoAoVivo } from "../../services/tauriBridge";
import { CORES_DA_SESSAO, type CorDaSessao } from "../../lib/sessoesArrumadas";
import { useArrumacoes } from "./useArrumacoes";

const CAMPO =
  "w-full rounded-md border border-borda bg-elevado px-2 py-1 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/60";

export function ArrumarSessao({ sessao }: { sessao: SessaoAoVivo }) {
  const { arrumacoes, mudar } = useArrumacoes();
  const id = sessao.session_id;
  const a = arrumacoes[id] ?? {};
  const grupos = [...new Set(Object.values(arrumacoes).flatMap((x) => (x.grupo ? [x.grupo] : [])))];
  const enterSai = (e: KeyboardEvent<HTMLInputElement>) => e.key === "Enter" && e.currentTarget.blur();

  return (
    <section className="space-y-2">
      <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">No painel</div>
      <input
        key={`nome-${id}-${a.nome ?? ""}`}
        defaultValue={a.nome ?? ""}
        placeholder={sessao.title || "Um nome para achar esta sessão"}
        aria-label="Nome da sessão"
        onBlur={(e) => mudar(id, { nome: e.target.value })}
        onKeyDown={enterSai}
        className={CAMPO}
      />
      <input
        key={`grupo-${id}-${a.grupo ?? ""}`}
        defaultValue={a.grupo ?? ""}
        placeholder="Grupo (as do mesmo grupo ficam juntas)"
        aria-label="Grupo da sessão"
        list="grupos-das-sessoes"
        onBlur={(e) => mudar(id, { grupo: e.target.value })}
        onKeyDown={enterSai}
        className={CAMPO}
      />
      <datalist id="grupos-das-sessoes">
        {grupos.map((g) => (
          <option key={g} value={g} />
        ))}
      </datalist>
      <div className="flex items-center gap-1.5">
        {(Object.keys(CORES_DA_SESSAO) as CorDaSessao[]).map((cor) => (
          <button
            key={cor}
            type="button"
            title={cor}
            aria-pressed={a.cor === cor}
            onClick={() => mudar(id, { cor: a.cor === cor ? undefined : cor })}
            className={`w-4 h-4 rounded-full cursor-pointer ${CORES_DA_SESSAO[cor]} ${
              a.cor === cor ? "ring-2 ring-offset-2 ring-offset-painel ring-zinc-300" : "opacity-70 hover:opacity-100"
            }`}
          />
        ))}
        {a.cor && <span className="ml-1 text-[10px] text-zinc-500">clique de novo para tirar a cor</span>}
      </div>
    </section>
  );
}
