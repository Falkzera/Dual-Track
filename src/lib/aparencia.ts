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

/** As cores do terminal integrado (o `ITheme` do xterm.js). No claro, as do terminal do tema
 *  claro do VS Code, com o amarelo escurecido: o branco e o amarelo do ANSI somem no fundo claro. */
export function temaDoTerminal(tema: "claro" | "escuro"): Record<string, string> {
  if (tema === "escuro") {
    return { background: "#0b0d12", foreground: "#e4e4e7", cursor: "#a5b4fc", selectionBackground: "#312e81" };
  }
  return {
    background: "#f6f6f7",
    foreground: "#1f1f23",
    cursor: "#4f46e5",
    cursorAccent: "#f6f6f7",
    selectionBackground: "#c7d2fe",
    black: "#1f1f23",
    red: "#cd3131",
    green: "#107c10",
    yellow: "#795e26",
    blue: "#0451a5",
    magenta: "#bc05bc",
    cyan: "#0598bc",
    white: "#555555",
    brightBlack: "#666666",
    brightRed: "#cd3131",
    brightGreen: "#14ce14",
    brightYellow: "#946f00",
    brightBlue: "#0451a5",
    brightMagenta: "#bc05bc",
    brightCyan: "#0598bc",
    brightWhite: "#a5a5a5",
  };
}
