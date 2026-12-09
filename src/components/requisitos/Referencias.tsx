// O texto com as referências clicáveis: "Briefing; F1b" vira dois chips, e o clique mostra o
// trecho de verdade (a fala, a linha da tabela, a seção) com o arquivo e a linha, e o arquivo:linha
// abre o documento na aba Código, na linha do trecho. O que não está escrito nos documentos
// aparece como não encontrado, sem nada para abrir.

import { createContext, useContext, useState } from "react";
import { FileText } from "lucide-react";
import { acharReferencia, pedacosComReferencias, type Indice } from "../../lib/requisitos/referencias";

/** Quem abre o documento na linha (a tela de fora, que leva para a aba Código). */
export const AbrirNoDocumento = createContext<((arquivo: string, linha: number) => void) | null>(null);

interface Props {
  texto: string;
  indice: Indice;
  className?: string;
}

export function TextoComReferencias({ texto, indice, className = "" }: Props) {
  const [aberta, setAberta] = useState<string | null>(null);
  const definicoes = aberta ? acharReferencia(indice, aberta) : [];
  const abrir = useContext(AbrirNoDocumento);

  return (
    <div className={className}>
      <p className="whitespace-pre-line select-text">
        {pedacosComReferencias(texto, indice).map((p, i) =>
          p.ref ? (
            <button
              key={i}
              type="button"
              onClick={() => setAberta((a) => (a === p.ref ? null : (p.ref ?? null)))}
              title="Ver o trecho"
              className={`font-mono rounded px-0.5 cursor-pointer underline decoration-dotted underline-offset-2 ${
                aberta === p.ref ? "bg-ativo text-zinc-50" : "text-indigo-300 hover:bg-elevado"
              }`}
            >
              {p.texto}
            </button>
          ) : (
            <span key={i}>{p.texto}</span>
          )
        )}
      </p>
      {aberta && (
        <div className="mt-2 space-y-2">
          {definicoes.length === 0 && (
            <p className="rounded-md bg-elevado px-2.5 py-2 text-[11px] text-zinc-500">
              {aberta} não foi encontrado no produto, no discovery, no mapa nem nos ADRs desta pasta.
            </p>
          )}
          {definicoes.map((d) => (
            <div key={`${d.arquivo}:${d.linha}`} className="rounded-md border border-borda bg-elevado px-2.5 py-2">
              {abrir ? (
                <button
                  type="button"
                  onClick={() => abrir(d.arquivo, d.linha)}
                  title={`Abrir ${d.arquivo} na linha ${d.linha}, na aba Código`}
                  className="flex max-w-full items-center gap-1 text-[10px] font-mono text-indigo-300 hover:text-indigo-200 cursor-pointer"
                >
                  <FileText className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    {d.arquivo}:{d.linha} · {d.secao}
                  </span>
                </button>
              ) : (
                <div className="text-[10px] font-mono text-zinc-500 truncate" title={`${d.arquivo}:${d.linha} · ${d.secao}`}>
                  {d.arquivo}:{d.linha} · {d.secao}
                </div>
              )}
              <p className="mt-1 text-[11.5px] leading-relaxed text-zinc-200 whitespace-pre-wrap select-text">{d.trecho}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
