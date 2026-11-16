// Os documentos de requisitos da pasta lida, relidos a cada 5 s enquanto a tela que os usa
// (a visão de requisitos, o Kanban) está aberta. Uma leitura de cada vez, e o estado só muda quando o texto muda.

import { useEffect, useState } from "react";
import { lerDocumentosDoProjeto } from "../../services/documentos";
import type { Doc } from "../../lib/requisitos/quadro";

interface Documentos {
  produto: Doc | null;
  mapa: Doc | null;
  lido: boolean;
}

const igual = (a: Doc | null, b: Doc | null) => a?.arquivo === b?.arquivo && a?.texto === b?.texto;

export function useDocumentosDoProjeto(repoPath: string | null, intervaloMs = 5000, ativo = true): Documentos {
  const [docs, setDocs] = useState<Documentos>({ produto: null, mapa: null, lido: false });
  useEffect(() => {
    if (!ativo) return;
    let montado = true;
    let lendo = false;
    setDocs({ produto: null, mapa: null, lido: false });
    async function ler() {
      if (lendo) return;
      lendo = true;
      try {
        const novos = await lerDocumentosDoProjeto(repoPath);
        if (!montado) return;
        setDocs((antes) =>
          antes.lido && igual(antes.produto, novos.produto) && igual(antes.mapa, novos.mapa) ? antes : { ...novos, lido: true }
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
  }, [repoPath, intervaloMs, ativo]);

  return docs;
}
