import { describe, expect, it } from "vitest";
import { diagnosticar, pedidoDoDiagnostico } from "./diagnostico";

const mapa = {
  arquivo: "docs/mapa-de-historias.md",
  texto: "# Mapa\n\n## O story map\n\n| | Jogar |\n|---|---|\n| **Onda 0** | C01 tabuleiro |\n\n### H0.1 · O tabuleiro (C01)\n\n```gherkin\nCenário: abre\n```\n",
};

describe("o diagnóstico do projeto aberto", () => {
  it("dado uma pasta fora do git e sem documentos, então tudo falta e o pedido lista as faltas sem o git", () => {
    const itens = diagnosticar({ nome: "app", worktrees: 0, branch: "", temClaudeMd: false, produto: null, mapa: null, andamento: { base: "", branches: [], prs: [] }, uml: { documentos: 0, pastas: [], sem_imagem: 0 } });
    expect(itens.every((i) => i.estado === "falta")).toBe(true);
    expect(itens.map((i) => i.id)).toEqual(expect.arrayContaining(["git", "claude", "produto", "mapa", "frame-01", "frame-07", "cenarios"]));
    const pedido = pedidoDoDiagnostico("app", itens);
    expect(pedido).toContain("- CLAUDE.md na raiz");
    expect(pedido).toContain("- Mapa de histórias: Falta o docs/mapa-de-historias.md");
    expect(pedido).not.toContain("- Repositório git");
    expect(pedido).toContain("nunca código");
  });

  it("dado um mapa com o story map e cenários, então esses itens passam e o resto continua faltando", () => {
    const itens = diagnosticar({ nome: "app", worktrees: 2, branch: "main", temClaudeMd: true, produto: null, mapa });
    const ok = (id: string) => itens.find((i) => i.id === id)?.estado === "pronto";
    expect([ok("git"), ok("claude"), ok("mapa"), ok("frame-07"), ok("cenarios")]).toEqual([true, true, true, true, true]);
    expect([ok("produto"), ok("frame-01")]).toEqual([false, false]);
    expect(itens.find((i) => i.id === "git")?.detalhe).toBe("2 worktrees, na branch main");
    expect(itens.find((i) => i.id === "cenarios")?.detalhe).toBe("1 bloco de cenários no mapa");
  });

  it("o diagnóstico conta o que está no discovery: a matriz CSD só no docs/discovery.md deixa o item pronto", () => {
    const produto = { arquivo: "docs/produto.md", texto: "## Visão\n\nUm produto.\n" };
    const discovery = { arquivo: "docs/discovery.md", texto: "# Discovery\n\n## Matriz CSD\n\n| # | Certeza | Evidência |\n|---|---|---|\n| C1 | Uma certeza | Uma conversa |\n" };
    const itens = diagnosticar({ nome: "app", worktrees: 1, branch: "main", temClaudeMd: true, produto, mapa, discovery });
    expect(itens.find((i) => i.id === "frame-01")).toMatchObject({ estado: "pronto", detalhe: "docs/discovery.md › ## Matriz CSD" });
  });

  it("a seção achada sem nada que o quadro leia não fica pronta no diagnóstico", () => {
    const produto = { arquivo: "docs/produto.md", texto: "## Visão\n\nUm produto.\n\n## Matriz CSD\n\n## Métricas\n\n- uma métrica\n" };
    const itens = diagnosticar({ nome: "app", worktrees: 1, branch: "main", temClaudeMd: true, produto, mapa, discovery: null });
    expect(itens.find((i) => i.id === "frame-01")).toMatchObject({ estado: "falta", detalhe: "A seção ## Matriz CSD em docs/produto.md está vazia ou noutro formato." });
    const funcionalidades = { arquivo: "docs/produto.md", texto: "## Visão\n\nUm produto.\n\n## Funcionalidades\n\n- uma lista, sem tabela\n" };
    const comOndas = { arquivo: "docs/mapa-de-historias.md", texto: "## As ondas\n\n| Onda | O que entrega |\n|---|---|\n| 1 | o lembrete |\n" };
    const itens06 = diagnosticar({ nome: "app", worktrees: 1, branch: "main", temClaudeMd: true, produto: funcionalidades, mapa: comOndas, discovery: null });
    expect(itens06.find((i) => i.id === "frame-06")?.detalhe).toContain("A seção ## Funcionalidades em docs/produto.md está vazia ou noutro formato.");
  });
});
