// O quadro de construção do projeto (UC26), relido a cada 5 s só enquanto o Kanban está aberto,
// uma leitura de cada vez. A hora da leitura vai junto, para as 3 h sem nota andarem com o relógio.

import { useEffect, useState } from "react";
import { lerQuadroDeConstrucao, type QuadroDeConstrucao } from "../../services/quadro";

export function useQuadroDeConstrucao(ativo: boolean, repoPath: string | null): { quadro: QuadroDeConstrucao | null; lidoEm: Date } {
  const [lido, setLido] = useState<{ quadro: QuadroDeConstrucao | null; lidoEm: Date }>({ quadro: null, lidoEm: new Date() });
  useEffect(() => {
    // O quadro de outra pasta não fica na tela enquanto o desta é lido.
    setLido({ quadro: null, lidoEm: new Date() });
    if (!ativo) return;
    let montado = true;
    let lendo = false;
    async function ler() {
      if (lendo) return;
      lendo = true;
      try {
        const quadro = await lerQuadroDeConstrucao(repoPath);
        if (montado) setLido({ quadro, lidoEm: new Date() });
      } finally {
        lendo = false;
      }
    }
    void ler();
    const id = window.setInterval(() => void ler(), 5000);
    return () => {
      montado = false;
      window.clearInterval(id);
    };
  }, [ativo, repoPath]);
  return lido;
}
