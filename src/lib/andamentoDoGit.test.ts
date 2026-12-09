// Onda 15 do mapa de histórias do Dual-Track: os cenários da H15.1, o andamento lido do git.

import { describe, expect, it } from "vitest";
import { cartoesDoGit } from "./andamentoDoGit";
import { cartoesDoProjeto } from "./kanbanDoProjeto";
import type { AndamentoDoGit, BranchEmTrabalho, PrNaBase } from "../services/andamento";
import type { LiveWorktreeSnapshot } from "../services/tauriBridge";

function branch(parcial: Partial<BranchEmTrabalho>): BranchEmTrabalho {
  return {
    worktree_path: "/p/projeto-wt/E6.1",
    branch: "feature/e6-1-cadastro-de-clientes",
    codigo: "E6.1",
    titulo: "cadastro de clientes",
    commits_fora_da_base: 3,
    arquivos_sem_commit: 2,
    enviado: false,
    na_base: false,
    commits_depois_da_onda: null,
    ...parcial,
  };
}

function pr(commit: string, numero: number, codigo: string, titulo: string): PrNaBase {
  return { commit, numero, codigo, titulo, segundos_atras: 60 };
}

function andamento(branches: BranchEmTrabalho[], prs: AndamentoDoGit["prs"] = []): AndamentoDoGit {
  return { base: "origin/main", branches, prs };
}

const resumo = (cartoes: ReturnType<typeof cartoesDoGit>) =>
  cartoes.map((c) => [c.code, c.title, c.column, c.activeAgent, c.worktreePath]);

