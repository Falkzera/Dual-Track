// Onda 16 do mapa de histórias do Dual-Track: os cenários da H16.1, o quadro de construção no
// Kanban (UC26). As tarefas nas colunas, quem pegou e a última nota, as 3 h sem nota, e o branch
// e o PR da tarefa no cartão dela.

import { describe, expect, it } from "vitest";
import { cartoesDoProjeto } from "./kanbanDoProjeto";
import type { QuadroDeConstrucao, TarefaDoQuadro } from "../services/quadro";
import type { AndamentoDoGit, BranchEmTrabalho, PrNaBase } from "../services/andamento";
import type { UserStoryCard } from "../types";

function tarefa(id: string, parcial: Partial<TarefaDoQuadro> = {}): TarefaDoQuadro {
  return { id, titulo: `a tarefa ${id}`, depende: [], tipo: "código", pasta: false, quem: "", inicio: "", ultima_nota: "", notas: 0, fim: "", resumo: "", largadas: 0, ...parcial };
}

const quadro = (tarefas: TarefaDoQuadro[]): QuadroDeConstrucao => ({ raiz: "/p/projeto", arquivo: "construcao/QUADRO.md", tarefas, perguntas: "", arquivo_de_perguntas: "", supervisao: [] });

const FEITA = tarefa("E1.1", { titulo: "Ler o cadastro", pasta: true, quem: "agente A", fim: "2026-12-08 15:51", resumo: "feature/e1-1-cadastro, PR #12: o cadastro lido" });
const PEGA = tarefa("E1.2", { depende: ["E1.1"], pasta: true, quem: "agente A", inicio: "2026-12-09 08:00", ultima_nota: "2026-12-09 12:29 PR #48 aberto, revisão rodando", notas: 2 });

function branch(parcial: Partial<BranchEmTrabalho>): BranchEmTrabalho {
  return { worktree_path: "/p/projeto-wt/E1.2", branch: "feature/e1-2-lista-de-pedidos", codigo: "E1.2", titulo: "lista de pedidos", commits_fora_da_base: 3, arquivos_sem_commit: 0, enviado: false, na_base: false, ...parcial };
}

const pr = (numero: number, codigo: string): PrNaBase => ({ commit: `c${numero}`, numero, codigo, titulo: "o cadastro", segundos_atras: 60 });
const andamento = (branches: BranchEmTrabalho[], prs: PrNaBase[] = []): AndamentoDoGit => ({ base: "origin/main", branches, prs });

const AGORA = new Date(2026, 11, 9, 12, 31);
const cartoes = (q: QuadroDeConstrucao | null, a: AndamentoDoGit | null = null, agora = AGORA) => cartoesDoProjeto([], [], a, [], q, agora);
const resumo = (c: UserStoryCard) => [c.code, c.column, c.fonte, c.activeAgent, c.nota ?? "", c.avisoDaFonte ?? ""];
const doCodigo = (cs: UserStoryCard[], code: string) => cs.filter((c) => c.code === code);

