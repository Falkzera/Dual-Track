import { describe, expect, it } from "vitest";
import { contextoDoProduto, montarQuadro, revisaoDoMapa, storyMapDoMapa, type Frame } from "./quadro";

// Fictício, no formato real dos documentos de produto e do mapa.
const PRODUTO = {
  arquivo: "docs/00-produto.md",
  texto: `# Agenda Certa · o produto

Para quem é, o que é e o que falta testar.

## Visão

Para clínicas pequenas, cujas faltas sem aviso deixam horários vazios, o **Agenda Certa** é um sistema de agendamento que confirma as consultas na véspera.

## É, não é, faz, não faz

| É | Não é |
|---|---|
| Um sistema de agendamento | Um prontuário eletrônico |
| Web, no celular | App de loja |

| Faz | Não faz |
|---|---|
| Lembra o paciente na véspera | Cobrança de consultas |

## Para quem

A recepcionista de clínica pequena, que confirma tudo por telefone.

- o canal: telefone ou aplicativo;
- como lida com faltas.

## Job stories

| | Job story | Onde atende |
|---|---|---|
| J1 | Quando um paciente não confirma, quero saber antes do fim do expediente, para oferecer o horário | Lembrete (onda 1) |

## Resultado e oportunidades

**O resultado do negócio** é reduzir as faltas pela metade. **O resultado para o paciente** é ser lembrado.

| | Oportunidade | Ondas e cartões |
|---|---|---|
| O1 | Faltas sem aviso | Lembrete automático (1), lista de espera (2) |
| O2 | Horários marcados em dobro | Agenda única (1) |

## Premissas

| | Premissa | Tipo | Importância | Evidência hoje | Como testar |
|---|---|---|---|---|---|
| P1 | Pacientes aceitam lembrete por WhatsApp | Desejo | Alta | Nenhuma | Lembretes manuais |
| P2 | A clínica paga para reduzir faltas | Viabilidade | Alta | Conversas com gestores | Proposta |
| P3 | Integramos com a agenda atual | Factibilidade | Média | Nenhuma | Prova de conceito |

## Métricas

| Dimensão | Métrica | Onde se mede |
|---|---|---|
| Retenção | Faltas sem aviso por mês | Agenda |
`,
};

const MAPA = {
  arquivo: "docs/02-mapa-de-historias.md",
  texto: `# O mapa

## O story map

| | Agendar | Receber lembrete | Remarcar |
|---|---|---|---|
| **Tarefas** | ver horários · marcar | receber · confirmar | avisar |
| **A · o MVP** (1) | C01 ver horários livres (1) | C02 lembrete 24h antes (1) · C03 confirmar com um toque (1) | |
| **B · depois** (2) | | | C04 remarcar pelo app (2) |

## O backlog

| Cartão | Atividade | O que é | E | $ | ♥ | Confiança | Onda |
|---|---|---|---|---|---|---|---|
| C01 | Agendar | ver horários livres | E | $$ | ♥♥ | verde | 1 |
| C04 | Remarcar | remarcar pelo app | EEE | $ | ♥ | vermelho | 2 |

## As ondas

| Onda | O que entrega | Cartões | E | $ | ♥ | Estado | Sinal de que deu certo |
|---|---|---|---|---|---|---|---|
| 1 | o lembrete | C01, C02 | EE | $$$ | ♥♥ | feita | faltas caem |
`,
};

function frame(frames: Frame[], id: string): Frame {
  const achado = frames.find((f) => f.id === id);
  if (!achado) throw new Error(`sem o frame ${id}`);
  return achado;
}

function textos(f: Frame, grupo: string): string[] {
  return f.grupos.find((g) => g.titulo === grupo)?.itens.map((i) => i.texto) ?? [];
}

