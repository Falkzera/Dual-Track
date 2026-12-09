// A leitura do quadro de construção que o Kanban, o sino e o diagnóstico dividem (RNF-02).

import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
vi.mock("./tauriBridge", () => ({ isTauriEnvironment: () => true }));
import { invoke } from "@tauri-apps/api/core";
import { lerQuadroDeConstrucao, responderPergunta } from "./quadro";

const chamadas = () => vi.mocked(invoke).mock.calls.length;

describe("a leitura do quadro dividida entre as telas", () => {
  beforeEach(() => {
    vi.mocked(invoke).mockReset();
    vi.mocked(invoke).mockImplementation(async () => null);
  });

  it("a leitura recente serve a quem pede de novo", async () => {
    await lerQuadroDeConstrucao("/p/um");
    await lerQuadroDeConstrucao("/p/um");
    expect(chamadas()).toBe(1);
  });

  it("regressão: depois de apontar ou esquecer, a leitura é nova, e não a guardada", async () => {
    await lerQuadroDeConstrucao("/p/dois");
    await lerQuadroDeConstrucao("/p/dois", { nova: true });
    expect(chamadas()).toBe(2);
  });

  it("regressão: a leitura nova espera a que estava em curso e lê de novo depois dela", async () => {
    let solta = () => {};
    vi.mocked(invoke).mockImplementationOnce(() => new Promise((r) => (solta = () => r({ arquivo: "velho" }))));
    const velha = lerQuadroDeConstrucao("/p/tres");
    const nova = lerQuadroDeConstrucao("/p/tres", { nova: true });
    solta();
    expect([await velha, await nova, chamadas()]).toEqual([{ arquivo: "velho" }, null, 2]);
  });

  it("a resposta vai ao Rust com a seção lida, e a leitura seguinte do quadro é nova", async () => {
    await lerQuadroDeConstrucao("/p/quatro");
    await responderPergunta("/p/quatro", "## 09/12/2026 · E1 · Uma\n", "sim", "09/12/2026");
    expect(invoke).toHaveBeenLastCalledWith("answer_question_command", { repoPath: "/p/quatro", secao: "## 09/12/2026 · E1 · Uma\n", resposta: "sim", data: "09/12/2026" });
    await lerQuadroDeConstrucao("/p/quatro");
    expect(chamadas()).toBe(3);
  });
});