describe("H16.1 · o quadro de construção no Kanban", () => {
  it("a tarefa feita fica em feita", () => {
    const [c] = cartoes(quadro([FEITA]));
    expect(resumo(c)).toEqual(["E1.1", "DONE", "quadro", "concluída em 08/12 15:51 · PR #12", "", ""]);
    expect(c.title).toBe("Ler o cadastro");
  });

  it("a tarefa pega fica em construção, com quem pegou e a última nota", () => {
    expect(resumo(doCodigo(cartoes(quadro([FEITA, PEGA])), "E1.2")[0])).toEqual([
      "E1.2",
      "CODING_GREEN",
      "quadro",
      "agente A",
      "09/12 12:29 · PR #48 aberto, revisão rodando",
      "",
    ]);
  });

  it("a tarefa sem dono com as dependências feitas fica livre, e a que tem dependência por fazer espera", () => {
    const cs = cartoes(quadro([FEITA, PEGA, tarefa("E1.3", { depende: ["E1.1"] }), tarefa("E1.4", { depende: ["E1.1", "E1.2"] }), tarefa("REV", { depende: ["o PR #8"] })]));
    expect(["E1.3", "E1.4", "REV"].map((id) => resumo(doCodigo(cs, id)[0]).slice(0, 4))).toEqual([
      ["E1.3", "BACKLOG", "quadro", "livre, pode pegar"],
      ["E1.4", "BACKLOG", "quadro", "espera E1.2"],
      ["REV", "BACKLOG", "quadro", "espera o PR #8"],
    ]);
  });

  it("3 horas sem nota, contadas da última nota ou, sem nota, de quando foi pega", () => {
    const aviso = (t: TarefaDoQuadro, agora: Date) => doCodigo(cartoes(quadro([FEITA, t]), null, agora), t.id)[0].avisoDaFonte ?? "";
    const nota9 = { ...PEGA, ultima_nota: "2026-12-09 09:00 começou pela API" };
    expect(aviso(nota9, new Date(2026, 11, 9, 12, 1))).toBe("3 h sem nota");
    expect(aviso(nota9, new Date(2026, 11, 9, 11, 59))).toBe("");
    expect(aviso({ ...PEGA, ultima_nota: "", notas: 0 }, new Date(2026, 11, 9, 12, 1))).toBe("4 h sem nota");
    // Sem nota e sem a hora em que foi pega, o painel não sabe: não avisa.
    expect(aviso({ ...PEGA, ultima_nota: "", notas: 0, inicio: "" }, new Date(2026, 11, 10, 12, 0))).toBe("");
  });

  it("o branch da tarefa entra no cartão dela, sem cartão repetido", () => {
    const cs = cartoes(quadro([FEITA, PEGA]), andamento([branch({ enviado: true })]));
    expect(doCodigo(cs, "E1.2").map((c) => [c.column, c.fonte, c.worktreePath, c.branchName, c.activeAgent])).toEqual([
      ["QA_REVIEW", "quadro", "/p/projeto-wt/E1.2", "feature/e1-2-lista-de-pedidos", "agente A · enviado ao remoto"],
    ]);
  });

  it("o PR da tarefa feita não aparece de novo, e o da tarefa em andamento avisa", () => {
    const cs = cartoes(quadro([FEITA, { ...PEGA }]), andamento([], [pr(12, "E1.1"), pr(47, "E1.2")]));
    expect(doCodigo(cs, "E1.1").map((c) => c.column)).toEqual(["DONE"]);
    expect(doCodigo(cs, "E1.2").map((c) => [c.column, c.avisoDaFonte])).toEqual([["CODING_GREEN", "o PR #47 já entrou na main, e o quadro ainda dá a tarefa em andamento"]]);
  });

  it("a tarefa feita com trabalho no git pede para conferir", () => {
    const cs = cartoes(quadro([FEITA]), andamento([branch({ codigo: "E1.1", branch: "feature/e1-1-cadastro", worktree_path: "/p/projeto-wt/E1.1" })]));
    expect(doCodigo(cs, "E1.1").map((c) => [c.column, c.worktreePath, c.avisoDaFonte])).toEqual([
      ["DONE", "/p/projeto-wt/E1.1", "o git ainda vê trabalho em feature/e1-1-cadastro, conferir na mão"],
    ]);
  });

  it("a tarefa largada volta a ser livre, e diz quantas vezes foi largada", () => {
    const [, c] = cartoes(quadro([FEITA, tarefa("E2.1", { depende: ["E1.1"], largadas: 1 })]));
    expect(resumo(c).slice(0, 4)).toEqual(["E2.1", "BACKLOG", "quadro", "livre, pode pegar · largada 1 vez"]);
  });

  it("o branch de uma tarefa que o quadro dá como livre aparece à parte: as duas fontes, sem o painel escolher", () => {
    const cs = cartoes(quadro([FEITA, tarefa("E1.3", { depende: ["E1.1"] })]), andamento([branch({ codigo: "E1.3", worktree_path: "/p/projeto-wt/E1.3" })]));
    expect(doCodigo(cs, "E1.3").map((c) => [c.column, c.fonte])).toEqual([
      ["BACKLOG", "quadro"],
      ["CODING_GREEN", "git"],
    ]);
  });

  it("regressão: com notas, mas nenhuma com data, as 3 h não contam de quando a tarefa foi pega", () => {
    const semData = tarefa("E1.2", { pasta: true, quem: "agente A", inicio: "2026-12-09 08:00", ultima_nota: "continua sem data", notas: 1 });
    expect(resumo(cartoes(quadro([semData]))[0]).slice(3)).toEqual(["agente A", "continua sem data", ""]);
  });

  it("regressão: a hora com o fuso (Z ou -03:00) é lida no fuso dela", () => {
    const utc = new Date(Date.UTC(2026, 11, 9, 9, 0));
    const comFuso = tarefa("E1.2", { pasta: true, quem: "agente A", ultima_nota: "2026-12-09T09:00:00Z ok", notas: 1 });
    const local = (d: Date) => `${String(d.getDate()).padStart(2, "0")}/12 ${String(d.getHours()).padStart(2, "0")}:00`;
    const [c] = cartoes(quadro([comFuso]), null, new Date(utc.getTime() + 2 * 3_600_000));
    expect([c.nota, c.avisoDaFonte]).toEqual([`${local(utc)} · ok`, undefined]);
    const [d] = cartoes(quadro([{ ...comFuso, ultima_nota: "2026-12-09 06:00-03:00 ok" }]), null, new Date(utc.getTime() + 4 * 3_600_000));
    expect(d.avisoDaFonte).toBe("4 h sem nota");
  });

  it("regressão: o segundo branch da tarefa e o PR de outro número ficam à parte, sem sumir", () => {
    const outro = branch({ worktree_path: "/p/projeto-wt/E1.2-b", branch: "fix/e1-2-b", enviado: true });
    const cs = cartoes(quadro([FEITA, PEGA]), andamento([branch({}), outro], [pr(20, "E1.1")]));
    expect(doCodigo(cs, "E1.2").map((c) => [c.fonte, c.worktreePath])).toEqual([
      ["quadro", "/p/projeto-wt/E1.2"],
      ["git", "/p/projeto-wt/E1.2-b"],
    ]);
    expect(doCodigo(cs, "E1.1").map((c) => [c.fonte, c.activeAgent])).toEqual([
      ["quadro", "concluída em 08/12 15:51 · PR #12"],
      ["git", "#20 · na main"],
    ]);
  });

  it("o cartão do quadro diz de que arquivo veio", () => {
    expect(cartoes(quadro([FEITA]))[0].origem).toBe("construcao/QUADRO.md");
  });

  it("sem quadro, o Kanban fica como era", () => {
    const a = andamento([branch({})], [pr(12, "E1.1")]);
    expect(cartoes(null, a).map(resumo)).toEqual(cartoesDoProjeto([], [], a, []).map(resumo));
    expect(cartoes(null, a).map((c) => c.fonte)).toEqual(["git", "git"]);
  });
});