describe("o quadro dos requisitos lido dos documentos", () => {
  const frames = montarQuadro(PRODUTO, MAPA, null);

  it("devolve os frames 01 a 08, na ordem", () => {
    expect(frames.map((f) => f.id)).toEqual(["01", "02", "03", "04", "05", "06", "07", "08"]);
  });

  it("dado as tabelas É, não é e Faz, não faz, então o frame 06 tem cada célula na coluna certa", () => {
    const inception = frame(frames, "06");
    expect(textos(inception, "É")).toEqual(["Um sistema de agendamento", "Web, no celular"]);
    expect(textos(inception, "Não é")).toEqual(["Um prontuário eletrônico", "App de loja"]);
    expect(textos(inception, "Faz")).toEqual(["Lembra o paciente na véspera"]);
    expect(textos(inception, "Não faz")).toEqual(["Cobrança de consultas"]);
    expect(textos(inception, "Visão")[0]).toContain("o Agenda Certa é um sistema");
  });

  it("dado a revisão e o sequenciador do mapa, então o frame 06 pinta cada cartão pela confiança", () => {
    const inception = frame(frames, "06");
    const revisao = inception.grupos.find((g) => g.titulo === "Funcionalidades revisadas")?.itens ?? [];
    expect(revisao.map((i) => [i.texto, i.cor])).toEqual([
      ["C01 ver horários livres", "verde"],
      ["C04 remarcar pelo app", "vermelho"],
    ]);
    expect(revisao[0].detalhe).toContain("E · $$ · ♥♥");
    expect(textos(inception, "Sequenciador")).toEqual(["Onda 1 · o lembrete"]);
  });

  it("dado a premissa de importância Alta e evidência Nenhuma, então ela fica em Testar primeiro", () => {
    const premissas = frame(frames, "05");
    expect(textos(premissas, "Testar primeiro")).toEqual(["P1 Pacientes aceitam lembrete por WhatsApp"]);
    expect(textos(premissas, "Importante, com evidência")).toEqual(["P2 A clínica paga para reduzir faltas"]);
    expect(textos(premissas, "Menos importante, pouca evidência")).toEqual(["P3 Integramos com a agenda atual"]);
    const cores = premissas.grupos.flatMap((g) => g.itens).map((i) => i.cor);
    expect(cores.sort()).toEqual(["ciano", "laranja", "roxo"]);
    expect(premissas.grupos.find((g) => g.titulo === "Testar primeiro")?.destaque).toBe(true);
  });

  it("dado a árvore, então o resultado liga às oportunidades e cada oportunidade ao que a atende", () => {
    const arvore = frame(frames, "04");
    const porId = new Map(arvore.grupos.flatMap((g) => g.itens).map((i) => [i.id, i.texto]));
    const ligacoes = arvore.ligacoes.map(([de, para]) => [porId.get(de), porId.get(para)]);
    expect(textos(arvore, "Resultado")[0]).toContain("reduzir as faltas pela metade");
    expect(ligacoes).toEqual([
      [textos(arvore, "Resultado")[0], "O1 Faltas sem aviso"],
      [textos(arvore, "Resultado")[0], "O2 Horários marcados em dobro"],
      ["O1 Faltas sem aviso", "Lembrete automático (1)"],
      ["O1 Faltas sem aviso", "lista de espera (2)"],
      ["O2 Horários marcados em dobro", "Agenda única (1)"],
    ]);
  });

  it("dado a persona e as job stories, então o frame 03 tem as duas", () => {
    const persona = frame(frames, "03");
    expect(textos(persona, "Para quem")).toEqual([
      "A recepcionista de clínica pequena, que confirma tudo por telefone.",
      "o canal: telefone ou aplicativo;",
      "como lida com faltas.",
    ]);
    expect(textos(persona, "Job stories")[0]).toMatch(/^J1 Quando um paciente não confirma/);
  });

  it("dado a seção que falta, então o frame fica vazio e diz onde ela deveria estar", () => {
    const csd = frame(frames, "01");
    expect(csd.vazio).toBe(true);
    expect(csd.aviso).toContain("## Matriz CSD");
    expect(csd.aviso).toContain("docs/00-produto.md");
    expect(frame(frames, "08").vazio).toBe(false);
  });

  it("o formato de antes continua lido do mesmo lugar: a CSD e as falas do produto, sem o discovery", () => {
    const antigo = {
      arquivo: "docs/00-produto.md",
      texto: `${PRODUTO.texto}\n## Matriz CSD\n\n| | Certeza | Fonte |\n|---|---|---|\n| C1 | Uma certeza | F1 |\n\n## Falas\n\n- "uma fala"\n`,
    };
    const frames = montarQuadro(antigo, MAPA, null);
    expect(frame(frames, "01").fonte).toBe("docs/00-produto.md › ## Matriz CSD");
    expect(frame(frames, "01").grupos.map((g) => [g.titulo, g.itens.map((i) => i.texto)])).toEqual([["Certeza", ["C1 Uma certeza"]]]);
    expect(frame(frames, "02").grupos.map((g) => [g.titulo, g.itens.map((i) => i.texto)])).toEqual([["Falas", ['"uma fala"']]]);
  });

  it("as falas de antes: o que vem antes da primeira subseção continua no quadro", () => {
    const p = {
      arquivo: "docs/produto.md",
      texto: '## A primeira conversa\n\nConversa com a recepcionista em 01/12.\n\n- "toda segunda alguém some"\n\n### O que concluímos\n\n- as faltas são às segundas\n',
    };
    const falas = frame(montarQuadro(p, null, null), "02");
    expect(falas.grupos.map((g) => g.titulo)).toEqual(["A primeira conversa", "O que concluímos"]);
    expect(falas.grupos.flatMap((g) => g.itens.map((i) => i.texto))).toEqual([
      "Conversa com a recepcionista em 01/12.",
      '"toda segunda alguém some"',
      "as faltas são às segundas",
    ]);
  });

  it("a tabela com # e números continua lida por coluna, sem a coluna do número", () => {
    const p = {
      arquivo: "docs/produto.md",
      texto: "## Matriz CSD\n\n| # | Certezas | Suposições | Dúvidas |\n|---|---|---|---|\n| 1 | c1 | s1 | d1 |\n\n## É, não é, faz, não faz\n\n| # | É | Não é |\n|---|---|---|\n| 1 | agenda | prontuário |\n",
    };
    const frames = montarQuadro(p, null, null);
    expect(frame(frames, "01").grupos.map((g) => [g.titulo, g.itens.map((i) => i.texto)])).toEqual([
      ["Certezas", ["c1"]],
      ["Suposições", ["s1"]],
      ["Dúvidas", ["d1"]],
    ]);
    expect(textos(frame(frames, "06"), "É")).toEqual(["agenda"]);
    expect(textos(frame(frames, "06"), "Não é")).toEqual(["prontuário"]);
  });

  it("a numeração com ponto ou com traço na coluna # também continua lida por coluna", () => {
    const p = { arquivo: "docs/produto.md", texto: "## Matriz CSD\n\n| # | Certezas | Suposições | Dúvidas |\n|---|---|---|---|\n| 1. | c1 | s1 | d1 |\n| — | c2 | s2 | |\n" };
    expect(frame(montarQuadro(p, null, null), "01").grupos.map((g) => [g.titulo, g.itens.map((i) => i.texto)])).toEqual([
      ["Certezas", ["c1", "c2"]],
      ["Suposições", ["s1", "s2"]],
      ["Dúvidas", ["d1"]],
    ]);
  });

  it("o formato de antes continua lido do mesmo lugar: sem o discovery, cada frame lê as mesmas seções de antes", () => {
    expect(montarQuadro(PRODUTO, MAPA, null).map((f) => f.fonte)).toEqual([
      "",
      "",
      "docs/00-produto.md › ## Para quem · docs/00-produto.md › ## Job stories",
      "docs/00-produto.md › ## Resultado e oportunidades",
      "docs/00-produto.md › ## Premissas",
      "docs/00-produto.md › ## Visão · docs/00-produto.md › ## É, não é, faz, não faz · docs/02-mapa-de-historias.md › ## O backlog · docs/02-mapa-de-historias.md › ## As ondas",
      "docs/02-mapa-de-historias.md › ## O story map",
      "docs/00-produto.md › ## Métricas",
    ]);
  });

  it("dado a pasta sem documento de produto, então os frames dele dizem qual arquivo falta, sem dado de exemplo", () => {
    const semProduto = montarQuadro(null, MAPA, null);
    const persona = frame(semProduto, "03");
    expect(persona.vazio).toBe(true);
    expect(persona.grupos.flatMap((g) => g.itens)).toEqual([]);
    expect(persona.aviso).toContain("docs/produto.md");
    expect(frame(semProduto, "07").vazio).toBe(false);
  });
});

