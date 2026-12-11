import { isTauriEnvironment } from "../../services/tauriBridge";

export type CenterStageMode = "diamante" | "quadro" | "storymap" | "uml" | "voz" | "kanban" | "sessoes" | "testes" | "codigo";
export type RightPaneMode = "historia" | "codigo_split";
export type Visao = "requisitos" | "desenvolvimento";

const DE_REQUISITOS: CenterStageMode[] = ["diamante", "quadro", "storymap", "uml", "voz"];

/** A visão a que cada aba do palco pertence. */
export function visaoDoModo(modo: CenterStageMode): Visao {
  return DE_REQUISITOS.includes(modo) ? "requisitos" : "desenvolvimento";
}

/** As abas da visão de Desenvolvimento, na ordem do topo. As sessões voltaram à aba delas (H18.3). */
export const ABAS_DE_DESENVOLVIMENTO: { id: CenterStageMode; rotulo: string }[] = [
  { id: "kanban", rotulo: "Kanban" },
  { id: "sessoes", rotulo: "Sessões" },
  { id: "testes", rotulo: "Testes" },
  { id: "codigo", rotulo: "Código" },
];

/** O painel da direita (a história e o arquivo ao lado) só existe com o Kanban ou os Testes no
 *  centro. Fora deles, o arquivo escolhido abre no Código, para não sumir. */
export function temOPainelDaDireita(centro: CenterStageMode): boolean {
  return centro === "kanban" || centro === "testes";
}

/** Fora do Tauri (o painel aberto no navegador) não há backend: os dados são de demonstração. */
export const MODO_DEMONSTRACAO = !isTauriEnvironment();
