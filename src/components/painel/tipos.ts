import { isTauriEnvironment } from "../../services/tauriBridge";

export type CenterStageMode = "kanban" | "sessoes" | "testes" | "codigo" | "voz" | "escopo";
export type RightPaneMode = "historia" | "codigo_split";

/** Fora do Tauri (o painel aberto no navegador) não há backend: os dados são de demonstração. */
export const MODO_DEMONSTRACAO = !isTauriEnvironment();
