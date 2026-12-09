// O Diamante Duplo: o problema (descobrir e definir) e a solução (desenvolver e entregar),
// com quanto do que cada fase pede já está escrito, os frames de cada fase e o documento de cada
// parte, que abre o documento na linha dela (H18.2). A parte que não está escrita é pendente.

import { useContext } from "react";
import type { Doc, Fase, Frame, ParteDoFrame } from "../../lib/requisitos/quadro";
import { andamentoDasFases, estadoNoDiamante, type TomNoDiamante } from "../../lib/requisitos/diamante";
import { COR_DA_FASE } from "./nos";
import { AbrirNoDocumento } from "./Referencias";

const FASES: Record<Fase, { titulo: string; texto: string }> = {
  descobrir: { titulo: "Descobrir", texto: "Entender o problema com quem o vive: entrevistas sobre episódios do passado e a matriz CSD." },
  definir: { titulo: "Definir", texto: "Escolher o problema certo: síntese, persona, job stories, árvore de oportunidades e premissas." },
  desenvolver: { titulo: "Desenvolver", texto: "Gerar e escolher soluções com o cliente: visão, é e não é, faz e não faz, funcionalidades e ondas." },
  entregar: { titulo: "Entregar", texto: "Especificar e validar: story map, histórias com Gherkin, métricas e teste com quem usa." },
};

// As metades dos dois losangos, na ordem das fases, e o meio de cada uma.
const METADES = ["20,150 250,20 250,280", "250,20 480,150 250,280", "520,150 750,20 750,280", "750,20 980,150 750,280"];
const MEIOS = [150, 350, 650, 850];

const COR_DO_TOM: Record<TomNoDiamante, string> = {
  pendente: "text-zinc-500",
  incompleto: "text-amber-300/80",
  escrito: "text-emerald-400",
};

interface Props {
  frames: Frame[];
  /** Os documentos lidos; o que não existe vem null. */
  lidos: (Doc | null)[];
  onAbrirFrame: (id: string) => void;
}

function listar(arquivos: string[]): string {
  return arquivos.length > 1 ? `${arquivos.slice(0, -1).join(", ")} e ${arquivos[arquivos.length - 1]}` : arquivos[0] ?? "";
}

