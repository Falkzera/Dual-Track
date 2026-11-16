// Os arquivos que mais de uma worktree do repositório da pasta lida está mudando, lidos a
// cada 30 s, uma leitura por vez. A resposta de uma pasta que já não é a lida é descartada.

import { useEffect, useRef, useState } from "react";
import { listConflicts, type ArquivoEmComum } from "../../services/tauriBridge";

export function useConflitos(repoPath: string | null, intervaloMs = 30000) {
  const [conflitos, setConflitos] = useState<ArquivoEmComum[]>([]);
  const lendo = useRef(false);

  useEffect(() => {
    let vale = true;
    setConflitos([]);
    async function ler() {
      if (lendo.current) return;
      lendo.current = true;
      try {
        const lista = await listConflicts(repoPath);
        if (vale) setConflitos(lista);
      } finally {
        lendo.current = false;
      }
    }
    void ler();
    const id = window.setInterval(() => void ler(), intervaloMs);
    return () => {
      vale = false;
      window.clearInterval(id);
    };
  }, [repoPath, intervaloMs]);

  return conflitos;
}
