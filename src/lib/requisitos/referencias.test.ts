import { describe, expect, it } from "vitest";
import { acharReferencia, documentosDasReferencias, indiceDeReferencias, pedacosComReferencias, referenciasDoTexto } from "./referencias";

// Fictício, no formato real do produto, do mapa e de um ADR.
const PRODUTO = {
  arquivo: "docs/produto.md",
  texto: `# O produto

## Briefing (hipótese do dono, kickoff)

| Pergunta | Hoje |
|---|---|
| Contexto | Treino de xadrez no estilo arcade |

## As conversas com E1 (o dono)

- **F1b** "Por isso gostaria de um aplicativo, onde eu escolho a abertura, e jogo."
- **F19** "sons de atari para captura de peças"

## Árvore de oportunidades

| | Oportunidade | Achados |
|---|---|---|
| O3 | Treinar abertura precisa dar vontade de voltar | A4 |
`,
};

const MAPA = {
  arquivo: "docs/mapa-de-historias.md",
  texto: `# O mapa

## A revisão das funcionalidades

| Cartão | Atividade | O que é | Origem |
|---|---|---|---|
| C09 | Jogar | O som Atari | O3, F19 |

## Onda 0

### H0.1 · O app no ar (C01) · trilha crítica

Como dono, quero abrir o app.
`,
};

const ADR = { arquivo: "docs/adr/0002-stack.md", texto: "# ADR-0002 · A stack da R1\n\nReact e TypeScript num pacote só.\n" };

describe("o índice das referências dos documentos", () => {
  const indice = indiceDeReferencias([PRODUTO, MAPA, ADR]);

  it("dado a fala em negrito, então F1b aponta para a fala inteira, com o arquivo e a linha", () => {
    const [f1b] = acharReferencia(indice, "F1b");
    expect(f1b).toMatchObject({ id: "F1b", arquivo: "docs/produto.md", linha: 11, secao: "As conversas com E1 (o dono)" });
    expect(f1b.trecho).toContain("gostaria de um aplicativo");
  });

  it("dado a linha de tabela com o rótulo na frente, então O3 traz o texto e as outras colunas", () => {
    const [o3] = acharReferencia(indice, "O3");
    expect(o3.trecho).toBe("Treinar abertura precisa dar vontade de voltar\nAchados: A4");
    expect(o3.linha).toBe(18);
    expect(acharReferencia(indice, "C09")[0].trecho).toContain("O som Atari");
  });

  it("dado o título com o id na frente, então H0.1 e ADR-0002 apontam para a seção e o arquivo", () => {
    const [h] = acharReferencia(indice, "H0.1");
    expect(h).toMatchObject({ arquivo: "docs/mapa-de-historias.md", linha: 11 });
    expect(h.trecho).toContain("Como dono, quero abrir o app.");
    expect(acharReferencia(indice, "ADR-0002")[0]).toMatchObject({ arquivo: "docs/adr/0002-stack.md", linha: 1 });
  });

  it("dado um nome em vez de id, então Briefing acha a seção pelo começo do título", () => {
    const [b] = acharReferencia(indice, "Briefing");
    expect(b).toMatchObject({ secao: "Briefing (hipótese do dono, kickoff)", linha: 3 });
    expect(b.trecho).toBe("Contexto: Treino de xadrez no estilo arcade");
  });

  it("dado o que não está escrito, então não inventa", () => {
    expect(acharReferencia(indice, "F99")).toEqual([]);
    expect(acharReferencia(indice, "Kickoff")).toEqual([]);
  });
});

describe("as referências de um texto", () => {
  it("dado a fonte ou a origem, então separa cada referência", () => {
    expect(referenciasDoTexto("Briefing; F1b")).toEqual(["Briefing", "F1b"]);
    expect(referenciasDoTexto("O3, F19")).toEqual(["O3", "F19"]);
    expect(referenciasDoTexto("PR4, F8 · RNF-03, ADR-0002")).toEqual(["PR4", "F8", "RNF-03", "ADR-0002"]);
    expect(referenciasDoTexto("Média (F1, F1b, F9)")).toEqual(["F1", "F1b", "F9"]);
  });

  it("dado um texto corrido, então só os ids e os nomes que existem viram referência", () => {
    const indice = indiceDeReferencias([PRODUTO]);
    expect(pedacosComReferencias("Fonte: Briefing; F1b", indice)).toEqual([
      { texto: "Fonte: " },
      { texto: "Briefing", ref: "Briefing" },
      { texto: "; " },
      { texto: "F1b", ref: "F1b" },
    ]);
    expect(pedacosComReferencias("Estado: Respondida (F7)", indice)).toEqual([
      { texto: "Estado: Respondida (" },
      { texto: "F7", ref: "F7" },
      { texto: ")" },
    ]);
  });
});

// Onda 8 do mapa de histórias do Dual-Track: os cenários da H8.1. A aba Código abre o arquivo e
// a linha que a definição traz; a tela só oferece abrir o que foi achado.
describe("H8.1 · abrir o documento na linha da referência", () => {
  const indice = indiceDeReferencias([PRODUTO, MAPA, ADR]);

  it("a referência abre o documento na linha do trecho", () => {
    expect(acharReferencia(indice, "F19").map(({ arquivo, linha }) => ({ arquivo, linha }))).toEqual([{ arquivo: "docs/produto.md", linha: 12 }]);
  });

  it("a referência de um ADR abre o arquivo do ADR", () => {
    expect(acharReferencia(indice, "ADR-0002").map(({ arquivo, linha }) => ({ arquivo, linha }))).toEqual([{ arquivo: "docs/adr/0002-stack.md", linha: 1 }]);
  });

  it("a referência que não se acha não abre nada", () => {
    expect(acharReferencia(indice, "X99")).toEqual([]);
  });
});

describe("as referências do discovery", () => {
  it("a referência definida no discovery é achada: os documentos do índice incluem o discovery", () => {
    const discovery = { arquivo: "docs/discovery.md", texto: "## Matriz CSD\n\n| # | Certeza | Evidência |\n|---|---|---|\n| C1 | Uma certeza | Uma conversa |\n" };
    const docs = documentosDasReferencias({ produto: null, mapa: null, discovery, adrs: [] });
    expect(acharReferencia(indiceDeReferencias(docs), "C1").map((d) => d.arquivo)).toEqual(["docs/discovery.md"]);
  });
});