export function Diamante({ frames, lidos, onAbrirFrame }: Props) {
  const arquivos = lidos.filter((d): d is Doc => d !== null).map((d) => d.arquivo);
  const andamento = andamentoDasFases(frames);
  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-baseline justify-between gap-4 mb-1">
          <h2 className="text-lg font-semibold text-zinc-100">Diamante Duplo</h2>
          <span className="text-[11px] font-mono text-zinc-500">
            {arquivos.length ? `lido de ${listar(arquivos)}` : "sem documento de produto, de discovery nem mapa nesta pasta"}
          </span>
        </div>
        <p className="text-xs text-zinc-400 mb-5">
          Cada diamante abre (divergir) e fecha (convergir). O erro mais comum é começar no segundo, indo direto do pedido à solução.
        </p>

        <svg viewBox="0 0 1000 300" className="w-full h-auto">
          <text x="250" y="12" textAnchor="middle" className="fill-zinc-500 text-[13px]">O problema</text>
          <text x="750" y="12" textAnchor="middle" className="fill-zinc-500 text-[13px]">A solução</text>
          {andamento.map((a, i) => (
            <g key={a.fase}>
              <polygon
                points={METADES[i]}
                fill={COR_DA_FASE[a.fase]}
                fillOpacity={0.05 + 0.3 * (a.pedidas ? a.escritas / a.pedidas : 0)}
                stroke={COR_DA_FASE[a.fase]}
                strokeOpacity={0.55}
                strokeWidth={1.5}
              />
              <text x={MEIOS[i]} y="150" textAnchor="middle" className="fill-zinc-100 text-[17px] font-semibold">
                {FASES[a.fase].titulo}
              </text>
              <text x={MEIOS[i]} y="172" textAnchor="middle" className="fill-zinc-400 text-[12px] font-mono">
                {a.escritas} de {a.pedidas}
              </text>
            </g>
          ))}
        </svg>

        <div className="grid grid-cols-4 gap-3 mt-4">
          {andamento.map((a) => (
            <section key={a.fase} className="rounded-lg border border-borda bg-painel p-3">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COR_DA_FASE[a.fase] }} />
                <h3 className="text-sm font-semibold text-zinc-100">{FASES[a.fase].titulo}</h3>
                <span className="ml-auto text-[11px] font-mono text-zinc-400" title="Partes escritas do que a fase pede">
                  {a.escritas} de {a.pedidas}
                </span>
              </div>
              <div className="h-1 rounded-full bg-elevado mb-2 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${a.pedidas ? (100 * a.escritas) / a.pedidas : 0}%`, backgroundColor: COR_DA_FASE[a.fase] }}
                />
              </div>
              <p className="text-[11px] text-zinc-500 leading-snug mb-3">{FASES[a.fase].texto}</p>
              <div className="space-y-1.5">
                {frames
                  .filter((f) => f.fase === a.fase)
                  .map((f) => (
                    <FrameNoDiamante key={f.id} frame={f} cor={COR_DA_FASE[a.fase]} onAbrir={() => onAbrirFrame(f.id)} />
                  ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

function FrameNoDiamante({ frame, cor, onAbrir }: { frame: Frame; cor: string; onAbrir: () => void }) {
  const estado = estadoNoDiamante(frame);
  return (
    <div className="rounded-md border border-borda-forte bg-elevado">
      <button type="button" onClick={onAbrir} title={frame.aviso || frame.fonte} className="w-full text-left px-2.5 pt-2 pb-1 cursor-pointer text-zinc-200 hover:text-zinc-100">
        <div className="text-xs">{frame.titulo}</div>
        {/* Todo pendente, as linhas das partes já dizem, com o documento. */}
        {estado.tom !== "pendente" && <div className={`text-[10px] font-mono mt-0.5 ${COR_DO_TOM[estado.tom]}`}>{estado.texto}</div>}
      </button>
      <ul className="px-2.5 pb-2 space-y-0.5">
        {frame.pecas.map((p) => (
          <ParteNoDiamante key={p.nome} parte={p} cor={cor} comRotulo={frame.pecas.length > 1} />
        ))}
      </ul>
    </div>
  );
}

function ParteNoDiamante({ parte, cor, comRotulo }: { parte: ParteDoFrame; cor: string; comRotulo: boolean }) {
  const abrir = useContext(AbrirNoDocumento);
  const rotulo = comRotulo ? <span className="text-zinc-400">{parte.rotulo} · </span> : null;
  if (!parte.escrita) {
    const onde = parte.arquivo ?? parte.esperado.split(" ou ")[0];
    const porque = parte.achou ? `${parte.nome} em ${onde} está vazia ou noutro formato` : `${parte.nome} em ${parte.arquivo ?? parte.esperado}`;
    return (
      <li className="flex items-center gap-1.5 text-[10px] text-zinc-500 min-w-0" title={`Pendente: ${porque}`}>
        <span className="w-1.5 h-1.5 rounded-full border border-zinc-500 shrink-0" />
        <span className="truncate">
          {rotulo}pendente em <span className="font-mono">{onde}</span>
        </span>
      </li>
    );
  }
  const linha = parte.linha ?? 1;
  return (
    <li className="flex items-center gap-1.5 text-[10px] min-w-0">
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: cor }} />
      <span className="truncate">
        {rotulo}
        {abrir && parte.arquivo ? (
          <button
            type="button"
            onClick={() => abrir(parte.arquivo as string, linha)}
            title={`Abrir ${parte.arquivo} na linha ${linha}`}
            className="font-mono text-zinc-400 hover:text-zinc-100 hover:underline cursor-pointer"
          >
            {parte.arquivo}
          </button>
        ) : (
          <span className="font-mono text-zinc-400">{parte.arquivo}</span>
        )}
      </span>
    </li>
  );
}
