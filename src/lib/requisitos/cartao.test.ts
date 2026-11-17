import { describe, expect, it } from "vitest";
import { apagarCartao, citacoesDoCartao, contaDaOnda, criarCartao, detalheDoCartao, editarCartao } from "./cartao";
import { revisaoDoMapa } from "./quadro";

// Fictício, no formato real do mapa de histórias (revisão, ondas, story map e histórias).
const TEXTO = `# O mapa

## A revisão das funcionalidades

| Cartão | Atividade | O que é | Origem | E | $ | ♥ | Confiança | Onda |
|---|---|---|---|---|---|---|---|---|
| C07 | Por baixo | As linhas até o fim da teoria | O1, F26 | \`EE\` | \`$$\` | \`♥♥♥\` | amarela, a regra precisa de teste | 2 |
| C08 | Fechar | O fim da rodada. Os acertos e o maior combo | O1, PR2 | \`EE\` | \`$$\` | \`♥♥♥\` | verde | 2 |
| C09 | Jogar | O som Atari. Lance, captura, xeque, erro e degrau em 8 bits | O3, F19 | \`E\` | \`$\` | \`♥♥\` | verde | 2 |
| C13 | Preparar | O tempo por lance | O3, F20 | \`E\` | \`$\` | \`♥♥\` | verde | 4 |
| C21 | Preparar | A conta | R2 | \`EE\` | \`$$\` | \`♥♥\` | amarela | R2 |

## As ondas

| Onda | Cartões | E | $ | ♥ | Confiança | Estado |
|---|---|---|---|---|---|---|
| 2 · A teoria até o fim | C07, C08, C09 | 5 | 5 | 8 | 1 amarela | só os cartões |
| 4 · Escapar e o tempo | C13 | 1 | 1 | 2 | verdes | só os cartões |

## O story map

| | Preparar | Jogar | Fechar a rodada | Por baixo |
|---|---|---|---|---|
| **Tarefas** | escolher o tempo | jogar | ver os acertos | catálogo |
| **Onda 2** | | C09 som | C08 fim da rodada | C07 linhas até o fim |
| **Onda 4** | C13 tempo | | | |

## Onda 0 · No ar

### H0.3 · O tabuleiro que manda (C03) · trilha leve

Como quem treina, quero o tabuleiro grande.

Fora do escopo: som (C09), a chama (C06).

## Onda 2 · A teoria até o fim

### H2.1 · O som Atari (C09) · trilha leve

Como quem treina, quero ouvir cada lance em 8 bits, para sentir o arcade.

- Origem: O3, F19

\`\`\`gherkin
Cenário: a captura tem som próprio
  Dado uma partida aberta
  Quando a pessoa captura uma peça
  Então toca o som da captura
\`\`\`

Fora do escopo: música de fundo.
`;

const MAPA = { arquivo: "docs/mapa-de-historias.md", texto: TEXTO };

describe("o detalhe de um cartão do story map", () => {
  it("dado o C09, então traz o texto inteiro, a origem, a onda com o estado, a história com os cenários e onde ele é citado", () => {
    const d = detalheDoCartao(MAPA, "C09");
    expect(d?.cartao).toMatchObject({ oQueE: "O som Atari. Lance, captura, xeque, erro e degrau em 8 bits", origem: "O3, F19", atividade: "Jogar" });
    expect(d?.onda).toEqual({ rotulo: "2 · A teoria até o fim", estado: "só os cartões" });
    expect(d?.historias).toHaveLength(1);
    expect(d?.historias[0]).toMatchObject({
      id: "H2.1",
      titulo: "O som Atari",
      trilha: "trilha leve",
      comoQuero: "Como quem treina, quero ouvir cada lance em 8 bits, para sentir o arcade.",
      origem: "O3, F19",
      foraDoEscopo: "música de fundo.",
    });
    expect(d?.historias[0].cenarios).toContain("Cenário: a captura tem som próprio");
    expect(d?.citadoEm).toEqual([{ onde: "H0.3", texto: "som (C09), a chama (C06).", linha: 34 }]);
  });

  it("dado o cartão que não está na revisão, então não há detalhe", () => {
    expect(detalheDoCartao(MAPA, "C99")).toBeNull();
    expect(detalheDoCartao(null, "C09")).toBeNull();
  });
});

