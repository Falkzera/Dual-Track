// A visão de requisitos: o Diamante, o Quadro e o Story map, todos lidos do documento de
// produto e do mapa de histórias da pasta. Fica montada enquanto se troca entre as três abas,
// para o quadro guardar o frame em foco e a leitura não recomeçar.

import { useMemo, useState } from "react";
import { montarQuadro, revisaoDoMapa, storyMapDoMapa } from "../../lib/requisitos/quadro";
import { MODO_DEMONSTRACAO, type CenterStageMode } from "../painel/tipos";
import { useDocumentosDoProjeto } from "./useDocumentosDoProjeto";
import { Diamante } from "./Diamante";
import { QuadroDeRequisitos, type Foco } from "./QuadroDeRequisitos";
import { StoryMapEmGrade } from "./StoryMapEmGrade";

interface Props {
  modo: CenterStageMode;
  repoPath: string | null;
  setCenterMode: (m: CenterStageMode) => void;
}

function Aviso({ texto }: { texto: string }) {
  return <div className="flex-1 p-6 text-xs text-zinc-400">{texto}</div>;
}

export function VisaoDeRequisitos({ modo, repoPath, setCenterMode }: Props) {
  const { produto, mapa, lido } = useDocumentosDoProjeto(repoPath);
  const frames = useMemo(() => montarQuadro(produto, mapa), [produto, mapa]);
  const storyMap = useMemo(() => storyMapDoMapa(mapa), [mapa]);
  const revisao = useMemo(() => revisaoDoMapa(mapa), [mapa]);
  const [foco, setFoco] = useState<Foco | null>(null);

  if (MODO_DEMONSTRACAO) {
    return <Aviso texto="No navegador não há como ler os documentos do projeto. Abra a janela do app para ver o Diamante, o Quadro e o Story map." />;
  }
  if (!lido) return <Aviso texto="Lendo os documentos do projeto..." />;

  if (modo === "diamante") {
    return (
      <Diamante
        frames={frames}
        produto={produto}
        mapa={mapa}
        onAbrirFrame={(id) => {
          setFoco((antes) => ({ id, vez: (antes?.vez ?? 0) + 1 }));
          setCenterMode("quadro");
        }}
      />
    );
  }
  if (modo === "storymap") return <StoryMapEmGrade storyMap={storyMap} revisao={revisao} arquivo={mapa?.arquivo ?? null} />;
  return (
    <div className="flex-1 min-h-0 relative">
      <QuadroDeRequisitos frames={frames} foco={foco} />
    </div>
  );
}
