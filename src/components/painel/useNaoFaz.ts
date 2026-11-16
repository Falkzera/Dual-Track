// O "não faz" da onda, guardado no aparelho. Entra no contexto do agente e, com
// `[bloqueia: termos]`, barra comandos da leitura rápida.

import { useEffect, useState } from "react";
import { INITIAL_DOES_NOT_LIST } from "../../data/initialProject";

function lerLista(chave: string): string[] | null {
  try {
    const valor = JSON.parse(localStorage.getItem(chave) ?? "null");
    return Array.isArray(valor) ? valor.filter((v) => typeof v === "string") : null;
  } catch {
    return null;
  }
}

export function useNaoFaz() {
  const [doesNotList, setDoesNotList] = useState<string[]>(() => lerLista("dt-nao-faz") ?? INITIAL_DOES_NOT_LIST);
  useEffect(() => {
    try {
      localStorage.setItem("dt-nao-faz", JSON.stringify(doesNotList));
    } catch {
      // sem armazenamento no aparelho
    }
  }, [doesNotList]);
  return [doesNotList, setDoesNotList] as const;
}
