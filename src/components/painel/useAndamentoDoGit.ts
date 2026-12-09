// O andamento do projeto lido do git (UC24), relido a cada 5 s só enquanto o Kanban ou o
// diagnóstico está aberto, uma leitura de cada vez (o Rust guarda a resposta por 15 s).

import { useEffect, useState } from "react";
import { lerAndamentoDoGit, type AndamentoDoGit } from "../../services/andamento";

export function useAndamentoDoGit(ativo: boolean, repoPath: string | null): AndamentoDoGit | null {
  const [andamento, setAndamento] = useState<AndamentoDoGit | null>(null);
  useEffect(() => {
    // O andamento de outra pasta não fica na tela enquanto a desta é lida.
    setAndamento(null);
    if (!ativo) return;
    let montado = true;
    let lendo = false;
    async function ler() {
      if (lendo) return;
      lendo = true;
      try {
        const lido = await lerAndamentoDoGit(repoPath);
        if (montado) setAndamento(lido);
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
  return andamento;
}
