// Onda 15 do mapa de histórias do Dual-Track: os cenários da H15.2, a fonte de cada estado.

import { describe, expect, it } from "vitest";
import { cartoesDoProjeto, type OndaDaFila } from "./kanbanDoProjeto";
import type { AndamentoDoGit, BranchEmTrabalho } from "../services/andamento";
import type { LiveWorktreeSnapshot } from "../services/tauriBridge";
import type { KanbanColumnId } from "../types";

const ONDA_31 = "/p/projeto-wt/onda-31";

function foto(historias: [string, KanbanColumnId][], pr_url = "", pr_merged = false, pasta = ONDA_31): LiveWorktreeSnapshot {
  return {
    wave_id: "31",
    worktree_path: pasta,
    branch: "feature/onda-31",
    pr_url,
    pr_merged,
    stories_telemetry: historias.map(([story_id, kanban_column]) => ({
      story_id,
      card_code: "",
      title: `História ${story_id}`,
      kanban_column,
      active_agent_label: "",
      scenarios: [],
      tasks: [],
    })),
  } as unknown as LiveWorktreeSnapshot;
}

function branch(parcial: Partial<BranchEmTrabalho>): BranchEmTrabalho {
  return {
    worktree_path: ONDA_31,
    branch: "feature/onda-31",
    codigo: "onda-31",
    titulo: "onda 31",
    commits_fora_da_base: 2,
    arquivos_sem_commit: 0,
    enviado: false,
    na_base: false,
    commits_depois_da_onda: null,
    ...parcial,
  };
}

const andamento = (branches: BranchEmTrabalho[]): AndamentoDoGit => ({ base: "origin/main", branches, prs: [] });

describe("H15.2 · a fonte de cada estado", () => {
  it("cada cartão diz a fonte", () => {
    const fila: OndaDaFila[] = [{ numero: 40, titulo: "Voltar todo dia", quando: "em seguida", cartoes: [{ codigo: "C21", titulo: "Revisar o que errei" }] }];
    const git = branch({ worktree_path: "/p/projeto-wt/E6.1", branch: "feature/e6-1-cadastro-de-clientes", codigo: "E6.1", titulo: "cadastro de clientes" });
    const cartoes = cartoesDoProjeto([foto([["31.1", "CODING_GREEN"]])], fila, andamento([git]));
    expect(cartoes.map((c) => [c.code, c.fonte, c.activeAgent])).toEqual([
      ["31.1", "diário", ""],
      ["E6.1", "git", "2 commits"],
      ["C21", "mapa", "em seguida"],
    ]);
  });

  it("o diário e o git discordam e o cartão mostra os dois", () => {
    const cartoes = cartoesDoProjeto([foto([["31.2", "HUMAN_APPROVAL"]])], [], andamento([branch({ na_base: true })]));
    expect(cartoes.map((c) => [c.code, c.column, c.avisoDaFonte])).toEqual([
      ["31.2", "HUMAN_APPROVAL", "o git diz que o trabalho desta worktree já está na main"],
    ]);
  });

  it("as fontes que concordam não avisam nada", () => {
    const cartoes = cartoesDoProjeto([foto([["31.1", "CODING_GREEN"]])], [], andamento([branch({})]));
    expect(cartoes.map((c) => [c.code, c.avisoDaFonte ?? ""])).toEqual([["31.1", ""]]);
  });

  const PR_12 = "https://exemplo.com/projeto/pull/12";
  const fechada = () => foto([["31.1", "DONE"], ["31.2", "DONE"]], PR_12, true);

  it("o trabalho depois da onda fechada aparece pelo git, contado desde o fechamento", () => {
    // Os 12 commits da onda continuam fora da main depois do squash; só os 2 de depois contam.
    const git = branch({ codigo: "C46", commits_fora_da_base: 14, commits_depois_da_onda: 2 });
    const prs = [{ commit: "aaa", numero: 12, codigo: "C46", titulo: "a onda 31", segundos_atras: 60 }];
    const cartoes = cartoesDoProjeto([fechada()], [], { base: "origin/main", branches: [git], prs }, [ONDA_31]);
    expect(cartoes.map((c) => [c.code, c.fonte, c.column, c.activeAgent])).toEqual([
      ["31.1", "diário", "DONE", ""],
      ["31.2", "diário", "DONE", ""],
      ["C46", "git", "CODING_GREEN", "trabalho depois da onda 31 · 2 commits"],
    ]);
  });

  it("a onda fechada sem trabalho depois não ganha cartão do git", () => {
    const git = branch({ commits_fora_da_base: 12, commits_depois_da_onda: 0 });
    const cartoes = cartoesDoProjeto([fechada()], [], andamento([git]), [ONDA_31]);
    expect(cartoes.map((c) => c.fonte)).toEqual(["diário", "diário"]);
  });

  it("a onda com o PR registrado que ainda não entrou não está fechada", () => {
    const aberta = foto([["31.1", "HUMAN_APPROVAL"]], PR_12, false);
    const cartoes = cartoesDoProjeto([aberta], [], andamento([branch({ commits_depois_da_onda: 2 })]), [ONDA_31]);
    expect(cartoes.map((c) => [c.code, c.avisoDaFonte ?? ""])).toEqual([["31.1", ""]]);
  });

  it("o PR que entrou por merge commit também mostra a discordância", () => {
    const cartoes = cartoesDoProjeto([foto([["31.2", "HUMAN_APPROVAL"]])], [], andamento([branch({ commits_fora_da_base: 0, na_base: true })]));
    expect(cartoes[0].avisoDaFonte).toBe("o git diz que o trabalho desta worktree já está na main");
  });

  it("com arquivos sem commit, o trabalho ainda não está todo na main, e não há aviso", () => {
    const cartoes = cartoesDoProjeto([foto([["31.2", "HUMAN_APPROVAL"]])], [], andamento([branch({ na_base: true, arquivos_sem_commit: 1 })]));
    expect(cartoes.find((c) => c.code === "31.2")?.avisoDaFonte).toBeUndefined();
  });

  it("o aviso vale só para a worktree cujo trabalho está na main", () => {
    const outra = "/p/projeto-wt/onda-32";
    const fotos = [foto([["31.2", "HUMAN_APPROVAL"]]), { ...foto([["32.1", "QA_REVIEW"]], "", false, outra), wave_id: "32" } as LiveWorktreeSnapshot];
    const cartoes = cartoesDoProjeto(fotos, [], andamento([branch({ na_base: true }), branch({ worktree_path: outra })]));
    expect(cartoes.map((c) => [c.code, c.avisoDaFonte ?? ""])).toEqual([
      ["31.2", "o git diz que o trabalho desta worktree já está na main"],
      ["32.1", ""],
    ]);
  });

  it("a história que já está feita não avisa, mesmo com o trabalho na main", () => {
    const cartoes = cartoesDoProjeto([foto([["31.1", "DONE"], ["31.2", "QA_REVIEW"]])], [], andamento([branch({ na_base: true })]));
    expect(cartoes.map((c) => [c.code, c.avisoDaFonte ?? ""])).toEqual([
      ["31.1", ""],
      ["31.2", "o git diz que o trabalho desta worktree já está na main"],
    ]);
  });
});
