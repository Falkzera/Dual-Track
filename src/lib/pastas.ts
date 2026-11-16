// Qual pasta o painel lê. A escolha da pessoa fica guardada, mas uma pasta sem onda não
// prende o painel enquanto a onda anda noutra worktree do mesmo repositório: abrir o painel
// e não ver nada, com o workflow rodando na pasta ao lado, era o caso mais comum.

import type { WorktreeEntry } from "../services/tauriBridge";

/** Até quantos segundos depois da última gravação no diário a onda conta como andando. */
const ANDANDO_S = 15 * 60;

/** A pasta da primeira leitura: a guardada, se ainda existe e tem onda (ou se nenhuma tem). */
export function pastaInicial(lista: WorktreeEntry[], guardada: string | null): string | null {
  const salva = lista.find((w) => w.path === guardada);
  const sugerida = lista.find((w) => w.suggested);
  if (salva && (salva.wave_id || !sugerida?.wave_id)) return salva.path;
  return sugerida?.path ?? salva?.path ?? null;
}

/** A worktree do mesmo repositório cujo diário anda e é mais recente que o da pasta lida. */
export function ondaNoutraPasta(lista: WorktreeEntry[], atual: string | null): WorktreeEntry | null {
  const aqui = lista.find((w) => w.path === atual);
  const idadeAqui = aqui?.diary_updated_secs_ago ?? Infinity;
  const andando = lista.filter(
    (w) =>
      w.path !== atual &&
      w.wave_id &&
      (!aqui || w.repo_name === aqui.repo_name) &&
      w.diary_updated_secs_ago !== null &&
      w.diary_updated_secs_ago <= ANDANDO_S &&
      w.diary_updated_secs_ago < idadeAqui
  );
  andando.sort((a, b) => (a.diary_updated_secs_ago ?? 0) - (b.diary_updated_secs_ago ?? 0));
  return andando[0] ?? null;
}
