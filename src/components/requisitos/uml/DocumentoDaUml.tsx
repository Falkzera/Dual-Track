// Um documento da UML aberto (UC25, passo 6): o título, o estado e a versão, as imagens que o
// projeto gerou, na ordem, e o documento legível embaixo. O diagrama sem imagem mostra o Mermaid
// com o aviso de que o painel ainda não o desenha (C55).

import { useContext } from "react";
import { FileText } from "lucide-react";
import type { DocumentoNaTela, EstadoDaUml } from "../../../lib/uml/documentos";
import { AbrirNoDocumento } from "../Referencias";
import { ImagemDaUml } from "./ImagemDaUml";
import { MarkdownNaTela } from "./MarkdownNaTela";

export const COR_DO_ESTADO: Record<EstadoDaUml, string> = {
  validado: "text-emerald-400",
  "em validação": "text-amber-400",
  rascunho: "text-zinc-400",
  outro: "text-indigo-300",
  "sem estado": "text-zinc-500",
};

interface Props {
  documento: DocumentoNaTela;
  repoPath: string | null;
  onAmpliar: (endereco: string, caminho: string) => void;
}

export function DocumentoDaUml({ documento: d, repoPath, onAmpliar }: Props) {
  const abrir = useContext(AbrirNoDocumento);
  const semImagem = d.mermaid.length > 0 && d.imagens.length === 0;
  return (
    <article className="max-w-5xl mx-auto px-6 py-5 space-y-4">
      <header className="space-y-1">
        <h2 className="text-sm font-semibold text-zinc-100">{d.titulo}</h2>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-500">
          <span className={COR_DO_ESTADO[d.estado]} title={d.estadoTexto || "O documento não tem a linha de estado"}>
            {d.estado}
            {d.versao && <span className="text-zinc-500"> · versão {d.versao}</span>}
          </span>
          <span className="font-mono">{d.caminho}</span>
          {abrir && (
            <button type="button" onClick={() => abrir(d.caminho, 1)} className="flex items-center gap-1 text-indigo-300 hover:underline cursor-pointer">
              <FileText className="w-3 h-3" />
              Abrir o .md
            </button>
          )}
        </div>
      </header>

      {d.imagens.map((imagem) => (
        <ImagemDaUml key={imagem} repoPath={repoPath} caminho={imagem} onAmpliar={onAmpliar} />
      ))}
      {semImagem && (
        <p className="rounded-md border border-borda px-3 py-2 text-[11px] text-amber-400">
          O projeto não gerou a imagem {d.mermaid.length === 1 ? "deste diagrama" : "destes diagramas"}, e o painel ainda não desenha o Mermaid. O texto
          do diagrama está abaixo.
        </p>
      )}

      <MarkdownNaTela texto={d.texto} documento={d.caminho} mermaidRecolhido={!semImagem} />
    </article>
  );
}