describe("H15.1 · o andamento lido do git", () => {
  it("o branch com commits fora da main fica em construção", () => {
    expect(resumo(cartoesDoGit(andamento([branch({})]), new Set()))).toEqual([
      ["E6.1", "cadastro de clientes", "CODING_GREEN", "3 commits · 2 arquivos sem commit", "/p/projeto-wt/E6.1"],
    ]);
    expect(cartoesDoGit(andamento([branch({ commits_fora_da_base: 1, arquivos_sem_commit: 1 })]), new Set())[0].activeAgent).toBe(
      "1 commit · 1 arquivo sem commit",
    );
  });

  it("o branch enviado ao remoto fica em revisão, sem PR inventado", () => {
    const [cartao] = cartoesDoGit(andamento([branch({ enviado: true, arquivos_sem_commit: 0 })]), new Set());
    expect([cartao.column, cartao.activeAgent]).toEqual(["QA_REVIEW", "enviado ao remoto"]);
    expect(JSON.stringify(cartao)).not.toContain("#");
  });

  it("o branch enviado que ganhou alteração sem commit volta para construção", () => {
    const [cartao] = cartoesDoGit(andamento([branch({ enviado: true, arquivos_sem_commit: 2 })]), new Set());
    expect([cartao.column, cartao.activeAgent]).toEqual(["CODING_GREEN", "enviado ao remoto · 2 arquivos sem commit"]);
  });

  it("o PR que entrou na main fica em feita", () => {
    const prs = [pr("aaa", 41, "E7.3", "o relatório do mês")];
    expect(resumo(cartoesDoGit(andamento([], prs), new Set()))).toEqual([["E7.3", "o relatório do mês", "DONE", "#41 · na main", ""]]);
  });

  it("o PR sem código no título se chama pelo número, e dois commits com o mesmo número são dois cartões", () => {
    const prs = [pr("bbb", 7, "", "o guia de instalação"), pr("ccc", 7, "", "começar o projeto")];
    const cartoes = cartoesDoGit(andamento([], prs), new Set());
    expect(resumo(cartoes).map((c) => c.slice(0, 4))).toEqual([
      ["#7", "o guia de instalação", "DONE", "#7 · na main"],
      ["#7", "começar o projeto", "DONE", "#7 · na main"],
    ]);
    expect(new Set(cartoes.map((c) => c.id)).size).toBe(2);
  });

  it("a base com outro nome aparece no cartão do PR", () => {
    const cartoes = cartoesDoGit({ base: "origin/master", branches: [], prs: [pr("aaa", 41, "E7.3", "o relatório do mês")] }, new Set());
    expect(cartoes[0].activeAgent).toBe("#41 · na master");
  });

  it("o git não confirma que entrou, e o cartão pede para conferir", () => {
    const b = branch({ codigo: "E7.3", titulo: "relatorio", commits_fora_da_base: 1, arquivos_sem_commit: 0 });
    const [cartao] = cartoesDoGit(andamento([b], [pr("aaa", 41, "E7.3", "o relatório do mês")]), new Set());
    expect([cartao.code, cartao.column, cartao.activeAgent]).toEqual(["E7.3", "CODING_GREEN", "1 commit · pode já estar na main (#41), conferir na mão"]);
  });

  it("o PR que o diário registrou não se repete", () => {
    const prs = [pr("aaa", 12, "", "a onda 31"), pr("bbb", 13, "", "outra coisa")];
    expect(cartoesDoGit(andamento([], prs), new Set(), new Set([12])).map((c) => c.code)).toEqual(["#13"]);
    const foto = {
      wave_id: "31",
      worktree_path: "/p/projeto",
      branch: "main",
      pr_url: "https://exemplo.com/projeto/pull/12",
      stories_telemetry: [],
    } as unknown as LiveWorktreeSnapshot;
    expect(cartoesDoProjeto([foto], [], andamento([], prs)).map((c) => c.code)).toEqual(["#13"]);
  });

  it("o branch cujo trabalho já está na main não aparece de novo", () => {
    const cartoes = cartoesDoGit(andamento([branch({ na_base: true, arquivos_sem_commit: 0 })]), new Set());
    expect(cartoes).toEqual([]);
  });

  it("a worktree vazia não vira cartão (a da main e a destacada o Rust já deixa de fora)", () => {
    const cartoes = cartoesDoGit(andamento([branch({ commits_fora_da_base: 0, arquivos_sem_commit: 0 })]), new Set());
    expect(cartoes).toEqual([]);
  });

  it("o branch sem código no nome usa o nome dele", () => {
    const sem = branch({ codigo: "grafia-do-titulo", titulo: "grafia do titulo", commits_fora_da_base: 1, arquivos_sem_commit: 0 });
    expect(resumo(cartoesDoGit(andamento([sem]), new Set()))[0].slice(0, 3)).toEqual([
      "grafia-do-titulo",
      "grafia do titulo",
      "CODING_GREEN",
    ]);
  });

  it("a worktree com diário continua vindo do diário", () => {
    const foto = {
      wave_id: "31",
      worktree_path: "/p/projeto-wt/E6.1",
      branch: "feature/e6-1-cadastro-de-clientes",
      stories_telemetry: [
        { story_id: "31.1", card_code: "C93", title: "História 31.1", kanban_column: "CODING_GREEN", active_agent_label: "", scenarios: [], tasks: [] },
      ],
    } as unknown as LiveWorktreeSnapshot;
    const cartoes = cartoesDoProjeto([foto], [], andamento([branch({})]));
    expect(cartoes.map((c) => c.code)).toEqual(["31.1 (C93)"]);
  });

  it("a worktree com diário cuja foto ainda não chegou não vira cartão do git", () => {
    const cartoes = cartoesDoProjeto([], [], andamento([branch({})]), ["/p/projeto-wt/E6.1"]);
    expect(cartoes).toEqual([]);
  });

  it("o cartão da fila do mapa que já tem branch não se repete", () => {
    const fila = [{ numero: 15, titulo: "Qualquer projeto", quando: "agora", cartoes: [{ codigo: "C46", titulo: "Os leitores" }] }];
    const cartoes = cartoesDoProjeto([], fila, andamento([branch({ codigo: "C46", titulo: "leitores", worktree_path: "/p/wt/c46" })]));
    expect(cartoes.map((c) => [c.code, c.column])).toEqual([["C46", "CODING_GREEN"]]);
  });
});
