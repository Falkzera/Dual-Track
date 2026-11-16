import { AlertTriangle, Check } from "lucide-react";
import type { LigacaoDeValidacao } from "./useLigacaoDeValidacao";

interface PautaDaLigacaoProps {
  ligacao: LigacaoDeValidacao;
  rotuloDaOnda: string;
}

export function PautaDaLigacao({ ligacao, rotuloDaOnda }: PautaDaLigacaoProps) {
  return (
    <div className="col-span-5 border-r border-[#1f2430] bg-[#0e1015] overflow-y-auto divide-y divide-[#1a1d26]">
      <div className="px-3.5 py-2 text-[10px] font-mono uppercase tracking-wider text-zinc-500 bg-[#111318] flex items-center justify-between">
        <span>Pauta de Requisitos · {rotuloDaOnda}</span>
        <span>Clique para ouvir a Narradora</span>
      </div>

      {ligacao.agenda.length === 0 && (
        <div className="p-4 text-xs text-zinc-500">
          Nenhuma história desta onda foi encontrada no mapa para montar a pauta.
        </div>
      )}

      {ligacao.agenda.map((item, idx) => {
        const isCurrent = idx === ligacao.currentIndex;
        return (
          <div
            key={item.id}
            onClick={() => ligacao.selecionarItem(idx)}
            className={`p-3.5 transition cursor-pointer space-y-1.5 ${
              isCurrent ? "bg-[#161922] border-l-2 border-l-indigo-500" : "hover:bg-[#13161d]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-mono text-xs font-semibold text-indigo-400">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="font-mono text-xs font-semibold text-zinc-200 truncate">
                  {item.code}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#0b0c0f] border border-[#1f2430] text-zinc-400 truncate">
                  {item.categoryLabel}
                </span>
              </div>

              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono shrink-0 ${
                  item.status === "VALIDATED"
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    : item.status === "NEEDS_CHANGE"
                      ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                      : "bg-[#0b0c0f] text-zinc-500 border border-[#1f2430]"
                }`}
              >
                {item.status === "VALIDATED"
                  ? "✓ VALIDADO"
                  : item.status === "NEEDS_CHANGE"
                    ? "✎ AJUSTE"
                    : "PENDENTE"}
              </span>
            </div>

            <div className="text-xs font-medium text-zinc-200 leading-snug">{item.title}</div>

            {item.userVoiceNote && (
              <div
                className={`px-2 py-1 rounded text-[11px] font-mono flex items-center gap-1.5 ${
                  item.status === "NEEDS_CHANGE"
                    ? "bg-amber-500/10 text-amber-300 border border-amber-500/25"
                    : "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                }`}
              >
                {item.status === "NEEDS_CHANGE" ? (
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                ) : (
                  <Check className="w-3 h-3 shrink-0" />
                )}
                <span className="truncate">“{item.userVoiceNote}”</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
