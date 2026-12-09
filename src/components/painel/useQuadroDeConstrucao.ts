// O quadro de construção do projeto (UC26), relido a cada 5 s enquanto o Kanban está aberto e a
// cada 10 s pelo sino (UC27), uma leitura de cada vez. A hora da leitura vai junto, para as 3 h
// sem nota andarem com o relógio; a tela só muda quando o quadro muda ou o minuto vira.

import { useEffect, useRef, useState } from "react";
import { lerQuadroDeConstrucao, type QuadroDeConstrucao } from "../../services/quadro";

export function useQuadroDeConstrucao(ativo: boolean, repoPath: string | null, intervalo = 5000): { quadro: QuadroDeConstrucao | null; lidoEm: Date } {
  const [lido, setLido] = useState<{ quadro: QuadroDeConstrucao | null; lidoEm: Date }>({ quadro: null, lidoEm: new Date() });
  const visto = useRef("");
  useEffect(() => {
    // O quadro de outra pasta não fica na tela enquanto o desta é lido.
    setLido({ quadro: null, lidoEm: new Date() });
    visto.current = "";
    if (!ativo) return;
    let montado = true;
    let lendo = false;
    async function ler() {
      if (lendo) return;
      lendo = true;
      try {
        const quadro = await lerQuadroDeConstrucao(repoPath);
        const agora = new Date();
        const chave = `${Math.floor(agora.getTime() / 60_000)}|${JSON.stringify(quadro)}`;
        if (montado && chave !== visto.current) {
          visto.current = chave;
          setLido({ quadro, lidoEm: agora });
        }
      } finally {
        lendo = false;
      }
    }
    void ler();
    const id = window.setInterval(() => void ler(), intervalo);
    return () => {
      montado = false;
      window.clearInterval(id);
    };
  }, [ativo, repoPath, intervalo]);
  return lido;
}
