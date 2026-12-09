// A partição direita: a divisória arrastável e o painel que alterna entre a história escolhida,
// o arquivo aberto ao lado do palco e, no Kanban, o detalhe da sessão escolhida (H18.1).

import { Divisoria } from "./Divisoria";
import React from "react";
import { X } from "lucide-react";
import type { UserStoryCard } from "../../types";
import type { CenterStageMode, RightPaneMode } from "./tipos";

interface Props {
  draggingDivider: "left" | "right" | "bottom" | null;
  setDraggingDivider: (d: "left" | "right" | "bottom" | null) => void;
  rightWidth: number;
  setRightWidth: (n: number) => void;
  effectiveRightMode: RightPaneMode;
  setRightMode: (m: RightPaneMode) => void;
  centerMode: CenterStageMode;
  selectedStory: UserStoryCard | undefined;
  syncedStories: UserStoryCard[];
  setSelectedStoryCode: (c: string) => void;
  inspectedFilePath: string;
  onFechar: () => void;
  visor: React.ReactNode;
  inspetor: React.ReactNode;
  /** O detalhe da sessão escolhida no Kanban; sem sessão aberta, nenhum. */
  sessao?: React.ReactNode;
}

export function PainelDireito({
  draggingDivider,
  setDraggingDivider,
  rightWidth,
  setRightWidth,
  effectiveRightMode,
  setRightMode,
  centerMode,
  selectedStory,
  syncedStories,
  setSelectedStoryCode,
  inspectedFilePath,
  onFechar,
  visor,
  inspetor,
  sessao,
}: Props) {
  return (
    <>
      <Divisoria
        arrastando={draggingDivider === "right"}
        onArrastar={() => setDraggingDivider("right")}
        onPadrao={() => setRightWidth(430)}
        titulo="Arraste para mudar a largura do painel (duplo clique volta ao padrão)"
      />

      <aside
        style={{ width: `${rightWidth}px` }}
        className="bg-fundo flex flex-col shrink-0 overflow-hidden"
      >
        {/* Header limpo do Painel Direito: alterna entre História e Split de Código */}
        <div className="h-8 px-3 border-b border-borda flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setRightMode("historia")}
              className={`px-2 py-0.5 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer transition ${
                effectiveRightMode === "historia"
                  ? "bg-ativo text-zinc-50"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              História {selectedStory?.code.split(" ")[0] ?? "-"}
            </button>

            {/* Só mostra a opção de Editor Split quando o centro NÃO é o Editor */}
            {centerMode !== "codigo" && (
              <button
                type="button"
                onClick={() => setRightMode("codigo_split")}
                className={`px-2 py-0.5 rounded text-[11px] font-medium flex items-center gap-1.5 cursor-pointer transition ${
                  effectiveRightMode === "codigo_split"
                    ? "bg-ativo text-emerald-300"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className="font-mono truncate max-w-[140px]">
                  {inspectedFilePath.split("/").pop()}
                </span>
              </button>
            )}
            {sessao && (
              <button
                type="button"
                onClick={() => setRightMode("sessao")}
                className={`px-2 py-0.5 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer transition ${
                  effectiveRightMode === "sessao" ? "bg-ativo text-zinc-50" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Sessão
              </button>
            )}
          </div>

          {/* Seletor rápido das histórias da onda */}
          <div className="flex items-center gap-1 overflow-x-auto max-w-[45%] ml-auto">
            {syncedStories.map((st) => {
              const shortId = st.code.split(" ")[0];
              const isSel = selectedStory?.code === st.code;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setSelectedStoryCode(st.code);
                    setRightMode("historia");
                  }}
                  className={`px-1.5 py-0.5 rounded font-mono text-[10px] cursor-pointer transition ${
                    isSel
                      ? "bg-indigo-500/25 text-indigo-200 border border-indigo-500/40"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {shortId}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onFechar}
            title="Fechar (⌘J)"
            className="p-1 rounded text-zinc-500 hover:text-zinc-200 hover:bg-elevado cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* CONTEÚDO A: EDITOR EM SPLIT LATERAL (Quando o centro está no Kanban/Voz/Escopo) */}
          {effectiveRightMode === "codigo_split" ? (
            visor
          ) : effectiveRightMode === "sessao" && sessao ? (
            <div className="flex-1 min-h-0 overflow-y-auto bg-painel">{sessao}</div>
          ) : (
            inspetor
          )}
      </aside>
    </>
  );
}
