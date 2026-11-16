// As sessões do Claude abertas na máquina, lidas a cada 3 s. Uma leitura de cada vez: a
// primeira lê o fim de cada conversa e pode levar um segundo.

import { useEffect, useRef, useState } from "react";
import { listSessions, type SessaoAoVivo } from "../../services/tauriBridge";

export function useSessoes(intervaloMs = 3000) {
  const [sessoes, setSessoes] = useState<SessaoAoVivo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const lendo = useRef(false);

  useEffect(() => {
    let montado = true;
    async function ler() {
      if (lendo.current) return;
      lendo.current = true;
      try {
        const lista = await listSessions();
        if (montado) setSessoes(lista);
      } finally {
        lendo.current = false;
        if (montado) setCarregando(false);
      }
    }
    void ler();
    const id = window.setInterval(() => void ler(), intervaloMs);
    return () => {
      montado = false;
      window.clearInterval(id);
    };
  }, [intervaloMs]);

  return { sessoes, carregando };
}
