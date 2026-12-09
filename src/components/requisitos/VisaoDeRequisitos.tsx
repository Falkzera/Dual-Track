// A visão de requisitos: o Diamante, o Quadro e o Story map, todos lidos do documento de
// produto, do discovery, do mapa de histórias e dos ADRs da pasta, e a UML de docs/ (UC25).
// Fica montada enquanto se troca entre as três abas, para o quadro guardar o frame em foco e a
// leitura não recomeçar. As referências
// (F1b, O3, ADR-0002) se resolvem por um índice só e abrem o documento na linha pela tela de
// fora. O cartão aberto no story map e o cartão novo vêm daqui.

import { useMemo, useState } from "react";
import { montarQuadro, revisaoDoMapa, storyMapDoMapa } from "../../lib/requisitos/quadro";
import { documentosDasReferencias, indiceDeReferencias } from "../../lib/requisitos/referencias";
import { MODO_DEMONSTRACAO, type CenterStageMode } from "../painel/tipos";
import { useDocumentosDoProjeto } from "./useDocumentosDoProjeto";
import { Diamante } from "./Diamante";
import { QuadroDeRequisitos, type Foco } from "./QuadroDeRequisitos";
import { StoryMapEmGrade } from "./StoryMapEmGrade";
import { DetalheDoCartao } from "./DetalheDoCartao";
import { EdicaoDoCartao } from "./EdicaoDoCartao";
import { AbrirNoDocumento } from "./Referencias";
import { Janela } from "../projeto/Janela";
import { UmlNaTela } from "./uml/UmlNaTela";

interface Props {
  modo: CenterStageMode;
  repoPath: string | null;
  setCenterMode: (m: CenterStageMode) => void;
  onAbrirNoDocumento: (arquivo: string, linha: number) => void;
}

function Aviso({ texto }: { texto: string }) {
  return <div className="flex-1 p-6 text-xs text-zinc-400">{texto}</div>;
}

export function VisaoDeRequisitos({ modo, repoPath, setCenterMode, onAbrirNoDocumento }: Props) {
  return (
    <AbrirNoDocumento.Provider value={onAbrirNoDocumento}>
      <Visao modo={modo} repoPath={repoPath} setCenterMode={setCenterMode} />
    </AbrirNoDocumento.Provider>
  );
}

function Visao({ modo, repoPath, setCenterMode }: Omit<Props, "onAbrirNoDocumento">) {
  const { produto, mapa, discovery, adrs, lido, reler } = useDocumentosDoProjeto(repoPath);
  const frames = useMemo(() => montarQuadro(produto, mapa, discovery), [produto, mapa, discovery]);
  const storyMap = useMemo(() => storyMapDoMapa(mapa), [mapa]);
  const revisao = useMemo(() => revisaoDoMapa(mapa), [mapa]);
  const indice = useMemo(
    () => indiceDeReferencias(documentosDasReferencias({ produto, mapa, discovery, adrs })),
    [produto, mapa, discovery, adrs]
  );
  const [foco, setFoco] = useState<Foco | null>(null);
  const [cartaoAberto, setCartaoAberto] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);

  if (MODO_DEMONSTRACAO) {
    return <Aviso texto="No navegador não há como ler os documentos do projeto. Abra a janela do app para ver o Diamante, o Quadro, o Story map e a UML." />;
  }
  // A chave pela pasta: a imagem ampliada e o documento escolhido não passam para outra pasta.
  if (modo === "uml") return <UmlNaTela key={repoPath ?? ""} repoPath={repoPath} />;
  if (!lido) return <Aviso texto="Lendo os documentos do projeto..." />;

  if (modo === "diamante") {
    return (
      <Diamante
        frames={frames}
        lidos={[produto, discovery, mapa]}
        onAbrirFrame={(id) => {
          setFoco((antes) => ({ id, vez: (antes?.vez ?? 0) + 1 }));
          setCenterMode("quadro");
        }}
      />
    );
  }
  if (modo === "storymap") {
    const cartoes = [...revisao.values()];
    const atividades = storyMap?.atividades.length ? storyMap.atividades : [...new Set(cartoes.map((c) => c.atividade).filter(Boolean))];
    const ondas = [...new Set(cartoes.map((c) => c.onda).filter(Boolean))];
    return (
      <>
        <StoryMapEmGrade
          storyMap={storyMap}
          revisao={revisao}
          arquivo={mapa?.arquivo ?? null}
          onAbrirCartao={setCartaoAberto}
          onNovoCartao={revisao.size > 0 ? () => setCriando(true) : undefined}
        />
        {cartaoAberto && mapa && (
          <DetalheDoCartao
            codigo={cartaoAberto}
            mapa={mapa}
            indice={indice}
            repoPath={repoPath}
            atividades={atividades}
            ondas={ondas}
            onFechar={() => setCartaoAberto(null)}
            onSalvo={reler}
          />
        )}
        {criando && mapa && (
          <Janela titulo="Novo cartão" onFechar={() => setCriando(false)} largura="max-w-2xl">
            <EdicaoDoCartao
              mapa={mapa}
              repoPath={repoPath}
              atividades={atividades}
              ondas={ondas}
              onCancelar={() => setCriando(false)}
              onSalvo={(codigo) => {
                setCriando(false);
                setCartaoAberto(codigo);
                reler();
              }}
            />
          </Janela>
        )}
      </>
    );
  }
  return (
    <div className="flex-1 min-h-0 relative">
      <QuadroDeRequisitos frames={frames} foco={foco} indice={indice} />
    </div>
  );
}
