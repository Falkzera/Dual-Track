// Os ajustes da tela: lidos do aparelho, aplicados no <html> (o tema) e no Rust (os avisos), e
// guardados de novo a cada mudança. Com o tema do sistema, acompanha a troca do macOS.

import { useEffect, useState } from "react";
import { CHAVE_DOS_AJUSTES, ajustesGuardados, temaAplicado, type Ajustes } from "../../lib/aparencia";
import { setAvisos } from "../../services/tauriBridge";

function lerGuardado(): string | null {
  try {
    return localStorage.getItem(CHAVE_DOS_AJUSTES);
  } catch {
    return null;
  }
}

export function useAjustes() {
  const [ajustes, setAjustes] = useState<Ajustes>(() => ajustesGuardados(lerGuardado()));

  useEffect(() => {
    const escuro = window.matchMedia("(prefers-color-scheme: dark)");
    const aplicar = () => {
      document.documentElement.dataset.tema = temaAplicado(ajustes.tema, escuro.matches);
    };
    aplicar();
    try {
      localStorage.setItem(CHAVE_DOS_AJUSTES, JSON.stringify(ajustes));
    } catch {
      // Sem guardar: vale até fechar o app.
    }
    void setAvisos(ajustes.avisar, ajustes.som);
    if (ajustes.tema !== "sistema") return;
    escuro.addEventListener("change", aplicar);
    return () => escuro.removeEventListener("change", aplicar);
  }, [ajustes]);

  const mudar = (parte: Partial<Ajustes>) => setAjustes((antes) => ({ ...antes, ...parte }));
  return { ajustes, mudar, tema: temaAplicado(ajustes.tema, window.matchMedia("(prefers-color-scheme: dark)").matches) };
}

/** O tema que está na tela agora, para o que não se pinta pelo CSS (o React Flow). */
export function useTemaDaTela(): "claro" | "escuro" {
  const ler = (): "claro" | "escuro" => (document.documentElement.dataset.tema === "claro" ? "claro" : "escuro");
  const [tema, setTema] = useState(ler);
  useEffect(() => {
    const observador = new MutationObserver(() => setTema(ler()));
    observador.observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema"] });
    return () => observador.disconnect();
  }, []);
  return tema;
}
