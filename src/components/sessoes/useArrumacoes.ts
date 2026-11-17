// O nome, a cor e o grupo que o dono deu às sessões, guardados no aparelho. Todos os lugares que
// mostram a sessão (os cartões, o detalhe, o sino) leem o mesmo guardado e mudam juntos.

import { useSyncExternalStore } from "react";
import { CHAVE_DAS_SESSOES, arrumacoesGuardadas, arrumar, type Arrumacao, type Arrumacoes } from "../../lib/sessoesArrumadas";

let atuais: Arrumacoes | null = null;
const ouvintes = new Set<() => void>();

function ler(): Arrumacoes {
  if (!atuais) {
    try {
      atuais = arrumacoesGuardadas(localStorage.getItem(CHAVE_DAS_SESSOES));
    } catch {
      atuais = {};
    }
  }
  return atuais;
}

function ouvir(avisar: () => void) {
  ouvintes.add(avisar);
  return () => {
    ouvintes.delete(avisar);
  };
}

export function useArrumacoes() {
  const arrumacoes = useSyncExternalStore(ouvir, ler);
  const mudar = (id: string, parte: Arrumacao) => {
    atuais = arrumar(ler(), id, parte);
    try {
      localStorage.setItem(CHAVE_DAS_SESSOES, JSON.stringify(atuais));
    } catch {
      // Sem guardar: vale até fechar o app.
    }
    ouvintes.forEach((avisar) => avisar());
  };
  return { arrumacoes, mudar };
}
