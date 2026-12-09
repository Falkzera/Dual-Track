// O andamento do projeto lido do git (UC24): os branches em trabalho de cada worktree e os
// PRs que entraram na base. Fica fora do tauriBridge.ts, que já passou de 400 linhas.

import { invoke } from "@tauri-apps/api/core";
import { isTauriEnvironment } from "./tauriBridge";

export interface BranchEmTrabalho {
  worktree_path: string;
  branch: string;
  codigo: string;
  titulo: string;
  commits_fora_da_base: number;
  arquivos_sem_commit: number;
  enviado: boolean;
  na_base: boolean;
  /** Os commits depois do fechamento que o diário da worktree registrou; null sem diário fechado. */
  commits_depois_da_onda?: number | null;
}

export interface PrNaBase {
  /** O commit da base, que identifica o cartão: o mesmo número pode aparecer duas vezes. */
  commit: string;
  numero: number;
  codigo: string;
  titulo: string;
  segundos_atras: number;
}

export interface AndamentoDoGit {
  base: string;
  branches: BranchEmTrabalho[];
  prs: PrNaBase[];
}

/** Fora do Tauri, ou se a leitura falhar, nada: o Kanban fica só com o diário e o mapa. */
export async function lerAndamentoDoGit(repoPath: string | null): Promise<AndamentoDoGit | null> {
  if (!isTauriEnvironment()) return null;
  try {
    return await invoke<AndamentoDoGit>("read_git_progress_command", { repoPath });
  } catch {
    return null;
  }
}
