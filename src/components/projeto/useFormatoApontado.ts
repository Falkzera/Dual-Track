// O formato apontado na tela, no diagnóstico (UC28): o que está apontado, o quadro de construção
// que o painel lê com isso, e as ações de apontar e esquecer. Depois de cada uma, relê tudo com
// uma leitura nova do quadro, e a recusa (fora do projeto, sem a tabela) fica no item, com o motivo.
// Fora do Tauri não há o que apontar.

import { useCallback, useEffect, useState } from "react";
import { apontarFormato, esquecerFormato, lerFormatoApontado, type FormatoApontado, type QualFormato } from "../../services/formato";
import { lerQuadroDeConstrucao, type QuadroDeConstrucao } from "../../services/quadro";
import { isTauriEnvironment } from "../../services/tauriBridge";

export function useFormatoApontado(repoPath: string | null, onMudou: () => void) {
  const [apontado, setApontado] = useState<FormatoApontado | null>(null);
  // Ausente enquanto não foi lido; null sem quadro.
  const [quadro, setQuadro] = useState<QuadroDeConstrucao | null | undefined>(undefined);
  const [erro, setErro] = useState<{ qual: QualFormato; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [vez, setVez] = useState(0);

  // Noutra pasta, nada do que se leu ou se recusou na anterior fica na tela.
  useEffect(() => {
    setApontado(null);
    setQuadro(undefined);
    setErro(null);
  }, [repoPath]);

  useEffect(() => {
    let montado = true;
    void Promise.all([lerFormatoApontado(repoPath), lerQuadroDeConstrucao(repoPath, { nova: vez > 0 })]).then(([a, q]) => {
      if (!montado) return;
      setApontado(a);
      setQuadro(q);
    });
    return () => {
      montado = false;
    };
  }, [repoPath, vez]);

  const agir = useCallback(
    async (qual: QualFormato, acao: () => Promise<FormatoApontado | null>) => {
      if (ocupado) return;
      setOcupado(true);
      setErro(null);
      try {
        if ((await acao()) === null) return;
        setVez((v) => v + 1);
        onMudou();
      } catch (e) {
        setErro({ qual, texto: String(e) });
      } finally {
        setOcupado(false);
      }
    },
    [ocupado, onMudou]
  );

  return {
    pode: isTauriEnvironment(),
    apontado,
    quadro,
    erro,
    ocupado,
    apontar: (qual: QualFormato) => void agir(qual, () => apontarFormato(repoPath, qual)),
    esquecer: (qual: QualFormato) => void agir(qual, () => esquecerFormato(repoPath, qual)),
  };
}
