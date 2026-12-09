// A fonte de cada estado no Kanban do projeto (RN-17, história H15.2 do mapa): quando o diário
// de uma worktree e o git dela discordam, o cartão do diário fica onde o diário diz e mostra o
// que o git diz. O trabalho depois de uma onda fechada aparece pelo git (`andamentoDoGit.ts`).

import type { AndamentoDoGit } from "../services/andamento";
import type { LiveWorktreeSnapshot } from "../services/tauriBridge";
import type { UserStoryCard } from "../types";

/** As worktrees cuja onda fechou, com o número dela: o PR do fechamento já entrou na base. Um
 *  cartão do backlog que sobrou no mapa não deixa a onda aberta. */
export function diariosFechados(fotos: LiveWorktreeSnapshot[]): Map<string, string> {
  return new Map(fotos.filter((f) => f.wave_id && f.pr_merged).map((f) => [f.worktree_path, f.wave_id]));
}

/** A história do diário que ainda não está feita, numa worktree cujo trabalho o git já vê na
 *  base sem PR registrado no diário, ganha o aviso. A coluna continua a que o diário diz. */
export function avisarDiscordancia(
  historias: UserStoryCard[],
  fotos: LiveWorktreeSnapshot[],
  andamento: AndamentoDoGit | null,
): UserStoryCard[] {
  if (!andamento) return historias;
  const base = andamento.base.replace(/^origin\//, "");
  const semPr = new Set(fotos.filter((f) => f.wave_id && !f.pr_url).map((f) => f.worktree_path));
  const naBase = new Set(
    andamento.branches.filter((b) => b.na_base && b.arquivos_sem_commit === 0).map((b) => b.worktree_path),
  );
  return historias.map((h) =>
    h.column !== "DONE" && semPr.has(h.worktreePath) && naBase.has(h.worktreePath)
      ? { ...h, avisoDaFonte: `o git diz que o trabalho desta worktree já está na ${base}` }
      : h,
  );
}
