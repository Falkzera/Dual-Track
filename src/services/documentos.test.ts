import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
import { invoke } from "@tauri-apps/api/core";
import { gravarSeNaoMudou } from "./documentos";

const LIDO = { arquivo: "docs/mapa-de-historias.md", texto: "| C08 | o mapa que a tela leu |" };

describe("H8.2 · gravar o mapa só se ele não mudou desde a leitura", () => {
  beforeEach(() => vi.mocked(invoke).mockReset());

  it("o arquivo que mudou desde a leitura não é gravado", async () => {
    vi.mocked(invoke).mockImplementation(async (cmd) => (cmd === "read_markdown_command" ? "| C08 | mudado pelo Claude |" : undefined));
    expect(await gravarSeNaoMudou(LIDO, "o texto novo", "/repo")).toBe(false);
    expect(vi.mocked(invoke).mock.calls.map(([cmd]) => cmd)).toEqual(["read_markdown_command"]);
  });

  it("dado o arquivo igual ao lido, então grava o texto novo", async () => {
    vi.mocked(invoke).mockImplementation(async (cmd) => (cmd === "read_markdown_command" ? LIDO.texto : undefined));
    expect(await gravarSeNaoMudou(LIDO, "o texto novo", "/repo")).toBe(true);
    expect(invoke).toHaveBeenLastCalledWith("write_markdown_command", { relativePath: LIDO.arquivo, content: "o texto novo", repoPath: "/repo" });
  });
});
