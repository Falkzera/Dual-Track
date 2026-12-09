// O formato apontado na tela (UC28): o mapa e o quadro de construção que o dono aponta no
// diagnóstico, guardados no app e nunca no projeto (RN-21).

import { invoke } from "@tauri-apps/api/core";
import { isTauriEnvironment } from "./tauriBridge";

export interface FormatoApontado {
  /** O caminho do mapa apontado, relativo à pasta do projeto; vazio quando nada foi apontado. */
  mapa: string;
  quadro: string;
  /** O apontado existe na pasta lida (o quadro, também na principal). */
  mapa_aqui: boolean;
  quadro_aqui: boolean;
}

export type QualFormato = "mapa" | "quadro";

/** Fora do Tauri, ou se a leitura falhar, nada apontado. */
export async function lerFormatoApontado(repoPath: string | null): Promise<FormatoApontado | null> {
  if (!isTauriEnvironment()) return null;
  try {
    return await invoke<FormatoApontado>("read_pointed_format_command", { repoPath });
  } catch {
    return null;
  }
}

/** Abre a janela do macOS para escolher o arquivo. Null quando a pessoa fecha sem escolher; a
 *  recusa (fora do projeto, sem a tabela) volta como erro, com o motivo. */
export async function apontarFormato(repoPath: string | null, qual: QualFormato): Promise<FormatoApontado | null> {
  return invoke<FormatoApontado | null>("point_format_command", { repoPath, qual });
}

export async function esquecerFormato(repoPath: string | null, qual: QualFormato): Promise<FormatoApontado> {
  return invoke<FormatoApontado>("forget_format_command", { repoPath, qual });
}
