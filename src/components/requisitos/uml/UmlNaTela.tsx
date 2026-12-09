// A aba UML da visão de Requisitos (UC25, história H17.1 do mapa): à esquerda, os documentos da
// UML do projeto por tipo, com o estado e a versão, e no topo a conta do quadro de validação; à
// direita, o documento escolhido, com as imagens que o projeto gerou e o texto legível.

import { useMemo, useState } from "react";
import { gruposDaUml, quadroDeValidacao } from "../../../lib/uml/documentos";
import { Janela } from "../../projeto/Janela";
import { COR_DO_ESTADO, DocumentoDaUml } from "./DocumentoDaUml";
import { useUmlDoProjeto } from "./useUmlDoProjeto";

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function Aviso({ texto }: { texto: string }) {
  return <div className="flex-1 p-6 text-xs text-zinc-400">{texto}</div>;
}

export function UmlNaTela({ repoPath }: { repoPath: string | null }) {
  const { documentos, cortada, situacao } = useUmlDoProjeto(repoPath);
  const grupos = useMemo(() => gruposDaUml(documentos), [documentos]);
  const conta = useMemo(() => quadroDeValidacao(documentos), [documentos]);
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [ampliada, setAmpliada] = useState<{ endereco: string; caminho: string } | null>(null);

  if (situacao === "lendo") return <Aviso texto="Lendo a UML do projeto..." />;
  if (situacao === "falhou") return <Aviso texto="Não deu para ler a UML desta pasta." />;
  if (!documentos.length) {
    return <Aviso texto="Nenhum documento de UML em docs/ desta pasta: nenhum Markdown com um diagrama Mermaid ou a ficha de um caso de uso. O diagnóstico, no menu do projeto, diz o que falta." />;
  }

  const aberto = documentos.find((d) => d.caminho === escolhido) ?? grupos[0].documentos[0];
  const resumo = [
    `${cortada ? "pelo menos " : ""}${plural(documentos.length, "documento", "documentos")}`,
    conta.validado ? plural(conta.validado, "validado", "validados") : "",
    conta["em validação"] ? `${conta["em validação"]} em validação` : "",
    conta.rascunho ? `${conta.rascunho} em rascunho` : "",
    conta.outro ? plural(conta.outro, "com outro estado", "com outro estado") : "",
    conta["sem estado"] ? `${conta["sem estado"]} sem estado` : "",
  ].filter(Boolean);

  return (
    <div className="flex-1 min-h-0 flex">
      <aside className="w-72 shrink-0 border-r border-borda overflow-y-auto py-3">
        <p className="px-4 pb-2 text-[11px] text-zinc-500 leading-snug">{resumo.join(" · ")}</p>
        {grupos.map((g) => (
          <section key={g.rotulo} className="pb-2">
            <h3 className="px-4 py-1 text-[10px] uppercase tracking-wide text-zinc-500">{g.rotulo}</h3>
            <ul>
              {g.documentos.map((d) => (
                <li key={d.caminho}>
                  <button
                    type="button"
                    onClick={() => setEscolhido(d.caminho)}
                    title={d.caminho}
                    className={`w-full text-left px-4 py-1.5 cursor-pointer hover:bg-elevado ${d.caminho === aberto.caminho ? "bg-elevado" : ""}`}
                  >
                    <span className="block text-xs text-zinc-200 truncate">{d.titulo}</span>
                    <span className={`block text-[10px] ${COR_DO_ESTADO[d.estado]}`}>
                      {d.estado}
                      {d.versao && <span className="text-zinc-500"> · {d.versao}</span>}
                      {d.mermaid.length > 0 && d.imagens.length === 0 && <span className="text-zinc-500"> · sem imagem</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </aside>
      <div className="flex-1 min-w-0 overflow-y-auto">
        <DocumentoDaUml key={aberto.caminho} documento={aberto} repoPath={repoPath} onAmpliar={(endereco, caminho) => setAmpliada({ endereco, caminho })} />
      </div>
      {ampliada && (
        <Janela titulo={ampliada.caminho} onFechar={() => setAmpliada(null)} largura="max-w-[95vw]">
          <img src={ampliada.endereco} alt={ampliada.caminho} className="max-w-none bg-white" />
        </Janela>
      )}
    </div>
  );
}
