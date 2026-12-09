import { describe, expect, it } from "vitest";
import { escolherPelaPessoa, ondaNoutraPasta, pastaInicial, primeiraLeitura } from "./pastas";
import type { WorktreeEntry } from "../services/tauriBridge";

function pasta(path: string, onda = "", idade: number | null = null, extra: Partial<WorktreeEntry> = {}): WorktreeEntry {
  return {
    path,
    name: path.split("/").pop() ?? path,
    branch: "",
    head: "",
    wave_id: onda,
    diary_updated_secs_ago: idade,
    suggested: false,
    repo_name: "questoes",
    ...extra,
  };
}

describe("a pasta da primeira leitura", () => {
  const main = pasta("/q");
  const c55 = pasta("/q-c55", "9", 30, { suggested: true });

  it("dado a pasta guardada sem onda e outra worktree com onda, então abre na da onda", () => {
    expect(pastaInicial([main, c55], "/q")).toBe("/q-c55");
  });

  it("dado a pasta guardada com onda, então a escolha da pessoa vale", () => {
    const antiga = pasta("/q-antiga", "8", 9000);
    expect(pastaInicial([antiga, c55], "/q-antiga")).toBe("/q-antiga");
  });

  it("dado nenhuma pasta com onda, então fica a guardada", () => {
    expect(pastaInicial([main, pasta("/q-b", "", null, { suggested: true })], "/q")).toBe("/q");
  });

  it("dado a pasta guardada que sumiu, então abre na sugerida", () => {
    expect(pastaInicial([main, c55], "/apagada")).toBe("/q-c55");
  });
});

describe("a onda andando noutra pasta", () => {
  it("dado a pasta lida parada e a c55 com diário mexido há 30 s, então oferece a c55", () => {
    expect(ondaNoutraPasta([pasta("/q"), pasta("/q-c55", "9", 30)], "/q")?.path).toBe("/q-c55");
  });

  it("dado a pasta lida com a onda mais recente, então não oferece nada", () => {
    expect(ondaNoutraPasta([pasta("/q", "10", 5), pasta("/q-c55", "9", 30)], "/q")).toBeNull();
  });

  it("dado um diário parado há mais de 15 minutos, então não oferece", () => {
    expect(ondaNoutraPasta([pasta("/q"), pasta("/q-c55", "9", 3600)], "/q")).toBeNull();
  });

  it("dado a onda andando noutro repositório, então não oferece", () => {
    expect(ondaNoutraPasta([pasta("/q"), pasta("/outro", "2", 10, { repo_name: "outro" })], "/q")).toBeNull();
  });
});

// Onda 15 do mapa, H15.3: a pasta escolhida sozinha pelo painel não conta como escolha da pessoa.
describe("a escolha guardada", () => {
  function guarda(inicial: Record<string, string> = {}) {
    const itens = new Map(Object.entries(inicial));
    return { getItem: (k: string) => itens.get(k) ?? null, setItem: (k: string, v: string) => void itens.set(k, v), itens };
  }
  const principal = pasta("/p/projeto");
  const emDia = pasta("/p/projeto-wt/E7.2", "", null, { suggested: true });

  it("dado a principal guardada por uma abertura anterior, sem escolha da pessoa, então abre na sugerida e não guarda nada", () => {
    const g = guarda({ "dt-worktree": "/p/projeto" });
    expect(primeiraLeitura([principal, emDia], g)).toBe("/p/projeto-wt/E7.2");
    expect([...g.itens.keys()]).toEqual(["dt-worktree"]);
  });

  it("dado a pasta escolhida pela pessoa, então ela vale na próxima abertura", () => {
    const g = guarda();
    escolherPelaPessoa(g, "/p/projeto");
    expect(primeiraLeitura([principal, emDia], g)).toBe("/p/projeto");
  });

  it("sem armazenamento no aparelho, então abre na sugerida", () => {
    expect(primeiraLeitura([principal, emDia], null)).toBe("/p/projeto-wt/E7.2");
  });
});