describe("editar um cartão regrava o mapa", () => {
  const edicao = {
    oQueE: "O som Atari. Lance e captura em 8 bits",
    atividade: "Preparar",
    onda: "4",
    esforco: "EE",
    valor: "$$",
    amor: "♥♥♥",
    confianca: "amarela, falta escolher os timbres",
  };

  it("dado a mudança de esforço, valor, onda e atividade, então a linha da revisão, o story map e as duas ondas mudam, e o resto não", () => {
    const { texto, avisos } = editarCartao(TEXTO, "C09", edicao);
    expect(avisos).toEqual([]);
    const antes = TEXTO.split("\n");
    const depois = texto.split("\n");
    expect(depois).toHaveLength(antes.length);
    const mudaram = antes.flatMap((l, i) => (l === depois[i] ? [] : [i]));
    expect(mudaram.map((i) => depois[i])).toEqual([
      "| C09 | Preparar | O som Atari. Lance e captura em 8 bits | O3, F19 | `EE` | `$$` | `♥♥♥` | amarela, falta escolher os timbres | 4 |",
      "| 2 · A teoria até o fim | C07, C08 | 4 | 4 | 6 | 1 amarela | só os cartões |",
      "| 4 · Escapar e o tempo | C09, C13 | 3 | 3 | 5 | 1 amarela | só os cartões |",
      "| **Onda 2** | | | C08 fim da rodada | C07 linhas até o fim |",
      "| **Onda 4** | C13 tempo · C09 som | | | |",
    ]);
    expect(revisaoDoMapa({ arquivo: "m", texto }).get("C09")).toMatchObject({ esforco: "EE", cor: "amarelo", onda: "4" });
  });

  it("dado só a confiança mudada, então mudam só a linha do cartão e a confiança da onda", () => {
    const { texto } = editarCartao(TEXTO, "C08", { ...edicao, oQueE: "O fim da rodada. Os acertos e o maior combo", atividade: "Fechar", onda: "2", esforco: "EE", valor: "$$", amor: "♥♥♥", confianca: "vermelha" });
    const mudaram = texto.split("\n").filter((l, i) => l !== TEXTO.split("\n")[i]);
    expect(mudaram).toEqual([
      "| C08 | Fechar | O fim da rodada. Os acertos e o maior combo | O1, PR2 | `EE` | `$$` | `♥♥♥` | vermelha | 2 |",
      "| 2 · A teoria até o fim | C07, C08, C09 | 5 | 5 | 8 | 1 amarela e 1 vermelha | só os cartões |",
    ]);
  });

  it("dado a onda sem linha no story map, então avisa e não tira o cartão do lugar", () => {
    const { texto, avisos } = editarCartao(TEXTO, "C09", { ...edicao, onda: "R2" });
    expect(avisos[0]).toContain("R2");
    expect(texto).toContain("| **Onda 2** | | C09 som |");
  });

  it("dado uma barra vertical no texto, então ela não quebra a tabela", () => {
    const { texto } = editarCartao(TEXTO, "C09", { ...edicao, oQueE: "som | música" });
    expect(texto).toContain("| som / música |");
  });
});

describe("a conta da onda pelas regras do sequenciador", () => {
  it("dado a onda que passa do limite, então diz cada regra quebrada", () => {
    const revisao = [...revisaoDoMapa(MAPA).values()];
    expect(contaDaOnda(revisao, "2")).toMatchObject({ cartoes: ["C07", "C08", "C09"], esforco: 5, valor: 5, amor: 8, problemas: [] });
    const pesada = revisao.map((c) => (c.codigo === "C09" ? { ...c, esforco: "EEE", cor: "vermelho" as const } : c));
    expect(contaDaOnda([...pesada, { ...revisao[3], codigo: "C14", onda: "2", cor: "vermelho" as const }], "2").problemas).toEqual([
      "4 cartões, o limite é 3",
      "esforço 8, o limite é 5",
      "2 vermelhos, o máximo é 1",
      "3 amarelos ou vermelhos juntos",
    ]);
  });
});

// Onda 8 do mapa de histórias do Dual-Track: os cenários das histórias H8.2 e H8.3.

/** As linhas que mudaram, saíram ou entraram, comparando o texto antes e depois. */
function diferenca(antes: string, depois: string) {
  const [a, d] = [antes.split("\n"), depois.split("\n")];
  return { sairam: a.filter((l) => !d.includes(l)), entraram: d.filter((l) => !a.includes(l)) };
}

