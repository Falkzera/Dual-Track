import { describe, expect, it } from "vitest";
import { andamentoDasFases, estadoNoDiamante } from "./diamante";
import { partesEmNegrito } from "./markdown";
import { contextoDoProduto, montarQuadro, type Frame } from "./quadro";

// Fictício, no formato que o método gera hoje: as partes em negrito dentro das seções do
// produto, e a CSD e as falas num documento de discovery à parte (H18.2, RN-24).
const PRODUTO_ATUAL = {
  arquivo: "docs/produto.md",
  texto: `# Produto

## O problema

Saiu das conversas com as recepcionistas.

**Resultado esperado para quem usa.** Menos horários vazios na agenda.

| # | Oportunidade | Evidência |
|---|---|---|
| OP1 | Paciente falta sem avisar | Conversa 1 |
| OP2 | Horário marcado em dobro | Conversa 2 |

**Job stories**

- Quando um paciente não confirma, quero saber antes do fim do dia, para oferecer o horário.
- Quando marco uma consulta, quero ver os horários livres, para não marcar em dobro.

## Lean Inception

**Agenda Certa** é o nome provisório.

**Visão.** Para clínicas pequenas, o Agenda Certa confirma as consultas na véspera.

| É | Não é |
|---|---|
| Sistema de agendamento | Prontuário |

| Faz | Não faz |
|---|---|
| Lembra na véspera | Cobrança |

**Funcionalidades.** O esforço é estimativa.

| # | Funcionalidade | Oportunidade | Esforço | Confiança |
|---|---|---|---|---|
| F01 | Lembrete na véspera | OP1 | E | verde |
| F02 | Agenda única | OP2 | EE | amarela, falta testar |
| F03 | Lista de espera | OP1, OP2 | EEE | vermelha |

**Sequenciador.** No máximo três por onda.

| Onda | Funcionalidades | Esforço | Por quê |
|---|---|---|---|
| 1 | F01, F02 | 3 E | O lembrete primeiro |

**Métricas de sucesso**

| Métrica | Meta | Fonte |
|---|---|---|
| Faltas sem aviso por mês | Metade em seis meses | O dono |

## Decisões

- **Não** guardar o prontuário.

\`\`\`
**Exemplo.** Dentro do bloco de código não é parte.
\`\`\`
`,
};

const DISCOVERY = {
  arquivo: "docs/discovery.md",
  texto: `# Discovery

## Matriz CSD

### Certezas (com evidência)

| # | Certeza | Evidência |
|---|---|---|
| C1 | As recepcionistas confirmam por telefone | Conversa 1 |
| C2 | As faltas passam de dez por semana | Planilha da clínica |

### Suposições (sem evidência ainda)

| # | Suposição | Tipo |
|---|---|---|
| S1 | O paciente responde a um lembrete | Desejo |

### Dúvidas

| # | Dúvida |
|---|---|
| D1 | Quem paga pelo sistema |

## Registro

As falas entram aqui depois de cada conversa.

### Recepcionista, 01/12/2026

- Sobre as faltas: "toda segunda alguém some".
- Sobre a agenda: "marco no caderno e no sistema".

### Dono da clínica, 02/12/2026

- Sobre o custo: "pago se cair pela metade".
`,
};

function frame(frames: Frame[], id: string): Frame {
  const achado = frames.find((f) => f.id === id);
  if (!achado) throw new Error(`sem o frame ${id}`);
  return achado;
}

const textos = (f: Frame, grupo: string) => f.grupos.find((g) => g.titulo === grupo)?.itens.map((i) => i.texto) ?? [];

