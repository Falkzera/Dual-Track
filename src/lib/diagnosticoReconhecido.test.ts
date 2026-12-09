// Onda 15 do mapa de histórias do Dual-Track: os cenários da H15.4, o diagnóstico pelo que
// reconheceu no projeto.

import { describe, expect, it } from "vitest";
import { diagnosticar, pedidoDoDiagnostico, podePedir, rotuloDoPedido, type EntradaDoDiagnostico } from "./diagnostico";
import type { AndamentoDoGit, BranchEmTrabalho } from "../services/andamento";

const branch = (n: number): BranchEmTrabalho => ({
  worktree_path: `/p/projeto-wt/E${n}.1`,
  branch: `feature/e${n}-1-x`,
  codigo: `E${n}.1`,
  titulo: "x",
  commits_fora_da_base: 2,
  arquivos_sem_commit: 0,
  enviado: false,
  na_base: false,
});
const pr = (n: number) => ({ commit: `c${n}`, numero: n, codigo: "", titulo: "pr", segundos_atras: 60 });

function entrada(parcial: Partial<EntradaDoDiagnostico>): EntradaDoDiagnostico {
  return { nome: "app", worktrees: 2, branch: "main", temClaudeMd: true, produto: null, mapa: null, ...parcial };
}
const item = (e: EntradaDoDiagnostico, id: string) => diagnosticar(e).find((i) => i.id === id);

const PRODUTO_DO_METODO = { arquivo: "docs/produto.md", texto: "# P\n\n## Visão\n\nUm app.\n\n## Personas\n\n- Quem usa\n" };
const PRODUTO_NOUTRO_FORMATO = { arquivo: "docs/produto.md", texto: "# P\n\n## 1. O problema\n\nTexto.\n\n## 2. O que entra\n\n- Coisa\n" };
const MAPA_NOUTRO_FORMATO = { arquivo: "docs/mapa-de-historias.md", texto: "# M\n\n## Épicos\n\n- Comprar\n\n## Releases\n\n- R1\n" };
const MAPA_DO_METODO = {
  arquivo: "docs/mapa-de-historias.md",
  texto: "# M\n\n## A revisão das funcionalidades\n\n| Cartão | Atividade |\n|---|---|\n| C01 | Comprar |\n\n## As ondas\n\n| Onda | Cartões |\n|---|---|\n| 1 | C01 |\n",
};

