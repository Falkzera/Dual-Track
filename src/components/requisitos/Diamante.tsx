// O Diamante Duplo: o problema (descobrir e definir) e a solução (desenvolver e entregar),
// com os frames de cada fase, quantos itens cada um tem nos documentos e o que falta.

import type { Doc, Fase, Frame } from "../../lib/requisitos/quadro";
import { COR_DA_FASE } from "./nos";

const FASES: { id: Fase; titulo: string; texto: string }[] = [
  { id: "descobrir", titulo: "Descobrir", texto: "Entender o problema com quem o vive: entrevistas sobre episódios do passado e a matriz CSD." },
  { id: "definir", titulo: "Definir", texto: "Escolher o problema certo: síntese, persona, job stories, árvore de oportunidades e premissas." },
  { id: "desenvolver", titulo: "Desenvolver", texto: "Gerar e escolher soluções com o cliente: visão, é e não é, faz e não faz, funcionalidades e ondas." },
  { id: "entregar", titulo: "Entregar", texto: "Especificar e validar: story map, histórias com Gherkin, métricas e teste com quem usa." },
];

// As metades dos dois losangos, na ordem das fases.
const METADES = [
  "20,150 250,20 250,280",
  "250,20 480,150 250,280",
  "520,150 750,20 750,280",
  "750,20 980,150 750,280",
];

interface Props {
  frames: Frame[];
  produto: Doc | null;
  mapa: Doc | null;
  onAbrirFrame: (id: string) => void;
}

const contar = (f: Frame) => f.grupos.reduce((soma, g) => soma + g.itens.length, 0);

export function Diamante({ frames, produto, mapa, onAbrirFrame }: Props) {
  const lidos = [produto?.arquivo, mapa?.arquivo].filter(Boolean).join(" e ");
  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-baseline justify-between gap-4 mb-1">
          <h2 className="text-lg font-semibold text-zinc-100">Diamante Duplo</h2>
          <span className="text-[11px] font-mono text-zinc-500">{lidos ? `lido de ${lidos}` : "sem documento de produto nem mapa nesta pasta"}</span>
        </div>
        <p className="text-xs text-zinc-400 mb-5">
          Cada diamante abre (divergir) e fecha (convergir). O erro mais comum é começar no segundo, indo direto do pedido à solução.
        </p>

        <svg viewBox="0 0 1000 300" className="w-full h-auto">
          <text x="250" y="12" textAnchor="middle" className="fill-zinc-500 text-[13px]">O problema</text>
          <text x="750" y="12" textAnchor="middle" className="fill-zinc-500 text-[13px]">A solução</text>
          {FASES.map((fase, i) => (
            <g key={fase.id}>
              <polygon points={METADES[i]} fill={COR_DA_FASE[fase.id]} fillOpacity={0.14} stroke={COR_DA_FASE[fase.id]} strokeOpacity={0.55} strokeWidth={1.5} />
              <text x={[150, 350, 650, 850][i]} y="156" textAnchor="middle" className="fill-zinc-100 text-[17px] font-semibold">
                {fase.titulo}
              </text>
            </g>
          ))}
        </svg>

        <div className="grid grid-cols-4 gap-3 mt-4">
          {FASES.map((fase) => (
            <section key={fase.id} className="rounded-lg border border-[#1d222e] bg-[#0f1117] p-3">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COR_DA_FASE[fase.id] }} />
                <h3 className="text-sm font-semibold text-zinc-100">{fase.titulo}</h3>
              </div>
              <p className="text-[11px] text-zinc-500 leading-snug mb-3">{fase.texto}</p>
              <div className="space-y-1.5">
                {frames
                  .filter((f) => f.fase === fase.id)
                  .map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onAbrirFrame(f.id)}
                      title={f.aviso || f.fonte}
                      className="w-full text-left px-2.5 py-2 rounded-md border border-[#222735] bg-[#141720] hover:border-[#343b50] cursor-pointer transition"
                    >
                      <div className="text-xs text-zinc-200">{f.titulo}</div>
                      <div className={`text-[10px] font-mono mt-0.5 ${f.vazio ? "text-zinc-500" : f.aviso ? "text-amber-300/80" : "text-emerald-400"}`}>
                        {f.vazio ? "falta nos documentos" : `${contar(f)} itens${f.aviso ? " · incompleto" : ""}`}
                      </div>
                    </button>
                  ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
