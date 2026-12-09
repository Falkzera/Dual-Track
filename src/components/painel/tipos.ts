import { isTauriEnvironment } from "../../services/tauriBridge";

export type CenterStageMode = "diamante" | "quadro" | "storymap" | "uml" | "voz" | "kanban" | "testes" | "codigo";
export type RightPaneMode = "historia" | "codigo_split" | "sessao";
export type Visao = "requisitos" | "desenvolvimento";

const DE_REQUISITOS: CenterStageMode[] = ["diamante", "quadro", "storymap", "uml", "voz"];

/** A visão a que cada aba do palco pertence. */
export function visaoDoModo(modo: CenterStageMode): Visao {
  return DE_REQUISITOS.includes(modo) ? "requisitos" : "desenvolvimento";
}

/** As abas da visão de Desenvolvimento, na ordem do topo. As sessões ficam no Kanban (H18.1). */
export const ABAS_DE_DESENVOLVIMENTO: { id: CenterStageMode; rotulo: string }[] = [
  { id: "kanban", rotulo: "Kanban" },
  { id: "testes", rotulo: "Testes" },
  { id: "codigo", rotulo: "Código" },
];

/**
 * O que o painel da direita mostra. Com o Código no palco, a história, para não abrir dois
 * editores. O detalhe da sessão, só no Kanban e só enquanto ela está aberta; fechada, volta a
 * história. Fora disso, o último que a pessoa pediu: o cartão, o arquivo do ⌘K ou a sessão.
 */
export function oQueFicaAoLado(centro: CenterStageMode, pedido: RightPaneMode, sessaoAberta: boolean): RightPaneMode {
  if (centro === "codigo") return "historia";
  if (pedido === "sessao" && !(centro === "kanban" && sessaoAberta)) return "historia";
  return pedido;
}

/** Fora do Tauri (o painel aberto no navegador) não há backend: os dados são de demonstração. */
export const MODO_DEMONSTRACAO = !isTauriEnvironment();