describe("H15.4 · o diagnóstico pelo que reconheceu", () => {
  it("o andamento pelo diário aparece reconhecido", () => {
    const i = item(entrada({ ondas: ["31"], andamento: { base: "main", branches: [], prs: [] } }), "andamento");
    expect([i?.estado, i?.detalhe]).toEqual(["pronto", "pelo diário da onda 31"]);
  });

  it("o andamento pelo git aparece reconhecido", () => {
    const andamento: AndamentoDoGit = { base: "origin/main", branches: [1, 2, 3].map(branch), prs: Array.from({ length: 12 }, (_, n) => pr(n + 1)) };
    const i = item(entrada({ ondas: [], andamento }), "andamento");
    expect([i?.estado, i?.detalhe]).toEqual(["pronto", "pelo git: 3 branches em trabalho, 12 PRs na main"]);
  });

  it("sem diário, sem branch e sem PR, o andamento falta e fica fora do pedido", () => {
    const e = entrada({ ondas: [], andamento: { base: "main", branches: [], prs: [] } });
    expect(item(e, "andamento")?.estado).toBe("falta");
    expect(pedidoDoDiagnostico("app", diagnosticar(e))).not.toContain("Andamento");
  });

  it("o documento noutro formato não é falta", () => {
    const itens = diagnosticar(entrada({ produto: PRODUTO_NOUTRO_FORMATO }));
    const ids = ["produto", "frame-01", "frame-02", "frame-03", "frame-04", "frame-05", "frame-08"];
    expect(ids.map((id) => itens.find((i) => i.id === id)?.estado)).toEqual(ids.map(() => "noutro formato"));
  });

  it("o frame que mistura o produto noutro formato com o mapa do método fica noutro formato e fora do pedido", () => {
    const itens = diagnosticar(entrada({ produto: PRODUTO_NOUTRO_FORMATO, mapa: MAPA_DO_METODO }));
    expect(itens.find((i) => i.id === "frame-06")?.estado).toBe("noutro formato");
    expect(pedidoDoDiagnostico("app", itens)).not.toContain("docs/produto.md com");
  });

  it("o mapa noutro formato não é falta, nem nos cenários, e o pedido não manda escrevê-lo", () => {
    for (const produto of [PRODUTO_DO_METODO, null]) {
      const itens = diagnosticar(entrada({ produto, mapa: MAPA_NOUTRO_FORMATO }));
      expect(itens.find((i) => i.id === "cenarios")?.estado).toBe("noutro formato");
      const pedido = pedidoDoDiagnostico("app", itens);
      expect(pedido).not.toContain("docs/mapa-de-historias.md com");
      expect(pedido).toContain("noutro formato (docs/mapa-de-historias.md)");
    }
  });

  it("no documento do método, a seção que não está lá continua falta", () => {
    const i = item(entrada({ produto: PRODUTO_DO_METODO }), "frame-01");
    expect([i?.estado, i?.detalhe]).toEqual(["falta", "Falta a seção ## Matriz CSD em docs/produto.md."]);
  });

  it("o pedido só pede o que não existe", () => {
    const itens = diagnosticar(entrada({ produto: PRODUTO_NOUTRO_FORMATO, mapa: null }));
    const pedido = pedidoDoDiagnostico("app", itens);
    expect(pedido).toContain("docs/mapa-de-historias.md com");
    expect(pedido).not.toContain("docs/produto.md com");
    expect(pedido).toContain("não reescreva documento que já existe noutro formato (docs/produto.md)");
    expect(itens.filter((i) => i.estado === "falta").map((i) => i.id)).toEqual(expect.arrayContaining(["mapa", "frame-06", "frame-07"]));
  });

  it("os cenários em lista contam", () => {
    const lista = ["- **Dado** a", "- **Quando** b", "- **Então** c"].join("\n");
    const mapa = { arquivo: "docs/mapa-de-historias.md", texto: `# M\n\n### H1.1 · x\n\n${[lista, lista, lista, lista].join("\n\n")}\n` };
    const i = item(entrada({ mapa }), "cenarios");
    expect([i?.estado, i?.detalhe]).toEqual(["reconhecido", "4 cenários em lista; o painel ainda não os mostra nas histórias"]);
  });

  // H17.1: a aba UML mostra a imagem que o projeto gerou; o que fica reconhecido é o diagrama sem imagem.
  it("o diagnóstico diz pronto quando todo diagrama tem imagem", () => {
    const i = item(entrada({ uml: { documentos: 30, pastas: ["docs/uml"], sem_imagem: 0 } }), "uml");
    expect([i?.estado, i?.detalhe]).toEqual(["pronto", "30 documentos em docs/uml"]);
  });

  it("o diagrama sem imagem deixa a UML reconhecida", () => {
    const i = item(entrada({ uml: { documentos: 30, pastas: ["docs/uml"], sem_imagem: 2 } }), "uml");
    expect([i?.estado, i?.detalhe]).toEqual(["reconhecido", "30 documentos em docs/uml; 2 diagramas sem imagem, que o painel ainda não desenha"]);
  });

  it("a UML cortada pelo limite da leitura aparece como pelo menos", () => {
    const i = item(entrada({ uml: { documentos: 3000, pastas: ["docs/uml"], cortada: true, sem_imagem: 1 } }), "uml");
    expect(i?.detalhe).toBe("pelo menos 3000 documentos em docs/uml; 1 diagrama sem imagem, que o painel ainda não desenha");
  });

  it("o andamento pelo diário e pelo git juntos, sem a parte zerada", () => {
    const i = item(entrada({ ondas: ["31"], andamento: { base: "main", branches: [branch(1)], prs: [] } }), "andamento");
    expect([i?.estado, i?.detalhe]).toEqual(["pronto", "pelo diário da onda 31 e pelo git: 1 branch em trabalho"]);
  });

  it("sem main nem master no git, o andamento falta e diz por quê", () => {
    const i = item(entrada({ ondas: [], andamento: { base: "", branches: [], prs: [] } }), "andamento");
    expect([i?.estado, i?.detalhe]).toEqual(["falta", "Sem diário de onda, e o painel não acha a main nem a master no git."]);
  });

  it("o botão e o pedido usam a mesma conta: o que o agente não escreve não faz o botão montar", () => {
    const tudoPronto = diagnosticar(entrada({ ondas: [], andamento: { base: "main", branches: [], prs: [] }, uml: { documentos: 0, pastas: [], sem_imagem: 0 } }));
    const semDocumentos = tudoPronto.map((i) => (["andamento", "uml"].includes(i.id) ? i : { ...i, estado: "pronto" as const, pede: [] }));
    expect(rotuloDoPedido(semDocumentos)).toBe("Pedir ao Claude para conferir");
    expect(pedidoDoDiagnostico("app", semDocumentos)).toContain("O diagnóstico não achou nada faltando");
    expect(rotuloDoPedido(diagnosticar(entrada({ worktrees: 0 })))).toBe("Montar o que falta com o Claude");
  });

  it("o que ainda não foi lido aparece como desconhecido, nunca como pronto nem como falta", () => {
    const e = entrada({});
    expect([item(e, "andamento")?.estado, item(e, "uml")?.estado]).toEqual(["desconhecido", "desconhecido"]);
    const antes = entrada({ lido: false, temClaudeMd: null });
    const desconhecidos = diagnosticar(antes).filter((i) => i.estado === "desconhecido").map((i) => i.id);
    expect(desconhecidos).toEqual(expect.arrayContaining(["claude", "produto", "mapa", "frame-01", "frame-07", "cenarios"]));
    expect(diagnosticar(antes).filter((i) => i.estado === "falta").map((i) => i.id)).toEqual([]);
  });

  it("antes da leitura, o botão não pede nada", () => {
    expect([podePedir(entrada({ lido: false })), podePedir(entrada({ temClaudeMd: null })), podePedir(entrada({}))]).toEqual([false, false, true]);
  });
});
