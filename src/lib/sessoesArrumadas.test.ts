import { describe, expect, test } from "vitest";
import type { SessaoAoVivo, SessaoEncerrada } from "../services/tauriBridge";
import { agruparSessoes, arrumacoesGuardadas, arrumar, comandoParaRetomar, tituloDaSessao } from "./sessoesArrumadas";

function sessao(id: string, worktree: string, titulo = ""): SessaoAoVivo {
  return {
    pid: 1,
    session_id: id,
    name: "",
    kind: "",
    folder: worktree,
    worktree_root: worktree,
    worktree_name: worktree.split("/").pop() ?? worktree,
    repo_path: "/p/app",
    repo_name: "app",
    branch: "main",
    state: "PARADA",
    waiting_for: "",
    state_secs_ago: 10,
    activity_secs_ago: 10,
    title: titulo,
    last_prompt: "o último pedido",
    last_text: "",
    recent_actions: [],
    edited_files: [],
    pr_urls: [],
  };
}

describe("H9.1 · nome, cor e grupo por sessão", () => {
  test("o nome dado à sessão aparece no lugar do título", () => {
    const abc = sessao("abc", "/p/app", "Refatorar o login");
    expect(tituloDaSessao(abc, { nome: "Login" })).toEqual({ titulo: "Login", subtitulo: "Refatorar o login" });
    expect(tituloDaSessao(abc)).toEqual({ titulo: "Refatorar o login", subtitulo: "o último pedido" });
  });

  test("as sessões do mesmo grupo ficam juntas, antes das worktrees", () => {
    const [a, b, c] = [sessao("a", "/p/app"), sessao("b", "/p/app"), sessao("c", "/p/app-wt/pagar")];
    const arrumacoes = { a: { grupo: "Pagamento" }, c: { grupo: "Pagamento" } };
    const grupos = agruparSessoes([a, b, c], "/p/app", arrumacoes);
    expect(grupos.map((g) => [g.rotulo, g.sessoes.map((s) => s.session_id)])).toEqual([
      ["Pagamento", ["a", "c"]],
      ["app · main", ["b"]],
    ]);
  });

  test("o que o dono escolheu volta quando o painel abre de novo", () => {
    const guardado = JSON.stringify(arrumar({}, "abc", { nome: "Login", cor: "rosa", grupo: "Pagamento" }));
    expect(arrumacoesGuardadas(guardado)).toEqual({ abc: { nome: "Login", cor: "rosa", grupo: "Pagamento" } });
    // Apagar o nome, a cor e o grupo tira a sessão do guardado.
    expect(arrumar(arrumacoesGuardadas(guardado), "abc", { nome: " ", cor: undefined, grupo: "" })).toEqual({});
  });

  test("o guardado quebrado não derruba a tela", () => {
    expect(arrumacoesGuardadas("{não é json")).toEqual({});
    expect(arrumacoesGuardadas(null)).toEqual({});
    expect(arrumacoesGuardadas(JSON.stringify({ abc: { nome: 3, cor: "furta-cor", grupo: "G" } }))).toEqual({ abc: { grupo: "G" } });
  });
});

describe("H9.2 · as sessões encerradas", () => {
  const encerrada: SessaoEncerrada = {
    session_id: "abc",
    folder: "/p/app",
    worktree_root: "/p/app",
    worktree_name: "app",
    branch: "main",
    title: "Arrumar o login",
    last_prompt: "",
    secs_ago: 7200,
    config_dir: "",
  };

  test("retomar aqui deixa o comando no terminal, à espera do Enter", () => {
    expect(comandoParaRetomar(encerrada)).toBe("cd '/p/app' && claude --resume abc");
    expect(comandoParaRetomar({ ...encerrada, folder: "/p/o app's", config_dir: "/u/.claude-work" })).toBe(
      `cd '/p/o app'\\''s' && CLAUDE_CONFIG_DIR='/u/.claude-work' claude --resume abc`,
    );
  });
});
