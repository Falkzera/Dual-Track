import { describe, expect, it } from "vitest";
import { cartoesDoProjeto, filaDoMapa } from "./kanbanDoProjeto";
import type { LiveWorktreeSnapshot } from "../services/tauriBridge";
import type { KanbanColumnId } from "../types";

const MAPA = `## As ondas por tema

### Tema · Operação e dados
- **Onda 39 · O site no ar e os dados em ordem** (agora): C37 Aviso quando o site cai; C84 Registro dos dados e roteiro de incidente
- **Onda 57 · As quedas silenciosas** (em seguida): C117 O health que confere o banco

### Tema · Voltar todo dia
- **Onda 40 · Revisar o erro e o lembrete** (em seguida): C21 Revisar o que errei; C23 Lembrete no celular
- **Onda 53 · Os concursos abertos** (depois): C45 Concursos abertos da carreira
- **— · Espera um teste num aparelho** (espera um teste): C98 Responder pela voz
`;

function foto(pasta: string, onda: string, historias: [string, string, KanbanColumnId][]): LiveWorktreeSnapshot {
  return {
    wave_id: onda,
    worktree_path: pasta,
    branch: "b",
    stories_telemetry: historias.map(([story_id, card_code, kanban_column]) => ({
      story_id,
      card_code,
      title: `História ${story_id}`,
      kanban_column,
      active_agent_label: "",
      scenarios: [],
      tasks: [],
    })),
  } as unknown as LiveWorktreeSnapshot;
}

describe("o Kanban do projeto", () => {
  it("dado o mapa por temas, então a fila tem as ondas de agora e de em seguida, a de agora primeiro, com os cartões de cada uma", () => {
    const fila = filaDoMapa(MAPA);
    expect(fila.map((o) => [o.numero, o.quando])).toEqual([
      [39, "agora"],
      [40, "em seguida"],
      [57, "em seguida"],
    ]);
    expect(fila[0].cartoes).toEqual([
      { codigo: "C37", titulo: "Aviso quando o site cai" },
      { codigo: "C84", titulo: "Registro dos dados e roteiro de incidente" },
    ]);
  });

  it("dado uma onda feita na pasta principal e outra andando numa worktree, então o quadro tem as duas e a fila do mapa, sem repetir o cartão que já virou história", () => {
    const fotos = [
      foto("/r", "9", [["9.1", "C55", "DONE"]]),
      foto("/r/.claude/worktrees/continuo", "39", [["39.1", "C37", "CODING_GREEN"]]),
    ];
    const cartoes = cartoesDoProjeto(fotos, filaDoMapa(MAPA));
    expect(cartoes.map((c) => [c.code, c.column])).toEqual([
      ["9.1 (C55)", "DONE"],
      ["39.1 (C37)", "CODING_GREEN"],
      ["C84", "BACKLOG"],
      ["C21", "BACKLOG"],
      ["C23", "BACKLOG"],
      ["C117", "BACKLOG"],
    ]);
    expect(cartoes[1].worktreePath).toBe("/r/.claude/worktrees/continuo");
    expect(cartoes[2]).toMatchObject({ waveNumber: 39, worktreePath: "", activeAgent: "agora" });
  });

  it("dado o mapa com as ondas numa tabela, então a fila tem os cartões das ondas que não estão feitas, com o título da revisão", () => {
    const mapa = `## A revisão das funcionalidades

| Cartão | Atividade | O que é | E | $ | ♥ | Confiança | Onda |
|---|---|---|---|---|---|---|---|
| C04 | Jogar | Treinar a linha. Escolher a abertura | EE | $$$ | ♥♥♥ | verde | 1 |

## As ondas

| Onda | Cartões | E | $ | ♥ | Confiança | Estado |
|---|---|---|---|---|---|---|
| 0 · No ar | C01, C02 | 5 | 6 | 6 | verdes | feita (#3) |
| 1 · Treinar a linha | C04, C05 | 4 | 7 | 9 | verdes | cenários escritos |
`;
    expect(filaDoMapa(mapa)).toEqual([
      {
        numero: 1,
        titulo: "Treinar a linha",
        quando: "cenários escritos",
        cartoes: [
          { codigo: "C04", titulo: "Treinar a linha" },
          { codigo: "C05", titulo: "C05" },
        ],
      },
    ]);
  });

  it("dado a mesma história em duas worktrees, então fica a mais adiantada", () => {
    const fotos = [foto("/r", "39", [["39.1", "C37", "BACKLOG"]]), foto("/r/w", "39", [["39.1", "C37", "QA_REVIEW"]])];
    expect(cartoesDoProjeto(fotos, []).map((c) => [c.code, c.column, c.worktreePath])).toEqual([["39.1 (C37)", "QA_REVIEW", "/r/w"]]);
  });
});
