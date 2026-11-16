import { describe, expect, it } from "vitest";
import { tomDaLinha } from "./diff";
import { validarOndaLocal } from "./sequenciador";
import { cartoesDaFoto, codigoDoCartao, historiaDoPasso, rotuloDoPasso, trilhasDoQuadro } from "./telemetria";
import type { LiveWorktreeSnapshot } from "../services/tauriBridge";
import type { WaveFeature } from "../types";

function funcionalidade(id: string, effort: 1 | 2 | 3, confidence: WaveFeature["confidence"] = "GREEN"): WaveFeature {
  return {
    id,
    title: id,
    waveNumber: 30,
    effort,
    businessValue: 2,
    uxValue: 2,
    confidence,
    opportunityNodeId: "O3",
    storyCodes: [],
  };
}

describe("o sequenciador no modo navegador", () => {
  it("dado uma onda com 4 funcionalidades e esforço 10, então reprova nas regras 1 e 3, como o Rust", () => {
    const onda = [funcionalidade("a", 3), funcionalidade("b", 3), funcionalidade("c", 2), funcionalidade("d", 2)];
    const r = validarOndaLocal(onda, 5);
    expect(r.is_valid).toBe(false);
    expect(r.rule_max_3_features).toBe(false);
    expect(r.rule_max_effort_5).toBe(false);
    expect(r.violations).toHaveLength(2);
    expect(r.violations[0]).toContain("Regra 1");
  });

  it("dado uma onda dentro das regras, então passa sem violação", () => {
    const r = validarOndaLocal([funcionalidade("a", 2), funcionalidade("b", 3, "YELLOW")]);
    expect(r.is_valid).toBe(true);
    expect(r.violations).toEqual([]);
  });
});

describe("a cor das linhas no visualizador", () => {
  it("dado um item de lista do Markdown no modo código, então a linha não fica vermelha", () => {
    expect(tomDaLinha("- [x] web: `lib/som.ts`", "code", false)).toBeNull();
    expect(tomDaLinha("+ algo", "code", false)).toBeNull();
  });

  it("dado o diff ou um commit, então + é verde e - é vermelho, menos os cabeçalhos", () => {
    expect(tomDaLinha("-const a = 1;", "diff", false)).toBe("del");
    expect(tomDaLinha("+const a = 2;", "code", true)).toBe("add");
    expect(tomDaLinha("--- a/x.ts", "diff", false)).toBeNull();
    expect(tomDaLinha("+++ b/x.ts", "diff", false)).toBeNull();
  });
});

describe("o Kanban a partir da foto da worktree", () => {
  const foto = {
    wave_id: "31",
    worktree_path: "/w",
    branch: "feature/onda-31",
    stories_telemetry: [
      {
        story_id: "31.1",
        title: "A pergunta lida em voz alta",
        card_code: "C93",
        kanban_column: "CODING_GREEN",
        active_step: "31.1-2-construcao",
        active_agent_label: "@Coder-Agent (31.1-2-construcao)",
        scenarios_passed: 0,
        scenarios_total: 1,
        scenarios: [
          { id: "gh-31.1-1", title: "Cenário", given: "a voz ligada", when: "abro", then: "ouço", status: "FAILED", reason: "não existe", tests: [] },
        ],
        tasks: [
          { id: "t-31.1-1", story_id: "31.1", layer: "WEB", title: "lib/voz.ts", checked_in_markdown: false, status: "IN_PROGRESS", primary_file: "apps/web/src/lib/voz.ts", matched_files: [] },
        ],
        touched_files: [],
      },
    ],
  } as unknown as LiveWorktreeSnapshot;

  it("dado uma onda nova no diário, então os cartões são as histórias dela, com coluna e cenários reais", () => {
    const cartoes = cartoesDaFoto(foto)!;
    expect(cartoes).toHaveLength(1);
    expect(cartoes[0].code).toBe("31.1 (C93)");
    expect(cartoes[0].column).toBe("CODING_GREEN");
    expect(cartoes[0].gherkinScenarios[0].status).toBe("FAILED");
    expect(cartoes[0].tasks[0].targetFile).toBe("apps/web/src/lib/voz.ts");
  });

  it("dado uma worktree sem onda, então não inventa cartões", () => {
    expect(cartoesDaFoto({ ...foto, wave_id: "" })).toBeNull();
    expect(cartoesDaFoto(null)).toBeNull();
  });

  it("dado um cartão do backlog que ainda não virou história, então o código não se repete", () => {
    expect(codigoDoCartao({ story_id: "C95", card_code: "C95" })).toBe("C95");
    expect(codigoDoCartao({ story_id: "31.2", card_code: "C95" })).toBe("31.2 (C95)");
    expect(codigoDoCartao({ story_id: "31.3", card_code: "" })).toBe("31.3");
  });

  it("dado o passo que já terminou, então o topo não o mostra como se ainda rodasse", () => {
    expect(rotuloDoPasso("Onda 31", "cenarios", ["cenarios"])).toBe("Onda 31 · cenarios (feito)");
    expect(rotuloDoPasso("Onda 31", "31.1-1-teste", ["cenarios"])).toBe("Onda 31 · 31.1-1-teste");
  });

  it("acha a história do passo em andamento", () => {
    expect(historiaDoPasso("31.2-2-construcao")).toBe("31.2");
    expect(historiaDoPasso("fechamento")).toBeNull();
  });
});

describe("o quadro ao lado do inspetor", () => {
  // A largura do quadro numa janela de 1512 px com a pasta e o inspetor abertos.
  const QUADRO_AO_LADO_DO_INSPETOR = 800;
  const VAO_ENTRE_COLUNAS = 12;

  function larguraMinima(trilhas: string): { colunas: number; total: number } {
    const minimos = [...trilhas.matchAll(/minmax\((\d+)px/g)].map((m) => Number(m[1]));
    const total = minimos.reduce((a, b) => a + b, 0) + VAO_ENTRE_COLUNAS * (minimos.length - 1);
    return { colunas: minimos.length, total };
  }

  it("dado uma onda terminada, com cartões só na coluna Feita, então as seis colunas cabem na tela", () => {
    const { colunas, total } = larguraMinima(trilhasDoQuadro([0, 0, 0, 0, 0, 4]));
    expect(colunas).toBe(6);
    expect(total).toBeLessThanOrEqual(QUADRO_AO_LADO_DO_INSPETOR);
  });

  it("dado duas colunas com cartões, então ainda cabe tudo", () => {
    expect(larguraMinima(trilhasDoQuadro([1, 0, 2, 0, 0, 0])).total).toBeLessThanOrEqual(QUADRO_AO_LADO_DO_INSPETOR);
  });

  it("a coluna com cartão fica mais larga que a vazia", () => {
    const [vazia, cheia] = [...trilhasDoQuadro([0, 3]).matchAll(/minmax\((\d+)px/g)].map((m) => Number(m[1]));
    expect(cheia).toBeGreaterThan(vazia);
  });
});
