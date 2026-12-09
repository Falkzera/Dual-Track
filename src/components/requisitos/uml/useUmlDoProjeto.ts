// A UML da pasta lida para a aba UML (UC25), relida a cada 10 s enquanto a aba está aberta. Uma
// leitura de cada vez, e o estado só muda quando um texto ou uma imagem muda.

import { useEffect, useState } from "react";
import { listarUml } from "../../../services/uml";
import { documentoNaTela, type DocumentoNaTela } from "../../../lib/uml/documentos";

export interface UmlNaTela {
  documentos: DocumentoNaTela[];
  cortada: boolean;
  /** "lendo" antes da primeira resposta; "falhou" quando o Rust não respondeu. */
  situacao: "lendo" | "lida" | "falhou";
}


export function useUmlDoProjeto(repoPath: string | null, intervaloMs = 10000): UmlNaTela {
  const [uml, setUml] = useState<UmlNaTela & { chave: string }>({ documentos: [], cortada: false, situacao: "lendo", chave: "" });

  useEffect(() => {
    setUml({ documentos: [], cortada: false, situacao: "lendo", chave: "" });
    let montado = true;
    let lendo = false;
    async function ler() {
      if (lendo) return;
      lendo = true;
      try {
        const lista = await listarUml(repoPath);
        if (!montado) return;
        if (!lista) {
          setUml((antes) => (antes.situacao === "lida" ? antes : { ...antes, situacao: "falhou" }));
          return;
        }
        // A marca de cada imagem entra na chave: a imagem gerada de novo é lida de novo.
        const chave = JSON.stringify(lista);
        setUml((antes) =>
          antes.situacao === "lida" && antes.chave === chave
            ? antes
            : { documentos: lista.documentos.map(documentoNaTela), cortada: lista.cortada, situacao: "lida", chave },
        );
      } finally {
        lendo = false;
      }
    }
    void ler();
    const id = window.setInterval(() => void ler(), intervaloMs);
    return () => {
      montado = false;
      window.clearInterval(id);
    };
  }, [repoPath, intervaloMs]);

  return uml;
}
