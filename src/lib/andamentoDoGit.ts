// Os cartões do Kanban que saem do andamento lido do git (UC24, história H15.1 do mapa): o
// branch em trabalho de cada worktree sem diário e os PRs que entraram na base. É o que vale
// para o projeto que não tem o diário da onda e trabalha com uma worktree por história.

import type { AndamentoDoGit, BranchEmTrabalho, PrNaBase } from "../services/andamento";
import type { KanbanColumnId, UserStoryCard } from "../types";

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function cartao(id: string, code: string, title: string, column: KanbanColumnId, activeAgent: string, pasta = "", branch = ""): UserStoryCard {
  return {
    id,
    code,
    cardCode: /^C\d+$/.test(code) ? code : "",
    title,
    waveNumber: 0,
    epicTitle: "",
    storyPoints: 0,
    column,
    activeAgent,
    fonte: "git",
    worktreePath: pasta,
    branchName: branch,
    asA: "",
    iWant: "",
    soThat: "",
    originEvidence: "",
    opportunityTitle: "",
    gherkinScenarios: [],
    tasks: [],
    files: [],
    schemaImpact: [],
    screens: [],
    comments: [],
  };
}

/** O branch vira cartão quando tem trabalho fora da base; o que já entrou aparece pelo PR.
 *  Quando o git não confirma que entrou, mas a base tem um PR com o mesmo código, o cartão
 *  pede para conferir na mão: o painel não decide sozinho. Na worktree de uma onda fechada, o
 *  trabalho conta desde o fechamento, e não desde a base (H15.2). */
function cartaoDoBranch(b: BranchEmTrabalho, prs: PrNaBase[], base: string, ondaFechada?: string): UserStoryCard | null {
  const semCommit = b.arquivos_sem_commit > 0 ? plural(b.arquivos_sem_commit, "arquivo sem commit", "arquivos sem commit") : "";
  const commits = ondaFechada ? (b.commits_depois_da_onda ?? 0) : b.na_base ? 0 : b.commits_fora_da_base;
  if (!semCommit && commits === 0) return null;
  const mesmoCodigo = commits > 0 && !ondaFechada ? prs.find((pr) => pr.codigo && pr.codigo === b.codigo) : undefined;
  const partes = [
    ondaFechada ? `trabalho depois da onda ${ondaFechada}` : "",
    b.enviado ? "enviado ao remoto" : commits > 0 ? plural(commits, "commit", "commits") : "",
    semCommit,
    mesmoCodigo ? `pode já estar na ${base} (#${mesmoCodigo.numero}), conferir na mão` : "",
  ];
  const coluna: KanbanColumnId = b.enviado && !semCommit ? "QA_REVIEW" : "CODING_GREEN";
  return cartao(`git-${b.worktree_path}`, b.codigo, b.titulo, coluna, partes.filter(Boolean).join(" · "), b.worktree_path, b.branch);
}

function cartaoDoPr(pr: PrNaBase, base: string): UserStoryCard {
  return cartao(`pr-${pr.commit}`, pr.codigo || `#${pr.numero}`, pr.titulo, "DONE", `#${pr.numero} · na ${base}`);
}

/** Os cartões do git: os branches das worktrees sem diário (as com diário vêm dele) e os PRs
 *  que entraram na base, menos os que o fechamento de um diário registrou. */
export function cartoesDoGit(
  andamento: AndamentoDoGit | null,
  pastasComDiario: Set<string>,
  prsDosDiarios: Set<number> = new Set(),
  ondasFechadas: Map<string, string> = new Map(),
): UserStoryCard[] {
  if (!andamento) return [];
  const base = andamento.base.replace(/^origin\//, "");
  const prs = andamento.prs.filter((pr) => !prsDosDiarios.has(pr.numero));
  const branches = andamento.branches
    .filter((b) => !pastasComDiario.has(b.worktree_path) || ondasFechadas.has(b.worktree_path))
    .map((b) => cartaoDoBranch(b, prs, base, ondasFechadas.get(b.worktree_path)))
    .filter((c): c is UserStoryCard => c !== null);
  return [...branches, ...prs.map((pr) => cartaoDoPr(pr, base))];
}

/** O número do PR que o fechamento de um diário registrou, pelo endereço dele. */
export function numeroDoPr(url: string): number | null {
  const achado = /\/pull\/(\d+)/.exec(url);
  return achado ? Number(achado[1]) : null;
}
