// A ficha legível (H17.1, UC25): o Markdown dos documentos da UML em blocos e pedaços, sem
// biblioteca, para a tela montar sem HTML de fora.

import { describe, expect, it } from "vitest";
import { blocosDoMarkdown, caminhoDoLink, pedacosDaLinha } from "./markdown";

const FICHA = `> **Estado:** em validação · **Versão:** 0.2

# UC01 · Abrir o pedido

- **Ator:** Cliente
- **Prioridade:** Essencial

| Ação do ator | Resposta do sistema |
|---|---|
| 1. O cliente abre o app. | 2. O sistema mostra os pedidos. |
| | 3. O sistema guarda \\| o pedido. |

**1a. O cliente não tem pedido:**
1. O sistema mostra a lista vazia.
2. O caso termina.

\`\`\`mermaid
flowchart LR
  a --> b
\`\`\`

---
`;

describe("o Markdown da ficha em blocos", () => {
  it("separa a citação, os títulos, as listas, as tabelas, os parágrafos, o código e a régua", () => {
    expect(blocosDoMarkdown(FICHA)).toEqual([
      { tipo: "citacao", texto: "**Estado:** em validação · **Versão:** 0.2" },
      { tipo: "titulo", nivel: 1, texto: "UC01 · Abrir o pedido" },
      { tipo: "lista", ordenada: false, itens: ["**Ator:** Cliente", "**Prioridade:** Essencial"] },
      {
        tipo: "tabela",
        cabecalho: ["Ação do ator", "Resposta do sistema"],
        linhas: [
          ["1. O cliente abre o app.", "2. O sistema mostra os pedidos."],
          ["", "3. O sistema guarda | o pedido."],
        ],
      },
      { tipo: "paragrafo", texto: "**1a. O cliente não tem pedido:**" },
      { tipo: "lista", ordenada: true, itens: ["O sistema mostra a lista vazia.", "O caso termina."] },
      { tipo: "codigo", linguagem: "mermaid", texto: "flowchart LR\n  a --> b" },
      { tipo: "regua" },
    ]);
  });

  it("os parágrafos de várias linhas ficam juntos", () => {
    expect(blocosDoMarkdown("Uma linha\ne outra.\n\nOutro parágrafo.")).toEqual([
      { tipo: "paragrafo", texto: "Uma linha e outra." },
      { tipo: "paragrafo", texto: "Outro parágrafo." },
    ]);
  });
});

describe("os pedaços de uma linha", () => {
  it("separa o negrito, o código, o link e a imagem do texto", () => {
    expect(pedacosDaLinha("O **ator** abre `docs/x.md`, ver [UC02](UC02-pagar.md) e ![a imagem](../imagens/a.png).")).toEqual([
      { tipo: "texto", texto: "O " },
      { tipo: "negrito", texto: "ator" },
      { tipo: "texto", texto: " abre " },
      { tipo: "codigo", texto: "docs/x.md" },
      { tipo: "texto", texto: ", ver " },
      { tipo: "link", texto: "UC02", alvo: "UC02-pagar.md" },
      { tipo: "texto", texto: " e " },
      { tipo: "link", texto: "a imagem", alvo: "../imagens/a.png" },
      { tipo: "texto", texto: "." },
    ]);
  });

  it("a quebra de linha do HTML vira espaço e o texto sem marca fica inteiro", () => {
    expect(pedacosDaLinha("«ator»<br/>Cliente")).toEqual([{ tipo: "texto", texto: "«ator» Cliente" }]);
  });
});

describe("o link de um documento", () => {
  it("vira o caminho a partir da raiz, sem sair dela e sem a internet", () => {
    const doc = "docs/uml/casos-de-uso/diagrama-pedidos.md";
    expect(
      ["../imagens/a.png", "UC02-pagar.md#passo-3", "/docs/produto.md", "../../../../fora.md", "https://exemplo.com/x", "./sub/b%20c.md"].map((alvo) => caminhoDoLink(doc, alvo)),
    ).toEqual(["docs/uml/imagens/a.png", "docs/uml/casos-de-uso/UC02-pagar.md", "docs/produto.md", null, null, "docs/uml/casos-de-uso/sub/b c.md"]);
  });
});
