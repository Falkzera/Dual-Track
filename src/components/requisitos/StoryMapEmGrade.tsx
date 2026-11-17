// O story map do mapa de histórias em tela cheia: as atividades em cima, da esquerda para a
// direita, e uma fatia (onda) por linha, com o nome dela numa faixa por cima. O cartão que está
// na revisão das funcionalidades traz o esforço (E), o valor de negócio ($) e o valor para quem
// usa (♥), com a cor da confiança, e abre o detalhe no clique. Rola para o lado quando as
// atividades não cabem.

import { Plus } from "lucide-react";
import type { CartaoRevisado, StoryMap } from "../../lib/requisitos/quadro";
import { COR_DO_POSTIT } from "./nos";

interface Props {
  storyMap: StoryMap | null;
  revisao: Map<string, CartaoRevisado>;
  arquivo: string | null;
  onAbrirCartao: (codigo: string) => void;
  onNovoCartao?: () => void;
}

const CONFIANCA = [
  { cor: COR_DO_POSTIT.verde, rotulo: "sabemos fazer" },
  { cor: COR_DO_POSTIT.amarelo, rotulo: "uma dúvida a tirar" },
  { cor: COR_DO_POSTIT.vermelho, rotulo: "incerteza grande" },
];

function Cartao({ texto, revisado, onAbrir }: { texto: string; revisado: CartaoRevisado | undefined; onAbrir: () => void }) {
  const dica = revisado ? `${revisado.codigo} · ${revisado.oQueE}\nClique para ver tudo e editar` : texto;
  return (
    <div
      title={dica}
      role={revisado ? "button" : undefined}
      tabIndex={revisado ? 0 : undefined}
      onClick={revisado ? onAbrir : undefined}
      onKeyDown={revisado ? (e) => e.key === "Enter" && onAbrir() : undefined}
      className={`rounded-[3px] px-2 py-1.5 text-[11px] leading-snug text-[#1d1d24] ${
        revisado ? "cursor-pointer transition hover:brightness-95 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-400" : ""
      }`}
      style={{ backgroundColor: COR_DO_POSTIT[revisado?.cor ?? "rosa"] }}
    >
      {texto}
      {revisado && (
        <div className="mt-1 flex gap-2 font-mono text-[10px] text-[#1d1d24]/70">
          <span>{revisado.esforco}</span>
          <span>{revisado.valor}</span>
          <span>{revisado.amor}</span>
        </div>
      )}
    </div>
  );
}

export function StoryMapEmGrade({ storyMap, revisao, arquivo, onAbrirCartao, onNovoCartao }: Props) {
  if (!storyMap) {
    return (
      <div className="flex-1 p-6 text-xs text-zinc-400">
        {arquivo
          ? `O mapa (${arquivo}) não tem a seção "## O story map" com a tabela das atividades.`
          : "Esta pasta não tem o mapa de histórias (docs/mapa-de-historias.md ou docs/02-mapa-de-historias.md)."}
      </div>
    );
  }
  const colunas = storyMap.atividades.length;
  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="px-4 pt-3 pb-2 border-b border-borda text-[11px] text-zinc-400 leading-relaxed">
        <div className="flex items-center gap-2">
          <span>
            As atividades de quem usa em cima, da esquerda para a direita, e uma onda por linha
            {arquivo && <span className="text-zinc-600"> · {arquivo}</span>}
          </span>
          {onNovoCartao && (
            <button
              type="button"
              onClick={onNovoCartao}
              className="ml-auto shrink-0 flex items-center gap-1 rounded-md border border-borda px-2 py-1 text-[11px] text-zinc-300 hover:bg-elevado cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              Novo cartão
            </button>
          )}
        </div>
        {revisao.size > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
            <span>
              Em cada cartão: <b className="font-mono text-zinc-300">E</b> o esforço, <b className="font-mono text-zinc-300">$</b> o valor
              de negócio e <b className="font-mono text-zinc-300">♥</b> o valor para quem usa. A cor é a confiança, e o clique abre o cartão:
            </span>
            {CONFIANCA.map((c) => (
              <span key={c.rotulo} className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: c.cor }} />
                {c.rotulo}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="flex-1 min-h-0 overflow-auto p-4">
        <table className="border-separate border-spacing-x-2 border-spacing-y-1">
          <thead>
            <tr>
              {storyMap.atividades.map((a) => (
                <th
                  key={a}
                  className="sticky top-0 z-10 min-w-[200px] w-[200px] rounded-md px-3 py-2 text-left text-xs font-semibold text-[#1d1d24]"
                  style={{ backgroundColor: COR_DO_POSTIT.roxo }}
                >
                  {a}
                </th>
              ))}
            </tr>
          </thead>
          {storyMap.fatias.map((fatia) => (
            <tbody key={fatia.rotulo}>
              <tr>
                <th colSpan={colunas} className="pt-3 pb-0.5 text-left text-[11px] font-semibold text-zinc-300">
                  <span className="sticky left-0 inline-block border-b border-borda-forte pb-0.5 pr-2">{fatia.rotulo}</span>
                </th>
              </tr>
              <tr>
                {fatia.celulas.map((itens, c) => (
                  <td key={c} className="align-top rounded-md bg-painel p-1.5">
                    <div className="space-y-1.5 min-h-[28px]">
                      {itens.map((t) => {
                        const codigo = /^C\d+/.exec(t)?.[0] ?? "";
                        return <Cartao key={t} texto={t} revisado={revisao.get(codigo)} onAbrir={() => onAbrirCartao(codigo)} />;
                      })}
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}