// O formato de outro projeto: a revisão em "A revisão das funcionalidades" e as ondas sem a
// coluna "O que entrega", com o título na própria coluna da onda.
const MAPA_DA_REVISAO = {
  arquivo: "docs/mapa-de-historias.md",
  texto: `## A revisão das funcionalidades

| Cartão | Atividade | O que é | Origem | E | $ | ♥ | Confiança | Onda |
|---|---|---|---|---|---|---|---|---|
| C03 | Jogar | O tabuleiro que manda. O maior espaço da tela | PR7 | \`EE\` | \`$$\` | \`♥♥♥\` | verde, o protótipo já faz | 0 |
| C07 | Por baixo | As linhas até o fim da teoria. Cada variante estendida | O1 | \`EE\` | \`$$\` | \`♥♥♥\` | amarela, precisa de teste | 2 |

## As ondas

| Onda | Cartões | E | $ | ♥ | Confiança | Estado |
|---|---|---|---|---|---|---|
| 0 · No ar com o catálogo | C01, C02, C03 | 5 | 6 | 6 | verdes | cenários escritos |
`,
};

describe("a revisão das funcionalidades com outro título", () => {
  it("dado a seção A revisão das funcionalidades, então o frame 06 tem os cartões com E, $ e ♥ e o sequenciador tem a onda", () => {
    const inception = frame(montarQuadro(null, MAPA_DA_REVISAO, null), "06");
    const revisao = inception.grupos.find((g) => g.titulo === "Funcionalidades revisadas")?.itens ?? [];
    expect(revisao.map((i) => [i.texto, i.cor])).toEqual([
      ["C03 O tabuleiro que manda. O maior espaço da tela", "verde"],
      ["C07 As linhas até o fim da teoria. Cada variante estendida", "amarelo"],
    ]);
    expect(revisao[0].detalhe).toContain("EE · $$ · ♥♥♥");
    expect(textos(inception, "Sequenciador")).toEqual(["Onda 0 · No ar com o catálogo"]);
  });

  it("dado a revisão, então cada cartão do story map acha o seu esforço, valor e confiança pelo código", () => {
    const revisao = revisaoDoMapa(MAPA_DA_REVISAO);
    expect(revisao.get("C07")).toMatchObject({ esforco: "EE", valor: "$$", amor: "♥♥♥", cor: "amarelo", titulo: "As linhas até o fim da teoria" });
    expect(revisaoDoMapa(null).size).toBe(0);
  });
});

