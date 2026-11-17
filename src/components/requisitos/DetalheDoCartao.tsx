// O cartão do story map aberto: o que ele é por inteiro, de onde vem (com as referências
// clicáveis), a onda, as histórias com os cenários e onde ele é citado fora do escopo. O botão
// Editar troca a leitura pelo formulário, que grava no mapa, e Apagar pede confirmação antes.

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Pencil, Trash2, X } from "lucide-react";
import type { Doc } from "../../lib/requisitos/quadro";
import { detalheDoCartao } from "../../lib/requisitos/cartao";
import type { Indice } from "../../lib/requisitos/referencias";
import { TextoComReferencias } from "./Referencias";
import { EdicaoDoCartao } from "./EdicaoDoCartao";
import { ApagarCartao } from "./ApagarCartao";
import { COR_DO_POSTIT } from "./nos";

interface Props {
  codigo: string;
  mapa: Doc;
  indice: Indice;
  repoPath: string | null;
  atividades: string[];
  ondas: string[];
  onFechar: () => void;
  onSalvo: () => void;
}

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-1.5">
      <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">{titulo}</h3>
      {children}
    </section>
  );
}

export function DetalheDoCartao({ codigo, mapa, indice, repoPath, atividades, ondas, onFechar, onSalvo }: Props) {
  const detalhe = useMemo(() => detalheDoCartao(mapa, codigo), [mapa, codigo]);
  const [editando, setEditando] = useState(false);
  const [apagando, setApagando] = useState(false);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onFechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onFechar]);

  if (!detalhe) return null;
  const { cartao, onda, historias, citadoEm } = detalhe;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-6 pt-[8vh]" onMouseDown={onFechar}>
      <div
        role="dialog"
        aria-label={`${cartao.codigo} ${cartao.titulo}`}
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[84vh] overflow-y-auto rounded-xl border border-borda-forte bg-painel shadow-2xl"
      >
        <div className="h-1.5" style={{ backgroundColor: COR_DO_POSTIT[cartao.cor] }} />
        <div className="p-5 space-y-5">
          <header className="space-y-1">
            <div className="flex items-center gap-2 text-[11px] text-zinc-500">
              <span className="font-mono text-zinc-300">{cartao.codigo}</span>
              <span>· {cartao.atividade}</span>
              {onda ? <span>· Onda {onda.rotulo}</span> : cartao.onda && <span>· Onda {cartao.onda}</span>}
              {onda?.estado && <span className="rounded bg-elevado px-1.5 py-0.5">{onda.estado}</span>}
              <div className="ml-auto flex items-center gap-1">
                {!editando && (
                  <>
                    <button
                      type="button"
                      onClick={() => setApagando(true)}
                      title="Apagar o cartão do mapa"
                      className="p-1 rounded-md text-zinc-500 hover:bg-elevado hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditando(true)}
                      className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-zinc-400 hover:bg-elevado hover:text-zinc-100 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Editar
                    </button>
                  </>
                )}
                <button type="button" onClick={onFechar} title="Fechar (Esc)" className="p-1 rounded text-zinc-500 hover:text-zinc-200 hover:bg-elevado cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <h2 className="text-base font-medium text-zinc-100 leading-snug">{cartao.titulo}</h2>
          </header>

          {editando ? (
            <EdicaoDoCartao
              cartao={cartao}
              mapa={mapa}
              repoPath={repoPath}
              atividades={atividades}
              ondas={ondas}
              onCancelar={() => setEditando(false)}
              onSalvo={() => {
                setEditando(false);
                onSalvo();
              }}
            />
          ) : (
            <>
              {apagando && (
                <ApagarCartao
                  codigo={cartao.codigo}
                  mapa={mapa}
                  repoPath={repoPath}
                  onCancelar={() => setApagando(false)}
                  onApagado={() => {
                    onSalvo();
                    onFechar();
                  }}
                />
              )}
              <p className="text-[13px] text-zinc-200 leading-relaxed select-text">{cartao.oQueE}</p>

              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                {[
                  ["Esforço", cartao.esforco],
                  ["Valor de negócio", cartao.valor],
                  ["Para quem usa", cartao.amor],
                ].map(([rotulo, valor]) => (
                  <span key={rotulo} className="rounded-md bg-elevado px-2 py-1 text-zinc-400">
                    {rotulo} <b className="font-mono font-medium text-zinc-100">{valor || "?"}</b>
                  </span>
                ))}
                <span className="flex items-center gap-1.5 rounded-md bg-elevado px-2 py-1 text-zinc-400">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COR_DO_POSTIT[cartao.cor] }} />
                  {cartao.confianca || "confiança não escrita"}
                </span>
              </div>

              {cartao.origem && (
                <Bloco titulo="De onde vem">
                  <TextoComReferencias texto={cartao.origem} indice={indice} className="text-xs text-zinc-300" />
                </Bloco>
              )}

              <Bloco titulo={historias.length === 1 ? "A história" : `As histórias (${historias.length})`}>
                {historias.length === 0 && (
                  <p className="text-xs text-zinc-500">Nenhuma história deste cartão no mapa ainda. Os cenários costumam ser escritos quando a onda é a próxima.</p>
                )}
                {historias.map((h) => (
                  <div key={h.id} className="rounded-lg border border-borda p-3 space-y-2">
                    <div className="flex items-baseline gap-2 text-xs">
                      <span className="font-mono text-zinc-400">{h.id}</span>
                      <span className="font-medium text-zinc-100">{h.titulo}</span>
                      {h.trilha && <span className="ml-auto text-[10px] text-zinc-500">{h.trilha}</span>}
                    </div>
                    {h.comoQuero && <p className="text-xs text-zinc-300 leading-relaxed">{h.comoQuero}</p>}
                    {h.origem && <TextoComReferencias texto={`Origem: ${h.origem}`} indice={indice} className="text-[11px] text-zinc-400" />}
                    {h.cenarios && (
                      <pre className="rounded-md bg-fundo border border-borda p-2.5 text-[11px] leading-relaxed text-zinc-300 whitespace-pre-wrap font-mono select-text">
                        {h.cenarios}
                      </pre>
                    )}
                    {h.foraDoEscopo && <TextoComReferencias texto={`Fora do escopo: ${h.foraDoEscopo}`} indice={indice} className="text-[11px] text-zinc-500" />}
                  </div>
                ))}
              </Bloco>

              {citadoEm.length > 0 && (
                <Bloco titulo="Citado fora do escopo em">
                  {citadoEm.map((c) => (
                    <TextoComReferencias key={c.onde} texto={`${c.onde}: ${c.texto}`} indice={indice} className="text-[11px] text-zinc-400" />
                  ))}
                </Bloco>
              )}

              <p className="text-[10px] font-mono text-zinc-600">{mapa.arquivo}</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
