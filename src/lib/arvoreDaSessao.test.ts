import { describe, expect, it } from "vitest";
import { arvoreDaSessao } from "./arvoreDaSessao";
import type { SessaoAoVivo, SubagenteAoVivo } from "../services/tauriBridge";

const base = {
  pid: 1,
  session_id: "s",
  name: "",
  kind: "interactive",
  folder: "/r",
  worktree_root: "/r",
  worktree_name: "r",
  repo_path: "/r",
  repo_name: "r",
  branch: "main",
  waiting_for: "",
  state_secs_ago: null,
  activity_secs_ago: null,
  title: "",
  last_prompt: "",
  last_text: "",
  recent_actions: [],
  edited_files: [],
  pr_urls: [],
} satisfies Omit<SessaoAoVivo, "state">;

function sub(id: string, running: boolean, ha: number, extra: Partial<SubagenteAoVivo> = {}): SubagenteAoVivo {
  return { id, agent_type: "Explore", description: `Tarefa ${id}`, depth: 1, background: true, running, activity_secs_ago: ha, last_action: null, ...extra };
}

describe("a árvore dos agentes de uma sessão", () => {
  it("dado subagentes rodando e terminados, então os que rodam vêm com o passo atual e dos terminados ficam os 3 mais recentes", () => {
    const arvore = arvoreDaSessao({
      ...base,
      state: "TRABALHANDO",
      recent_actions: [{ tool: "Agent", target: "Mapear", secs_ago: 5, running: true }],
      subagents: [
        sub("a", true, 4, { last_action: { tool: "Bash", target: "pnpm test", secs_ago: 4, running: true } }),
        sub("b", false, 60),
        sub("c", false, 120),
        sub("d", false, 180),
        sub("e", false, 240),
      ],
    });
    expect(arvore.principal).toEqual({ passo: "Delegando Mapear", resumo: "1 rodando · 4 concluídos" });
    expect(arvore.filhos.map((f) => [f.titulo, f.rodando, f.passo])).toEqual([
      ["Tarefa a", true, "Rodando pnpm test"],
      ["Tarefa b", false, "Concluído há 1 min"],
      ["Tarefa c", false, "Concluído há 2 min"],
      ["Tarefa d", false, "Concluído há 3 min"],
    ]);
    expect(arvore.escondidos).toBe(1);
  });

  it("dado um workflow rodando, então os agentes dele entram na árvore com a fase", () => {
    const arvore = arvoreDaSessao({
      ...base,
      state: "PARADA",
      workflows: [
        {
          id: "wf1",
          phase: "Construção",
          agents_done: 2,
          agents_failed: 0,
          activity_secs_ago: 3,
          agents_running: [
            { agent_id: "x", label: "Teste da 0.3", phase: "Teste", activity_secs_ago: 3, recent_actions: [{ tool: "Edit", target: "a.ts", secs_ago: 3, running: false }], edited_files: [], last_text: "" },
          ],
        },
      ],
    });
    expect(arvore.filhos).toMatchObject([{ tipo: "workflow · Teste", titulo: "Teste da 0.3", rodando: true, passo: "Editou a.ts" }]);
    expect(arvore.principal.resumo).toBe("1 rodando");
  });

  it("dado a sessão esperando você ou parada, então o principal diz o que espera ou a última fala", () => {
    expect(arvoreDaSessao({ ...base, state: "ESPERANDO_VOCE", waiting_for: "uma permissão" }).principal.passo).toBe("Esperando uma permissão");
    expect(arvoreDaSessao({ ...base, state: "PARADA", last_text: "Pronto. Os testes passam." }).principal).toEqual({
      passo: "Pronto. Os testes passam.",
      resumo: "Sem subagentes",
    });
  });
});
