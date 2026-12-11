import { describe, expect, it } from "vitest";
import {
  agruparPorPasta,
  contarSessoes,
  esperandoVoce,
  estadoDaSessao,
  estadoVisivel,
  linhaDaSessao,
  resumoDaAcao,
  sessaoQuieta,
  sessoesDoProjeto,
  tempoCurto,
} from "./sessoes";
import type { SessaoAoVivo } from "../services/tauriBridge";

function sessao(id: string, raiz: string, repo: string, estado: SessaoAoVivo["state"] = "PARADA"): SessaoAoVivo {
  return {
    pid: 1,
    session_id: id,
    name: id,
    kind: "interactive",
    folder: raiz,
    worktree_root: raiz,
    worktree_name: raiz.split("/").pop() ?? raiz,
    repo_path: repo,
    repo_name: repo.split("/").pop() ?? repo,
    branch: "main",
    state: estado,
    waiting_for: "",
    state_secs_ago: null,
    activity_secs_ago: null,
    title: "",
    last_prompt: "",
    last_text: "",
    recent_actions: [],
    edited_files: [],
    pr_urls: [],
  };
}

const QUESTOES = "/p/falcao-questoes-v2";
const REVISAO = `${QUESTOES}/.claude/worktrees/revisao-de-codigo`;
const TATIL = `${QUESTOES}/.claude/worktrees/sessao-tatil`;

describe("a conta do topo da aba Sessões", () => {
  it("conta no singular quando é um só (revisão da H18.1)", () => {
    const parada = (id: string) => ({ ...sessao(id, "/p/projeto", "/p/projeto"), state_secs_ago: 60 });
    expect(contarSessoes([parada("s1")]).map((c) => `${c.n} ${c.rotulo}`)).toEqual(["1 parada"]);
    expect(contarSessoes([parada("s1"), parada("s2")]).map((c) => `${c.n} ${c.rotulo}`)).toEqual(["2 paradas"]);
    expect(contarSessoes([sessao("s1", "/p/projeto", "/p/projeto", "ESPERANDO_VOCE"), sessao("s2", "/p/projeto", "/p/projeto", "TRABALHANDO")]).map((c) => `${c.n} ${c.rotulo}`)).toEqual([
      "1 esperando você",
      "1 trabalhando",
    ]);
  });
});

