import { describe, expect, it } from "vitest";
import type { SessaoAoVivo } from "../services/tauriBridge";
import type { KanbanColumnId, UserStoryCard } from "../types";
import { contarSessoes, esperaODono, etapaDoCartao, feitaAberta, feitaAbertaDeInicio, raiasDoKanban, resumoDasRaias, sessoesNoKanban, trilhasDasRaias } from "./kanbanComSessoes";

function cartao(code: string, column: KanbanColumnId, worktreePath = ""): UserStoryCard {
  return {
    id: `c-${code}`,
    code,
    cardCode: "",
    title: code,
    waveNumber: 0,
    epicTitle: "",
    storyPoints: 0,
    column,
    activeAgent: "",
    worktreePath,
    branchName: "",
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

function sessao(id: string, raiz: string, estado: SessaoAoVivo["state"] = "TRABALHANDO", parada = 0): SessaoAoVivo {
  return {
    pid: 1,
    session_id: id,
    name: id,
    kind: "interactive",
    folder: raiz,
    worktree_root: raiz,
    worktree_name: raiz.split("/").pop() ?? raiz,
    repo_path: "/p/projeto",
    repo_name: "projeto",
    branch: "",
    state: estado,
    waiting_for: "",
    state_secs_ago: parada,
    activity_secs_ago: parada,
    title: "",
    last_prompt: "",
    last_text: "",
    recent_actions: [],
    edited_files: [],
    pr_urls: [],
  };
}

const E24 = "/p/projeto-wt/e2-4";
const codigos = (lista: UserStoryCard[]) => lista.map((c) => c.code);
const ids = (lista: SessaoAoVivo[] | undefined) => (lista ?? []).map((s) => s.session_id);

describe("o Kanban com as sessões (H18.1)", () => {
  it("a sessão aparece no cartão da tarefa em que trabalha", () => {
    const cartoes = [cartao("E2.4", "CODING_GREEN", E24), cartao("E2.5", "BACKLOG")];
    const s = sessao("s1", E24);
    const { doCartao, semCartao, quietas } = sessoesNoKanban(cartoes, [s]);
    expect(ids(doCartao.get("c-E2.4"))).toEqual(["s1"]);
    // Uma vez só: nem entre as sem cartão, nem nas recolhidas.
    expect(semCartao).toEqual([]);
    expect(quietas).toEqual([]);
  });

  it("a sessão sem cartão em andamento fica no topo", () => {
    const cartoes = [cartao("E2.4", "CODING_GREEN", E24), cartao("E1.1", "DONE", "/p/projeto-wt/e1-1")];
    const principal = sessao("s1", "/p/projeto");
    const daFeita = sessao("s2", "/p/projeto-wt/e1-1");
    const { doCartao, semCartao } = sessoesNoKanban(cartoes, [principal, daFeita]);
    expect(ids(semCartao)).toEqual(["s1", "s2"]);
    expect(doCartao.size).toBe(0);
  });

  it("a sessão de uma worktree cujo cartão está na Fila também fica sem cartão", () => {
    const { doCartao, semCartao } = sessoesNoKanban([cartao("E3.1", "BACKLOG", E24)], [sessao("s1", E24)]);
    expect(ids(semCartao)).toEqual(["s1"]);
    expect(doCartao.size).toBe(0);
  });

  it("a worktree com mais de um cartão em andamento não escolhe um", () => {
    const onda = "/p/projeto-wt/onda-30";
    const cartoes = [cartao("30.1", "TDD_RED", onda), cartao("30.2", "CODING_GREEN", onda)];
    const { doCartao, semCartao } = sessoesNoKanban(cartoes, [sessao("s1", onda)]);
    expect(ids(semCartao)).toEqual(["s1"]);
    expect(doCartao.size).toBe(0);
  });

  it("o cartão de um PR, sem worktree, não recebe sessão", () => {
    const { doCartao, semCartao } = sessoesNoKanban([cartao("#41", "HUMAN_APPROVAL")], [sessao("s1", "")]);
    expect(ids(semCartao)).toEqual(["s1"]);
    expect(doCartao.size).toBe(0);
  });

  it("as quietas e as encerradas ficam recolhidas no topo", () => {
    const quieta = sessao("s1", E24, "PARADA", 2 * 60 * 60);
    const { doCartao, semCartao, quietas } = sessoesNoKanban([cartao("E2.4", "CODING_GREEN", E24)], [quieta]);
    expect(ids(quietas)).toEqual(["s1"]);
    expect(doCartao.size).toBe(0);
    expect(semCartao).toEqual([]);
  });

  it("o cartão com a sessão que espera o dono se destaca", () => {
    const espera = sessao("s1", E24, "ESPERANDO_VOCE", 30);
    const trabalha = sessao("s2", "/p/projeto");
    expect(esperaODono([trabalha, espera])).toBe(true);
    expect(esperaODono([trabalha])).toBe(false);
    expect(contarSessoes([espera, trabalha]).map((c) => `${c.n} ${c.rotulo}`)).toEqual(["1 esperando você", "1 trabalhando"]);
  });

  it("três raias, com a etapa no cartão em andamento", () => {
    const cartoes = [
      cartao("A", "TDD_RED"),
      cartao("B", "CODING_GREEN"),
      cartao("F1", "BACKLOG"),
      cartao("C", "QA_REVIEW"),
      cartao("D", "HUMAN_APPROVAL"),
      cartao("B2", "CODING_GREEN"),
      cartao("F2", "BACKLOG"),
      cartao("X1", "DONE"),
      cartao("X2", "DONE"),
      cartao("X3", "DONE"),
    ];
    const raias = raiasDoKanban(cartoes);
    expect(raias.map((r) => r.titulo)).toEqual(["Fila", "Em andamento", "Feita"]);
    const [fila, andando, feita] = raias;
    expect(codigos(fila.cartoes)).toEqual(["F1", "F2"]);
    // Da validação humana ao teste, e na ordem em que vieram dentro da mesma etapa.
    expect(codigos(andando.cartoes)).toEqual(["D", "C", "B", "B2", "A"]);
    expect(andando.cartoes.map((c) => etapaDoCartao(c)?.titulo)).toEqual([
      "Validação humana",
      "Revisão e conserto",
      "Construção",
      "Construção",
      "Teste (vermelho)",
    ]);
    expect(etapaDoCartao(fila.cartoes[0])).toBeNull();
    expect(feita.cartoes.length).toBe(3);
    expect(feitaAbertaDeInicio(raias)).toBe(false);
  });

  it("sem nada andando nem na fila, a Feita aparece aberta", () => {
    expect(feitaAbertaDeInicio(raiasDoKanban([cartao("X1", "DONE"), cartao("X2", "DONE"), cartao("X3", "DONE")]))).toBe(true);
    expect(feitaAbertaDeInicio(raiasDoKanban([cartao("X1", "DONE"), cartao("F1", "BACKLOG")]))).toBe(false);
  });
});

describe("as raias ao lado do inspetor", () => {
  // A largura do quadro numa janela de 1512 px com a pasta e o inspetor abertos. Era a garantia
  // das seis colunas, que deixavam a Feita fora da tela, e continua para as três raias.
  const QUADRO_AO_LADO_DO_INSPETOR = 800;
  const VAO_ENTRE_RAIAS = 12;
  const minimos = (trilhas: string) => [...trilhas.matchAll(/minmax\((\d+)px/g)].map((m) => Number(m[1]));
  const total = (trilhas: string) => minimos(trilhas).reduce((a, b) => a + b, 0) + VAO_ENTRE_RAIAS * (minimos(trilhas).length - 1);

  it("as três raias cabem ao lado do inspetor, com a Feita aberta ou recolhida", () => {
    for (const aberta of [true, false]) {
      expect(minimos(trilhasDasRaias(aberta)).length).toBe(3);
      expect(total(trilhasDasRaias(aberta))).toBeLessThanOrEqual(QUADRO_AO_LADO_DO_INSPETOR);
    }
  });

  it("Em andamento é a mais larga, e a Feita recolhida a mais estreita", () => {
    const [fila, andando, feita] = minimos(trilhasDasRaias(false));
    expect(andando).toBeGreaterThan(fila);
    expect(feita).toBeLessThan(fila);
  });
});

describe("os consertos da revisão da H18.1", () => {
  it("a Feita que abriu sozinha não se recolhe quando algo começa a andar", () => {
    const comAndando = raiasDoKanban([cartao("X1", "DONE"), cartao("E2.4", "CODING_GREEN")]);
    expect(feitaAberta(null, true, comAndando)).toBe(true);
    expect(feitaAberta(null, false, comAndando)).toBe(false);
    // A escolha do dono vale sobre as duas.
    expect(feitaAberta(false, true, comAndando)).toBe(false);
    expect(feitaAberta(true, false, comAndando)).toBe(true);
  });

  it("o topo conta no singular quando é um só", () => {
    expect(contarSessoes([sessao("s1", E24, "PARADA", 60)]).map((c) => `${c.n} ${c.rotulo}`)).toEqual(["1 parada"]);
    expect(contarSessoes([sessao("s1", E24, "PARADA", 60), sessao("s2", E24, "PARADA", 60)]).map((c) => `${c.n} ${c.rotulo}`)).toEqual(["2 paradas"]);
    expect(resumoDasRaias(raiasDoKanban([cartao("X1", "DONE"), cartao("F1", "BACKLOG"), cartao("A", "TDD_RED"), cartao("B", "TDD_RED")]))).toBe(
      "2 em andamento · 1 na fila · 1 feita",
    );
  });
});
