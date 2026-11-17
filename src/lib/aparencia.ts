// Os ajustes da tela, guardados no aparelho: o tema e os avisos. O tema "sistema" segue o macOS.

export type Tema = "claro" | "escuro" | "sistema";

export interface Ajustes {
  tema: Tema;
  /** A notificação do sistema quando uma sessão passa a esperar você ou termina. */
  avisar: boolean;
  som: boolean;
}

export const AJUSTES_PADRAO: Ajustes = { tema: "escuro", avisar: true, som: true };

/** A chave no localStorage. O script do <head> do index.html a repete. */
export const CHAVE_DOS_AJUSTES = "dt-ajustes";

/** O que veio guardado, com o padrão no que faltar ou não valer. */
export function ajustesGuardados(texto: string | null): Ajustes {
  let lido: Partial<Ajustes> = {};
  try {
    lido = JSON.parse(texto ?? "{}") ?? {};
  } catch {
    // Guardado quebrado: vale o padrão.
  }
  return {
    tema: ["claro", "escuro", "sistema"].includes(lido.tema as string) ? (lido.tema as Tema) : AJUSTES_PADRAO.tema,
    avisar: typeof lido.avisar === "boolean" ? lido.avisar : AJUSTES_PADRAO.avisar,
    som: typeof lido.som === "boolean" ? lido.som : AJUSTES_PADRAO.som,
  };
}

export function temaAplicado(tema: Tema, sistemaEscuro: boolean): "claro" | "escuro" {
  if (tema === "sistema") return sistemaEscuro ? "escuro" : "claro";
  return tema;
}
