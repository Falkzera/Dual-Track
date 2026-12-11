import { describe, expect, it } from "vitest";
import type { AgenteAoVivo, SessaoAoVivo } from "../services/tauriBridge";
import type { KanbanColumnId, UserStoryCard } from "../types";
import { contarDestaques, destaquesDoKanban, etapaDoCartao, feitaAberta, feitaAbertaDeInicio, raiasDoKanban, resumoDasRaias, trilhasDasRaias } from "./kanbanComSessoes";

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
const agente: AgenteAoVivo = { agent_id: "a1", label: "construcao", phase: "construcao", activity_secs_ago: 1, recent_actions: [], edited_files: [], last_text: "" };

describe("o destaque do que anda agora (H18.3)", () => {
  const destaque = (d: ReturnType<typeof destaquesDoKanban>, id: string) => {
    const x = d.doCartao.get(id);
    return x && { tom: x.tom, rotulo: x.rotulo, sessao: x.sessao.session_id };
  };
  const conta = (d: ReturnType<typeof destaquesDoKanban>) => contarDestaques(d).map((c) => `${c.n} ${c.rotulo}`);

  it("o cartão da tarefa em que uma sessão trabalha se destaca", () => {
    const d = destaquesDoKanban([cartao("E2.4", "CODING_GREEN", E24), cartao("E2.5", "BACKLOG")], [sessao("s1", E24)]);
    expect(destaque(d, "c-E2.4")).toEqual({ tom: "trabalhando", rotulo: "Trabalhando", sessao: "s1" });
    expect(d.doCartao.has("c-E2.5")).toBe(false);
    expect(d.semCartao).toEqual([]);
  });

  it("a sessão parada com um workflow trabalhando também destaca o cartão", () => {
    const comWorkflow = { ...sessao("s1", E24, "PARADA", 30), workflows: [{ id: "w", phase: "construcao", agents_running: [agente], agents_done: 0, agents_failed: 0, activity_secs_ago: 1 }] };
    const d = destaquesDoKanban([cartao("E2.4", "CODING_GREEN", E24)], [comWorkflow]);
    expect(destaque(d, "c-E2.4")).toEqual({ tom: "trabalhando", rotulo: "Workflow trabalhando", sessao: "s1" });
  });

  it("o cartão com a sessão que espera o dono fica âmbar, na frente da que trabalha", () => {
    const d = destaquesDoKanban([cartao("E2.4", "CODING_GREEN", E24)], [sessao("s2", E24), sessao("s1", E24, "ESPERANDO_VOCE", 30)]);
    expect(destaque(d, "c-E2.4")).toEqual({ tom: "esperando", rotulo: "Esperando você", sessao: "s1" });
  });

  it("com duas esperando, o cartão abre a que passou a esperar por último, a mesma do sino", () => {
    const d = destaquesDoKanban([cartao("E2.4", "CODING_GREEN", E24)], [sessao("s1", E24, "ESPERANDO_VOCE", 300), sessao("s2", E24, "ESPERANDO_VOCE", 5)]);
    expect(destaque(d, "c-E2.4")?.sessao).toBe("s2");
  });

  it("sem sessão trabalhando, o cartão não se destaca", () => {
    const cartoes = [cartao("E2.4", "CODING_GREEN", E24)];
    for (const s of [sessao("s1", E24, "PARADA", 60), sessao("s1", E24, "PARADA", 2 * 60 * 60), sessao("s1", E24, "ESPERANDO_VOCE", 2 * 60 * 60), sessao("s1", E24, "DESCONHECIDO", 60)]) {
      const d = destaquesDoKanban(cartoes, [s]);
      expect(d.doCartao.size).toBe(0);
      // E não conta entre as sem cartão: não está sendo feita agora.
      expect(d.semCartao).toEqual([]);
    }
  });

  it("a worktree com mais de um cartão em andamento não destaca nenhum", () => {
    const onda = "/p/projeto-wt/onda-30";
    const d = destaquesDoKanban([cartao("30.1", "TDD_RED", onda), cartao("30.2", "CODING_GREEN", onda)], [sessao("s1", onda)]);
    expect(d.doCartao.size).toBe(0);
    expect(ids(d.semCartao)).toEqual(["s1"]);
    expect(conta(d)).toEqual(["1 sessão sem cartão"]);
  });

  it("a sessão sem um cartão em andamento na worktree conta entre as sem cartão", () => {
    const cartoes = [cartao("E3.1", "BACKLOG", E24), cartao("E1.1", "DONE", "/p/projeto-wt/e1-1"), cartao("#41", "HUMAN_APPROVAL")];
    const sessoes = [sessao("s1", E24), sessao("s2", "/p/projeto-wt/e1-1", "ESPERANDO_VOCE", 30), sessao("s3", "/p/projeto"), sessao("s4", "")];
    // A parada e a quieta, sem cartão também, não contam: não estão sendo feitas agora.
    const paradas = [sessao("s5", "/p/projeto", "PARADA", 60), sessao("s6", "/p/projeto", "ESPERANDO_VOCE", 2 * 60 * 60)];
    const d = destaquesDoKanban(cartoes, [...sessoes, ...paradas]);
    expect(d.doCartao.size).toBe(0);
    expect(ids(d.semCartao)).toEqual(["s1", "s2", "s3", "s4"]);
    expect(conta(d)).toEqual(["4 sessões sem cartão"]);
  });

  it("a conta das sem cartão fica âmbar quando uma delas espera o dono", () => {
    const ponto = (d: ReturnType<typeof destaquesDoKanban>) => contarDestaques(d).find((c) => c.chave === "semCartao")?.ponto;
    expect(ponto(destaquesDoKanban([], [sessao("s1", "/p/projeto"), sessao("s2", "/p/projeto", "ESPERANDO_VOCE", 30)]))).toBe("bg-amber-400");
    expect(ponto(destaquesDoKanban([], [sessao("s1", "/p/projeto")]))).toBe("bg-zinc-500");
  });

  it("o topo do Kanban conta o que está sendo feito agora", () => {
    const [a, b, c] = ["/p/projeto-wt/a", "/p/projeto-wt/b", "/p/projeto-wt/c"];
    const cartoes = [cartao("A", "TDD_RED", a), cartao("B", "CODING_GREEN", b), cartao("C", "QA_REVIEW", c)];
    const d = destaquesDoKanban(cartoes, [sessao("s1", a), sessao("s2", b), sessao("s3", c, "ESPERANDO_VOCE", 30)]);
    expect(conta(d)).toEqual(["2 sendo feitas agora", "1 esperando você"]);
    expect(conta(destaquesDoKanban(cartoes, [sessao("s1", a)]))).toEqual(["1 sendo feita agora"]);
    expect(conta(destaquesDoKanban(cartoes, []))).toEqual([]);
  });
});

describe("as três raias (H18.1)", () => {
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
    expect(resumoDasRaias(raiasDoKanban([cartao("X1", "DONE"), cartao("F1", "BACKLOG"), cartao("A", "TDD_RED"), cartao("B", "TDD_RED")]))).toBe(
      "2 em andamento · 1 na fila · 1 feita",
    );
  });
});