describe("H8.3 · a confiança da onda refeita", () => {
  const comoEsta = (codigo: string) => {
    const c = revisaoDoMapa(MAPA).get(codigo)!;
    return { oQueE: c.oQueE, atividade: c.atividade, onda: c.onda, esforco: c.esforco, valor: c.valor, amor: c.amor, confianca: c.confianca };
  };

  it("um cartão amarelo muda a confiança da onda", () => {
    const { texto } = editarCartao(TEXTO, "C13", { ...comoEsta("C13"), confianca: "amarela" });
    expect(texto).toContain("| 4 · Escapar e o tempo | C13 | 1 | 1 | 2 | 1 amarela | só os cartões |");
  });

  it("a onda volta a verdes quando o último cartão incerto fica verde", () => {
    const { texto } = editarCartao(TEXTO, "C07", { ...comoEsta("C07"), confianca: "verde" });
    expect(texto).toContain("| 2 · A teoria até o fim | C07, C08, C09 | 5 | 5 | 8 | verdes | só os cartões |");
  });

  it("dado a confiança da onda escrita de outro jeito, então fica como estava e avisa", () => {
    const outro = TEXTO.replace("| 1 amarela | só os cartões |", "| média | só os cartões |");
    const { texto, avisos } = editarCartao(outro, "C07", { ...comoEsta("C07"), confianca: "verde" });
    expect(texto).toContain("| 2 · A teoria até o fim | C07, C08, C09 | 5 | 5 | 8 | média | só os cartões |");
    expect(avisos[0]).toContain("média");
  });
});

describe("H8.2 · criar e apagar um cartão", () => {
  const novo = { oQueE: "Atalho para abrir a pasta. Um botão no topo", atividade: "Preparar", onda: "4", esforco: "E", valor: "$", amor: "♥", confianca: "verde", origem: "O1, F10" };

  it("o cartão novo entra na revisão, no story map e na conta da onda", () => {
    const { texto, codigo, avisos } = criarCartao(TEXTO, novo);
    expect(avisos).toEqual([]);
    expect(codigo).toBe("C22");
    expect(diferenca(TEXTO, texto)).toEqual({
      sairam: ["| 4 · Escapar e o tempo | C13 | 1 | 1 | 2 | verdes | só os cartões |", "| **Onda 4** | C13 tempo | | | |"],
      entraram: [
        "| C22 | Preparar | Atalho para abrir a pasta. Um botão no topo | O1, F10 | `E` | `$` | `♥` | verde | 4 |",
        "| 4 · Escapar e o tempo | C13, C22 | 2 | 2 | 3 | verdes | só os cartões |",
        "| **Onda 4** | C13 tempo · C22 atalho para abrir a pasta | | | |",
      ],
    });
    expect(texto.split("\n").indexOf("| C21 | Preparar | A conta | R2 | `EE` | `$$` | `♥♥` | amarela | R2 |") + 1).toBe(
      texto.split("\n").findIndex((l) => l.startsWith("| C22 "))
    );
  });

  it("dado a onda sem linha no story map, então o cartão entra na revisão e o aviso diz que ficou fora do story map", () => {
    const { texto, avisos } = criarCartao(TEXTO, { ...novo, onda: "R2" });
    expect(texto).toContain("| C22 | Preparar |");
    expect(avisos[0]).toContain("R2");
  });

  it("apagar um cartão sem história tira o cartão dos três lugares", () => {
    expect(citacoesDoCartao(TEXTO, "C08")).toEqual([]);
    const { texto, avisos } = apagarCartao(TEXTO, "C08");
    expect(avisos).toEqual([]);
    expect(diferenca(TEXTO, texto)).toEqual({
      sairam: [
        "| C08 | Fechar | O fim da rodada. Os acertos e o maior combo | O1, PR2 | `EE` | `$$` | `♥♥♥` | verde | 2 |",
        "| 2 · A teoria até o fim | C07, C08, C09 | 5 | 5 | 8 | 1 amarela | só os cartões |",
        "| **Onda 2** | | C09 som | C08 fim da rodada | C07 linhas até o fim |",
      ],
      entraram: ["| 2 · A teoria até o fim | C07, C09 | 3 | 3 | 5 | 1 amarela | só os cartões |", "| **Onda 2** | | C09 som | | C07 linhas até o fim |"],
    });
    expect(texto.split("\n")).toHaveLength(TEXTO.split("\n").length - 1);
  });

  it("o cartão citado numa história não é apagado sem aviso", () => {
    expect(citacoesDoCartao(TEXTO, "C09")).toEqual([
      { linha: 34, texto: "Fora do escopo: som (C09), a chama (C06)." },
      { linha: 38, texto: "### H2.1 · O som Atari (C09) · trilha leve" },
    ]);
  });

  it("dado o cartão que não está na revisão, então nada muda", () => {
    expect(apagarCartao(TEXTO, "C99")).toMatchObject({ texto: TEXTO, avisos: ["O C99 não está na tabela da revisão."] });
  });
});
