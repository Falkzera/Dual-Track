// O quadro dos requisitos, no estilo do board da oficina, desenhado com o React Flow. Só de
// leitura: dá para andar e dar zoom, e um clique no post-it mostra o texto inteiro ao lado, com
// as referências (a fonte, a origem) clicáveis até o trecho de onde vieram.

import { useEffect, useMemo, useState } from "react";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useReactFlow,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { X } from "lucide-react";
import type { Frame } from "../../lib/requisitos/quadro";
import type { Indice } from "../../lib/requisitos/referencias";
import { TextoComReferencias } from "./Referencias";
import { layoutDoQuadro, type DadosPostIt } from "./layoutDoQuadro";
import { COR_DO_POSTIT, TIPOS_DE_NO } from "./nos";
import { useTemaDaTela } from "../painel/useAjustes";

/** O frame a centralizar; `vez` muda a cada pedido, para o mesmo frame poder ser pedido de novo. */
export interface Foco {
  id: string;
  vez: number;
}

interface Props {
  frames: Frame[];
  foco: Foco | null;
  indice: Indice;
}

const CORES = {
  escuro: { frame: "#1d2230", pontos: "#1b1f2b", mascara: "rgba(11,12,15,0.72)", fundo: "#0e1015" },
  claro: { frame: "#d4d4d8", pontos: "#d4d4d8", mascara: "rgba(246,246,247,0.72)", fundo: "#ffffff" },
};

function Quadro({ frames, foco, indice }: Props) {
  const { nos, arestas } = useMemo(() => layoutDoQuadro(frames), [frames]);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(nos);
  const [escolhido, setEscolhido] = useState<DadosPostIt | null>(null);
  const { fitView } = useReactFlow();
  const tema = useTemaDaTela();
  const cores = CORES[tema];
  const corNoMapa = (n: Node) =>
    n.type === "postit" ? COR_DO_POSTIT[(n.data as DadosPostIt).postit.cor] : n.type === "frame" ? cores.frame : "transparent";

  useEffect(() => setNodes(nos), [nos, setNodes]);

  useEffect(() => {
    if (!foco) return;
    // Espera os nós entrarem no React Flow antes de centralizar.
    const pedido = window.setTimeout(() => {
      void fitView({ nodes: [{ id: `frame-${foco.id}` }], duration: 500, padding: 0.06 });
    }, 60);
    return () => window.clearTimeout(pedido);
  }, [foco, fitView]);

  return (
    <div className="absolute inset-0">
      <ReactFlow
        nodes={nodes}
        edges={arestas}
        onNodesChange={onNodesChange}
        nodeTypes={TIPOS_DE_NO}
        nodesDraggable={false}
        nodesConnectable={false}
        edgesFocusable={false}
        onNodeClick={(_, n) => setEscolhido(n.type === "postit" ? (n.data as DadosPostIt) : null)}
        onPaneClick={() => setEscolhido(null)}
        fitView
        fitViewOptions={foco ? { nodes: [{ id: `frame-${foco.id}` }], padding: 0.06 } : { padding: 0.04 }}
        minZoom={0.04}
        maxZoom={2}
        colorMode={tema === "claro" ? "light" : "dark"}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={28} color={cores.pontos} />
        <Controls showInteractive={false} />
        <MiniMap pannable zoomable nodeColor={corNoMapa} maskColor={cores.mascara} style={{ backgroundColor: cores.fundo }} />
      </ReactFlow>

      {escolhido && (
        <aside className="absolute top-3 right-3 w-80 max-h-[calc(100%-24px)] overflow-y-auto rounded-lg border border-borda-forte bg-painel/95 p-4 shadow-2xl">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="text-[11px] text-zinc-500">
              {escolhido.frame.titulo} · {escolhido.grupo}
            </div>
            <button type="button" onClick={() => setEscolhido(null)} className="text-zinc-500 hover:text-zinc-200 cursor-pointer" title="Fechar">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="w-full h-1 rounded-full mb-3" style={{ backgroundColor: COR_DO_POSTIT[escolhido.postit.cor] }} />
          <p className="text-sm text-zinc-100 leading-relaxed select-text">{escolhido.postit.texto}</p>
          {escolhido.postit.detalhe && (
            <TextoComReferencias
              key={escolhido.postit.id}
              texto={escolhido.postit.detalhe}
              indice={indice}
              className="mt-3 text-xs text-zinc-400 leading-relaxed"
            />
          )}
          {escolhido.frame.fonte && <p className="mt-4 text-[10px] font-mono text-zinc-600">{escolhido.frame.fonte}</p>}
        </aside>
      )}
    </div>
  );
}

export function QuadroDeRequisitos(props: Props) {
  return (
    <ReactFlowProvider>
      <Quadro {...props} />
    </ReactFlowProvider>
  );
}