describe("o story map do mapa", () => {
  it("dado a tabela do story map, então as atividades ficam em cima e cada fatia numa linha", () => {
    const mapa = storyMapDoMapa(MAPA);
    expect(mapa?.atividades).toEqual(["Agendar", "Receber lembrete", "Remarcar"]);
    expect(mapa?.fatias.map((f) => f.rotulo)).toEqual(["Tarefas", "A · o MVP (1)", "B · depois (2)"]);
    expect(mapa?.fatias[1].celulas[1]).toEqual(["C02 lembrete 24h antes (1)", "C03 confirmar com um toque (1)"]);
    expect(mapa?.fatias[2].celulas[0]).toEqual([]);
  });

  it("dado o mapa sem story map, então não inventa um", () => {
    expect(storyMapDoMapa({ arquivo: "docs/mapa-de-historias.md", texto: "## O backlog\n" })).toBeNull();
  });
});

describe("o contexto do agente vem do produto", () => {
  it("dado o documento de produto, então a visão e o para quem saem dele", () => {
    expect(contextoDoProduto(PRODUTO)).toEqual({
      visao: "Para clínicas pequenas, cujas faltas sem aviso deixam horários vazios, o Agenda Certa é um sistema de agendamento que confirma as consultas na véspera.",
      paraQuem: "A recepcionista de clínica pequena, que confirma tudo por telefone.",
    });
    expect(contextoDoProduto(null)).toEqual({ visao: "", paraQuem: "" });
  });
});

// A matriz CSD do formato real: uma subseção por quadrante, cada uma com a tabela de rótulo
// (C1, S1, D1) e o texto, e a fonte numa coluna à parte.
const PRODUTO_CSD = {
  arquivo: "docs/produto.md",
  texto: `## Matriz CSD

### Certezas

| | Certeza | Fonte |
|---|---|---|
| C1 | O dono quer treinar aberturas num formato de jogo | Briefing; F1b |
| C2 | É web, no computador e no celular | Briefing; F8 |

### Suposições (viram premissas)

| | Suposição |
|---|---|
| S1 | Treinar abertura como arcade faz a pessoa voltar |

### Dúvidas

| | Dúvida | Estado |
|---|---|---|
| D1 | Para quem é, grátis ou pago | Respondida (F7) |

### Dúvidas da solução

- O que acontece no erro?
`,
};

describe("a matriz CSD com a coluna de rótulo", () => {
  it("dado a tabela | | Certeza | Fonte |, então cada linha é um cartão com o rótulo e a fonte no detalhe, e não uma coluna solta", () => {
    const csd = frame(montarQuadro(PRODUTO_CSD, null, null), "01");
    expect(csd.grupos.map((g) => g.titulo)).toEqual(["Certeza", "Suposição", "Dúvida", "Dúvidas da solução"]);
    const certezas = csd.grupos[0].itens;
    expect(certezas.map((i) => i.texto)).toEqual(["C1 O dono quer treinar aberturas num formato de jogo", "C2 É web, no computador e no celular"]);
    expect(certezas[0].detalhe).toBe("Fonte: Briefing; F1b");
    expect(textos(csd, "Dúvida")).toEqual(["D1 Para quem é, grátis ou pago"]);
    expect(textos(csd, "Dúvidas da solução")).toEqual(["O que acontece no erro?"]);
  });
});