describe("as sessões do Claude na tela", () => {
  it("dado sessões em vários projetos, então o projeto aberto mostra só as dele, de qualquer worktree, agrupadas por pasta", () => {
    const fora = `/p/falcao-questoes-v2-publicacao`;
    const lista = [sessao("site", "/p/site", "/p/site", "TRABALHANDO"), sessao("rev", REVISAO, QUESTOES), sessao("tatil", TATIL, QUESTOES), sessao("pub", fora, QUESTOES), sessao("t2", TATIL, QUESTOES)];
    const doProjeto = sessoesDoProjeto(lista, QUESTOES);
    expect(doProjeto.map((s) => s.session_id)).toEqual(["rev", "tatil", "pub", "t2"]);
    expect(sessoesDoProjeto(lista, null)).toEqual([]);
    const grupos = agruparPorPasta(doProjeto, TATIL);
    expect(grupos.map((g) => g.rotulo)).toEqual(["sessao-tatil · main", "revisao-de-codigo · main", "falcao-questoes-v2-publicacao · main"]);
    expect(grupos[0].sessoes.map((s) => s.session_id)).toEqual(["tatil", "t2"]);
  });

  it("dado um estado que o painel não conhece, então não vira parada", () => {
    expect(estadoDaSessao("TRABALHANDO").rotulo).toBe("Trabalhando");
    expect(estadoDaSessao("outra-coisa").rotulo).toBe("Estado desconhecido");
  });

  it("dado a conversa parada com um workflow rodando, então a sessão aparece trabalhando pelo workflow", () => {
    const parada = sessao("tatil", TATIL, QUESTOES, "PARADA");
    expect(estadoVisivel(parada).rotulo).toBe("Parada");
    const comWorkflow: SessaoAoVivo = {
      ...parada,
      workflows: [
        {
          id: "wf_1",
          phase: "Cenários",
          agents_done: 0,
          agents_failed: 0,
          activity_secs_ago: 5,
          agents_running: [
            { agent_id: "a1", label: "cenários da onda 31", phase: "Cenários", activity_secs_ago: 5, recent_actions: [], edited_files: [], last_text: "" },
          ],
        },
      ],
    };
    expect(estadoVisivel(comWorkflow).rotulo).toBe("Workflow trabalhando");
    expect(estadoVisivel({ ...comWorkflow, state: "ESPERANDO_VOCE" }).rotulo).toBe("Esperando você");
  });

  it("dado uma sessão que pediu uma permissão, então ela espera você, com o motivo, e não o modelo", () => {
    const pedindo = { ...sessao("main", QUESTOES, QUESTOES, "ESPERANDO_VOCE"), waiting_for: "uma permissão", state_secs_ago: 40 };
    expect(estadoVisivel(pedindo).rotulo).toBe("Esperando você");
    expect(estadoVisivel(pedindo).dica).toContain("uma permissão");
    expect(estadoVisivel(pedindo).pulsa).toBe(true);
  });

  it("dado uma sessão esperando você há dias, então ela continua esperando você, mas para de piscar", () => {
    const esquecida = { ...sessao("main", QUESTOES, QUESTOES, "ESPERANDO_VOCE"), waiting_for: "uma resposta sua", state_secs_ago: 5 * 86400 };
    expect(estadoVisivel(esquecida).rotulo).toBe("Esperando você");
    expect(estadoVisivel(esquecida).dica).toContain("uma resposta sua");
    expect(estadoVisivel(esquecida).pulsa).toBe(false);
  });

  it("dado sessões sem mudar de estado há mais de 1 h, então ficam quietas, menos a que trabalha ou tem workflow rodando", () => {
    const ha = (estado: SessaoAoVivo["state"], s: number) => ({ ...sessao("x", QUESTOES, QUESTOES, estado), state_secs_ago: s });
    expect(sessaoQuieta(ha("PARADA", 12 * 3600))).toBe(true);
    expect(sessaoQuieta(ha("ESPERANDO_VOCE", 8 * 86400))).toBe(true);
    expect(sessaoQuieta(ha("PARADA", 50 * 60))).toBe(false);
    expect(sessaoQuieta(ha("TRABALHANDO", 3 * 3600))).toBe(false);
    const comWorkflow = {
      ...ha("PARADA", 3 * 3600),
      workflows: [{ id: "wf", phase: "", agents_done: 0, agents_failed: 0, activity_secs_ago: 5, agents_running: [{ agent_id: "a", label: "l", phase: "", activity_secs_ago: 5, recent_actions: [], edited_files: [], last_text: "" }] }],
    } as SessaoAoVivo;
    expect(sessaoQuieta(comWorkflow)).toBe(false);
  });

  it("dado várias sessões esperando, então o sino conta só as que não estão quietas, a que passou a esperar por último primeiro", () => {
    const esperando = (id: string, s: number) => ({ ...sessao(id, QUESTOES, QUESTOES, "ESPERANDO_VOCE"), state_secs_ago: s });
    const lista = [esperando("antiga", 10 * 3600), esperando("ha-5-min", 300), esperando("agora", 20), sessao("parada", TATIL, QUESTOES)];
    expect(esperandoVoce(lista).map((s) => s.session_id)).toEqual(["agora", "ha-5-min"]);
  });

  it("a linha da sessão diz do que ela trata, o estado em palavras e a worktree só quando não é a pasta principal", () => {
    const pedindo = { ...sessao("a", QUESTOES, QUESTOES, "ESPERANDO_VOCE"), title: "Backlog de segurança", waiting_for: "uma permissão", state_secs_ago: 60 };
    expect(linhaDaSessao(pedindo)).toMatchObject({ titulo: "Backlog de segurança", estado: "Esperando você · uma permissão", worktree: null });
    const naWorktree = { ...sessao("b", REVISAO, QUESTOES, "TRABALHANDO"), last_prompt: "revisa o PR" };
    expect(linhaDaSessao(naWorktree)).toMatchObject({ titulo: "revisa o PR", estado: "Trabalhando", worktree: "revisao-de-codigo" });
    expect(linhaDaSessao(sessao("c", TATIL, QUESTOES)).titulo).toBe("sessao-tatil");
  });

  it("escreve o tempo e a ação em palavras", () => {
    expect(tempoCurto(null)).toBe("");
    expect(tempoCurto(3)).toBe("agora");
    expect(tempoCurto(45)).toBe("há 45 s");
    expect(tempoCurto(130)).toBe("há 2 min");
    expect(tempoCurto(7200)).toBe("há 2 h");
    expect(tempoCurto(90000)).toBe("há 1 dia");
    expect(resumoDaAcao({ tool: "Edit", target: "apps/web/src/x.ts" })).toBe("Editou apps/web/src/x.ts");
    expect(resumoDaAcao({ tool: "Monitor", target: "" })).toBe("Usou Monitor");
    expect(resumoDaAcao({ tool: "Bash", target: "pnpm e2e", running: true })).toBe("Rodando pnpm e2e");
    expect(resumoDaAcao({ tool: "Bash", target: "pnpm e2e", running: false })).toBe("Rodou pnpm e2e");
  });
});
