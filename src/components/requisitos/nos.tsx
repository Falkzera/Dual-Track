// Os nós do quadro: o frame, o post-it, o rótulo de grupo e a área de um quadrante. As cores
// são as dos post-its da oficina, um pouco mais fechadas para o fundo escuro do app.

import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { Cor, Fase } from "../../lib/requisitos/quadro";
import type { DadosArea, DadosFrame, DadosPostIt, DadosRotulo } from "./layoutDoQuadro";

export const COR_DO_POSTIT: Record<Cor, string> = {
  rosa: "#f2a7d2",
  verde: "#a9dc7c",
  amarelo: "#f6dd7e",
  vermelho: "#f4a0a0",
  laranja: "#f7b77c",
  ciano: "#86ddd3",
  roxo: "#b8a8f3",
  cinza: "#cfd2da",
};

export const COR_DA_FASE: Record<Fase, string> = {
  descobrir: "#60a5fa",
  definir: "#a78bfa",
  desenvolver: "#f59e0b",
  entregar: "#34d399",
};

const invisivel = { opacity: 0, width: 1, height: 1, border: 0, minWidth: 0, minHeight: 0 };

export function FrameNo({ data }: NodeProps) {
  const { frame } = data as DadosFrame;
  return (
    <div
      className={`w-full h-full rounded-xl border-2 ${
        frame.vazio ? "border-dashed border-[#3a4052] bg-[#0d0f14]" : "border-[#262b3a] bg-[#11141b]"
      }`}
    >
      <div className="px-7 pt-5">
        <div className="flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COR_DA_FASE[frame.fase] }} />
          <h2 className="text-2xl font-semibold text-zinc-100 tracking-tight">{frame.titulo}</h2>
          {frame.fonte && <span className="text-[11px] font-mono text-zinc-500 truncate">{frame.fonte}</span>}
        </div>
        {frame.aviso && <p className={`mt-1.5 text-xs ${frame.vazio ? "text-zinc-400" : "text-amber-300/80"}`}>{frame.aviso}</p>}
      </div>
    </div>
  );
}

export function PostItNo({ data, selected }: NodeProps) {
  const { postit } = data as DadosPostIt;
  return (
    <div
      className={`w-full h-full rounded-[3px] px-2.5 py-2 shadow-md shadow-black/40 cursor-pointer ${
        selected ? "ring-2 ring-indigo-400 ring-offset-2 ring-offset-[#11141b]" : ""
      }`}
      style={{ backgroundColor: COR_DO_POSTIT[postit.cor] }}
      title={postit.texto}
    >
      <Handle type="target" position={Position.Top} isConnectable={false} style={invisivel} />
      <p className="text-[11.5px] leading-snug text-[#1d1d24] line-clamp-6 whitespace-pre-line">{postit.texto}</p>
      <Handle type="source" position={Position.Bottom} isConnectable={false} style={invisivel} />
    </div>
  );
}

export function RotuloNo({ data }: NodeProps) {
  const { texto, vertical } = data as DadosRotulo;
  if (vertical) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <span className="text-xs font-medium text-zinc-400 whitespace-nowrap -rotate-90">{texto}</span>
      </div>
    );
  }
  return <div className="w-full h-full text-[13px] font-semibold text-zinc-300 leading-tight">{texto}</div>;
}

export function AreaNo({ data }: NodeProps) {
  const { titulo, destaque } = data as DadosArea;
  return (
    <div
      className={`w-full h-full rounded-lg px-4 py-2 ${
        destaque ? "bg-amber-300/15 border border-amber-300/40" : "bg-[#161922] border border-[#222735]"
      }`}
    >
      <span className={`text-xs font-semibold ${destaque ? "text-amber-200" : "text-zinc-400"}`}>{titulo}</span>
    </div>
  );
}

export const TIPOS_DE_NO = { frame: FrameNo, postit: PostItNo, rotulo: RotuloNo, area: AreaNo };
