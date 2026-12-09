// Onda 17 do mapa de histórias do Dual-Track: os cenários da H17.1, a UML na tela (UC25). O tipo,
// o estado, a versão e o título de cada documento, os grupos e o quadro de validação.

import { describe, expect, it } from "vitest";
import { documentoNaTela, gruposDaUml, quadroDeValidacao, type DocumentoNaTela } from "./documentos";

const MERMAID = (corpo: string) => "```mermaid\n" + corpo + "\n```\n";
const cabecalho = (estado: string, versao = "0.2") => `> **Estado:** ${estado} · **Versão:** ${versao} · **Data:** 09/12/2026 · **Origem:** a entrevista\n\n`;

function doc(caminho: string, texto: string, imagens: string[] = []): DocumentoNaTela {
  return documentoNaTela({ caminho, texto, imagens });
}

const UML = [
  doc("docs/uml/casos-de-uso/diagrama-pedidos.md", cabecalho("validado pelo dono em 07/12/2026", "0.5") + "# Diagrama de casos de uso · Pedidos\n\n" + MERMAID('flowchart LR\n  c["«ator»<br/>Cliente"]'), ["docs/uml/imagens/diagrama-pedidos.png"]),
  doc("docs/uml/casos-de-uso/diagrama-entrega.md", cabecalho("em validação na versão 0.3. A 0.2 foi validada") + "# Diagrama · Entrega\n\n" + MERMAID('flowchart LR\n  e["«ator»<br/>Entregador"]')),
  doc("docs/uml/casos-de-uso/UC01-abrir-o-pedido.md", cabecalho("rascunho") + "# UC01 · Abrir o pedido\n\n| **Sequência Típica de Eventos** | |\n"),
  doc("docs/uml/casos-de-uso/UC02-pagar.md", cabecalho("em validação") + "# UC02 · Pagar\n\n- **Sequência Típica de Eventos (Fluxo Básico):**\n"),
  doc("docs/uml/casos-de-uso/UC03-entregar.md", cabecalho("validado") + "# UC03 · Entregar\n\nSequência típica de eventos\n"),
  doc("docs/uml/classes.md", cabecalho("em validação") + "# Diagrama de classes\n\n" + MERMAID("classDiagram\n  class Pedido") + MERMAID("classDiagram\n  class Item")),
  doc("docs/uml/objetos.md", cabecalho("em validação") + "# Diagrama de objetos\n\n" + MERMAID("classDiagram\n  class pedido1")),
  doc("docs/uml/sequencia/UC01-abrir-o-pedido.md", cabecalho("validado") + "# Sequência · UC01\n\n" + MERMAID("sequenceDiagram\n  Cliente->>App: abre")),
  doc("docs/uml/sequencia/UC02-pagar.md", "# Pagar, passo a passo\n\n" + MERMAID("sequenceDiagram\n  Cliente->>App: paga")),
];

describe("H17.1 · a UML na tela", () => {
  it("cada documento tem o tipo, o estado, a versão e o título", () => {
    expect(UML.map((d) => [d.tipo, d.estado, d.versao, d.titulo])).toEqual([
      ["casos de uso", "validado", "0.5", "Diagrama de casos de uso · Pedidos"],
      ["casos de uso", "em validação", "0.2", "Diagrama · Entrega"],
      ["ficha", "rascunho", "0.2", "UC01 · Abrir o pedido"],
      ["ficha", "em validação", "0.2", "UC02 · Pagar"],
      ["ficha", "validado", "0.2", "UC03 · Entregar"],
      ["classes", "em validação", "0.2", "Diagrama de classes"],
      ["objetos", "em validação", "0.2", "Diagrama de objetos"],
      ["sequência", "validado", "0.2", "Sequência · UC01"],
      ["sequência", "sem estado", "", "Pagar, passo a passo"],
    ]);
  });

  it("a UML aparece por tipo, na ordem dos grupos", () => {
    expect(gruposDaUml(UML).map((g) => [g.rotulo, g.documentos.length])).toEqual([
      ["Casos de uso", 2],
      ["Fichas", 3],
      ["Classes", 1],
      ["Objetos", 1],
      ["Sequência", 2],
    ]);
  });

  it("o topo diz quantos estão validados, em validação e em rascunho", () => {
    expect(quadroDeValidacao(UML)).toEqual({ validado: 3, "em validação": 4, rascunho: 1, outro: 0, "sem estado": 1 });
  });

  it("o documento sem linha de estado fica sem estado, nunca validado", () => {
    const d = doc("docs/uml/x.md", "# Diagrama\n\nEste diagrama foi validado.\n\n" + MERMAID("flowchart LR\n  a --> b"));
    expect([d.estado, d.estadoTexto]).toEqual(["sem estado", ""]);
  });

  it("o estado misto, com uma parte ainda em validação, fica em validação, nunca validado", () => {
    const estados = [
      "situações 1 a 3 validadas pelo dono em 07/12/2026 (versão 0.3); situação 4 (versão 0.4) em validação",
      "validado pelo dono em 07/12/2026; a seção nova (versão 0.7) está em validação",
    ].map((e) => doc("docs/uml/x.md", cabecalho(e) + "# X\n\n" + MERMAID("flowchart LR\n  a --> b")).estado);
    expect(estados).toEqual(["em validação", "em validação"]);
  });

  it("o estado que o painel não reconhece aparece como outro, com o texto dele", () => {
    const d = doc("docs/uml/x.md", cabecalho("aprovado na reunião") + "# X\n\n" + MERMAID("flowchart LR\n  a --> b"));
    expect([d.estado, d.estadoTexto]).toEqual(["outro", "aprovado na reunião"]);
  });

  it("o Mermaid de cada bloco fica guardado, e o título vem do arquivo quando falta o #", () => {
    const d = doc("docs/arquitetura/contexto.md", MERMAID("C4Context\n  title Sistema") + MERMAID("erDiagram\n  PEDIDO ||--o{ ITEM : tem"));
    expect([d.tipo, d.titulo, d.mermaid]).toEqual(["arquitetura", "contexto", ["C4Context\n  title Sistema", "erDiagram\n  PEDIDO ||--o{ ITEM : tem"]]);
  });
});
