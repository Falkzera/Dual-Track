// O menu que abre por cima da tela fecha com um clique fora dele ou com Escape.

import { useEffect, useRef } from "react";

export function useFechaAoClicarFora<T extends HTMLElement>(aberto: boolean, fechar: () => void) {
  const caixa = useRef<T>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (!caixa.current?.contains(e.target as Node)) fechar();
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("mousedown", fora);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("mousedown", fora);
      window.removeEventListener("keydown", esc);
    };
  }, [aberto, fechar]);
  return caixa;
}
