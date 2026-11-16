// O aviso de que duas ou mais worktrees estão mudando o mesmo arquivo: o merge da segunda
// vai dar conflito nele, e ainda dá tempo de combinar a ordem ou juntar a mudança.

import { AlertTriangle } from "lucide-react";
import type { ArquivoEmComum } from "../../services/tauriBridge";

export function AvisoDeConflito({ conflitos }: { conflitos: ArquivoEmComum[] }) {
  if (conflitos.length === 0) return null;
  const certos = conflitos.filter((c) => c.certo).length;
  const titulo =
    certos > 0
      ? `${certos === 1 ? "1 arquivo vai" : `${certos} arquivos vão`} dar conflito no merge entre worktrees`
      : `${conflitos.length === 1 ? "1 arquivo está mudando" : `${conflitos.length} arquivos estão mudando`} em mais de uma worktree, de jeitos diferentes. Pode dar conflito no merge`;
  return (
    <details className="mb-3 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
      <summary className="cursor-pointer flex items-center gap-2">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>{titulo}.</span>
      </summary>
      <ul className="mt-2 space-y-1">
        {conflitos.slice(0, 20).map((c) => (
          <li key={c.path} className="flex flex-wrap gap-x-2 text-[11px]">
            <span className="font-mono text-amber-100">{c.path}</span>
            {c.certo && <span className="text-rose-300">conflito certo</span>}
            <span className="text-amber-300/80">{c.worktrees.join(", ")}</span>
          </li>
        ))}
        {conflitos.length > 20 && <li className="text-[11px] text-amber-300/80">E mais {conflitos.length - 20}.</li>}
      </ul>
    </details>
  );
}
