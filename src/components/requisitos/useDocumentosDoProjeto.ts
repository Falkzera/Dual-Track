// Os documentos de requisitos da pasta lida (o produto, o discovery, o mapa e os ADRs),
// relidos a cada 5 s enquanto a tela que os usa (a visão de requisitos, o Kanban) está
// aberta. Uma leitura de cada vez, e o estado só muda quando o texto muda. `reler` lê na
// hora, depois de uma gravação.

import { useCallback, useEffect, useState } from "react";
import { lerDocumentosDoProjeto } from "../../services/documentos";
import type { Doc } from "../../lib/requisitos/quadro";

interface Documentos {
  produto: Doc | null;
  mapa: Doc | null;
  discovery: Doc | null;
  adrs: Doc[];
  lido: boolean;
}

const igual = (a: Doc | null, b: Doc | null) => a?.arquivo === b?.arquivo && a?.texto === b?.texto;
const iguais = (a: Doc[], b: Doc[]) => a.length === b.length && a.every((d, i) => igual(d, b[i]));

export function useDocumentosDoProjeto(repoPath: string | null, intervaloMs = 5000, ativo = true): Documentos & { reler: () => void } {
  const [docs, setDocs] = useState<Documentos>({ produto: null, mapa: null, discovery: null, adrs: [], lido: false });
  const [vez, setVez] = useState(0);
  const reler = useCallback(() => setVez((v) => v + 1), []);

  useEffect(() => {
    setDocs({ produto: null, mapa: null, discovery: null, adrs: [], lido: false });
  }, [repoPath]);

  useEffect(() => {
    if (!ativo) return;
    let montado = true;
    let lendo = false;
    async function ler() {
      if (lendo) return;
      lendo = true;
      try {
        const novos = await lerDocumentosDoProjeto(repoPath);
        if (!montado) return;
        setDocs((antes) =>
          antes.lido && igual(antes.produto, novos.produto) && igual(antes.mapa, novos.mapa) && igual(antes.discovery, novos.discovery) && iguais(antes.adrs, novos.adrs)
            ? antes
            : { ...novos, lido: true }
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
  }, [repoPath, intervaloMs, ativo, vez]);

  return { ...docs, reler };
}