describe("o produto no formato atual do método (H18.2)", () => {
  const frames = montarQuadro(PRODUTO_ATUAL, null, DISCOVERY);

  it("a parte em negrito vale como a seção: a visão, as job stories, as funcionalidades, o sequenciador e as métricas", () => {
    expect(textos(frame(frames, "06"), "Visão")).toEqual(["Para clínicas pequenas, o Agenda Certa confirma as consultas na véspera."]);
    expect(textos(frame(frames, "03"), "Job stories")).toHaveLength(2);
    const funcionalidades = frame(frames, "06").grupos.find((g) => g.titulo === "Funcionalidades")?.itens ?? [];
    expect(funcionalidades.map((i) => [i.texto, i.cor])).toEqual([
      ["F01 Lembrete na véspera", "verde"],
      ["F02 Agenda única", "amarelo"],
      ["F03 Lista de espera", "vermelho"],
    ]);
    expect(funcionalidades[0].detalhe).toBe("Oportunidade: OP1\nEsforço: E\nConfiança: verde");
    expect(textos(frame(frames, "06"), "Sequenciador")).toEqual(["Onda 1 · F01, F02"]);
    expect(textos(frame(frames, "08"), "Métricas")).toEqual(["Faltas sem aviso por mês: Metade em seis meses"]);
    expect(frame(frames, "06").fonte).toContain("docs/produto.md › **Visão**");
  });

  it("a parte em negrito também dá a visão do contexto do agente", () => {
    expect(contextoDoProduto(PRODUTO_ATUAL).visao).toBe("Para clínicas pequenas, o Agenda Certa confirma as consultas na véspera.");
  });

  it("o negrito no meio da frase, num item de lista ou num bloco de código não vira parte", () => {
    const titulos = partesEmNegrito(PRODUTO_ATUAL.texto).map((p) => p.titulo);
    expect(titulos).toEqual(["Resultado esperado para quem usa", "Job stories", "Visão", "Funcionalidades", "Sequenciador", "Métricas de sucesso"]);
  });

  it("a parte em negrito vai até o próximo título ou a próxima parte, e sabe a linha em que começa", () => {
    const jobs = partesEmNegrito(PRODUTO_ATUAL.texto).find((p) => p.titulo === "Job stories");
    expect(jobs?.linha).toBe(14);
    expect(jobs?.corpo).not.toContain("Lean Inception");
  });

  it("a CSD e as falas vêm do documento de discovery", () => {
    const csd = frame(frames, "01");
    expect(csd.grupos.map((g) => g.titulo)).toEqual(["Certeza", "Suposição", "Dúvida"]);
    expect(textos(csd, "Certeza")).toEqual(["C1 As recepcionistas confirmam por telefone", "C2 As faltas passam de dez por semana"]);
    expect(csd.grupos[0].itens[0].detalhe).toBe("Evidência: Conversa 1");
    expect(csd.grupos[1].itens[0].detalhe).toBe("Tipo: Desejo");
    expect(csd.fonte).toBe("docs/discovery.md › ## Matriz CSD");
    const falas = frame(frames, "02");
    expect(falas.grupos.map((g) => g.titulo)).toEqual(["Recepcionista, 01/12/2026", "Dono da clínica, 02/12/2026"]);
    expect(textos(falas, "Recepcionista, 01/12/2026")).toEqual(['Sobre as faltas: "toda segunda alguém some".', 'Sobre a agenda: "marco no caderno e no sistema".']);
    expect(falas.fonte).toContain("docs/discovery.md");
  });

  it("o discovery vem antes do produto", () => {
    const produtoComCsd = { arquivo: "docs/produto.md", texto: "## Matriz CSD\n\n| | Certeza | Fonte |\n|---|---|---|\n| C9 | Outra certeza | o produto |\n" };
    const csd = frame(montarQuadro(produtoComCsd, null, DISCOVERY), "01");
    expect(textos(csd, "Certeza")[0]).toBe("C1 As recepcionistas confirmam por telefone");
    expect(frame(montarQuadro(produtoComCsd, null, null), "01").fonte).toBe("docs/produto.md › ## Matriz CSD");
  });

  it("as tabelas de é, não é, faz e não faz sem seção própria", () => {
    const f = frame(frames, "06");
    expect(textos(f, "É")).toEqual(["Sistema de agendamento"]);
    expect(textos(f, "Não é")).toEqual(["Prontuário"]);
    expect(textos(f, "Faz")).toEqual(["Lembra na véspera"]);
    expect(textos(f, "Não faz")).toEqual(["Cobrança"]);
  });

  it("a árvore liga cada funcionalidade à oportunidade que ela atende, e a evidência não vira solução", () => {
    const arvore = frame(frames, "04");
    expect(textos(arvore, "Resultado")).toEqual(["Menos horários vazios na agenda."]);
    expect(textos(arvore, "Oportunidades")).toEqual(["OP1 Paciente falta sem avisar", "OP2 Horário marcado em dobro"]);
    const solucoes = arvore.grupos.find((g) => g.titulo === "Soluções")?.itens ?? [];
    expect(solucoes.map((s) => s.texto)).toEqual(["F01 Lembrete na véspera", "F03 Lista de espera", "F02 Agenda única", "F03 Lista de espera"]);
    const op1 = arvore.grupos[1].itens[0].id;
    expect(arvore.ligacoes).toContainEqual([op1, solucoes[0].id]);
    expect(solucoes.map((s) => s.texto)).not.toContain("Conversa 1");
  });
});

describe("o andamento de cada fase no Diamante (H18.2)", () => {
  const frames = montarQuadro(PRODUTO_ATUAL, null, DISCOVERY);

  it("cada fase do Diamante mostra quanto do que ela pede está escrito", () => {
    expect(andamentoDasFases(frames).map((f) => [f.fase, f.escritas, f.pedidas])).toEqual([
      ["descobrir", 2, 2],
      ["definir", 2, 4],
      ["desenvolver", 4, 4],
      ["entregar", 1, 2],
    ]);
  });

  it("cada parte escrita diz o documento e a linha em que começa, para abrir o documento nela", () => {
    expect(frame(frames, "01").pecas[0]).toMatchObject({ rotulo: "Matriz CSD", achou: true, arquivo: "docs/discovery.md", linha: 3 });
    expect(frame(frames, "03").pecas.find((p) => p.rotulo === "Job stories")).toMatchObject({ achou: true, arquivo: "docs/produto.md", linha: 14 });
  });

  it("o que ainda não está escrito aparece como pendente, com o documento em que deveria estar, e nunca em verde", () => {
    const persona = frame(frames, "03").pecas.find((p) => p.rotulo === "Persona");
    expect(persona).toMatchObject({ achou: false, arquivo: "docs/produto.md", linha: null });
    expect(estadoNoDiamante(frame(frames, "03"))).toEqual({ texto: "2 itens · 1 parte pendente", tom: "incompleto" });
    const premissas = frame(frames, "05");
    expect(estadoNoDiamante(premissas)).toEqual({ texto: "pendente", tom: "pendente" });
    expect(premissas.aviso).toMatch(/^Pendente/);
    expect(premissas.aviso).not.toContain("Falta");
    expect(premissas.aviso).toContain("docs/produto.md");
    expect(estadoNoDiamante(frame(frames, "01")).tom).toBe("escrito");
  });

  it("sem nenhum documento, toda fase fica em zero, sem parte escrita", () => {
    expect(andamentoDasFases(montarQuadro(null, null, null)).every((f) => f.escritas === 0 && f.pedidas > 0)).toBe(true);
  });
});
