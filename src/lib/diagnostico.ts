// O diagnóstico do projeto aberto: o que ele já tem para ser acompanhado (git, CLAUDE.md, o
// documento de produto, o mapa de histórias com os oito frames do quadro e os cenários) e o
// que falta. O que falta vira o pedido que a pessoa manda ao Claude no terminal, para ele ler
// o projeto e escrever os documentos no formato que o painel lê.

import { montarQuadro, type Doc } from "./requisitos/quadro";

export interface EntradaDoDiagnostico {
  nome: string;
  /** Quantas worktrees o git listou; zero quando a pasta não está no git. */
  worktrees: number;
  branch: string;
  temClaudeMd: boolean;
  produto: Doc | null;
  mapa: Doc | null;
}

export interface ItemDoDiagnostico {
  id: string;
  rotulo: string;
  ok: boolean;
  detalhe: string;
}

export function diagnosticar(e: EntradaDoDiagnostico): ItemDoDiagnostico[] {
  const cenarios = (e.mapa?.texto.match(/^```gherkin/gm) ?? []).length;
  const frames = montarQuadro(e.produto, e.mapa).map((f) => ({
    id: `frame-${f.id}`,
    rotulo: f.titulo,
    ok: !f.aviso,
    detalhe: f.aviso || f.fonte,
  }));
  return [
    {
      id: "git",
      rotulo: "Repositório git",
      ok: e.worktrees > 0,
      detalhe:
        e.worktrees > 0
          ? `${e.worktrees === 1 ? "1 worktree" : `${e.worktrees} worktrees`}${e.branch ? `, na branch ${e.branch}` : ""}`
          : "A pasta não está no git. O Kanban, as branches e as sessões dependem dele.",
    },
    {
      id: "claude",
      rotulo: "CLAUDE.md na raiz",
      ok: e.temClaudeMd,
      detalhe: e.temClaudeMd ? "Como trabalhar no repositório, o que o agente lê primeiro" : "Falta o CLAUDE.md com os comandos e as regras do repositório.",
    },
    {
      id: "produto",
      rotulo: "Documento do produto",
      ok: !!e.produto,
      detalhe: e.produto?.arquivo ?? "Falta o docs/produto.md, com a visão, para quem e a matriz CSD.",
    },
    {
      id: "mapa",
      rotulo: "Mapa de histórias",
      ok: !!e.mapa,
      detalhe: e.mapa?.arquivo ?? "Falta o docs/mapa-de-historias.md, com os cartões, as ondas e o story map.",
    },
    ...frames,
    {
      id: "cenarios",
      rotulo: "Cenários das histórias",
      ok: cenarios > 0,
      detalhe: cenarios > 0 ? `${cenarios === 1 ? "1 bloco" : `${cenarios} blocos`} de cenários no mapa` : "Nenhuma história com cenários Dado, Quando, Então ainda.",
    },
  ];
}

/** O pedido para o Claude montar o que falta, lendo o projeto antes de escrever. */
export function pedidoDoDiagnostico(nome: string, itens: ItemDoDiagnostico[]): string {
  const faltas = itens.filter((i) => !i.ok && i.id !== "git").map((i) => `- ${i.rotulo}: ${i.detalhe}`);
  return `Quero acompanhar o projeto ${nome} no Dual-Track. Faça o diagnóstico e monte o acompanhamento dele.

1. Leia o projeto antes de escrever: o README, o código, os testes, o histórico do git (git log) e o que já existe em docs/. Diga em poucas linhas o que o produto é, em que pé está e o que você deduziu sem confirmação.
2. Siga a engenharia de software e de requisitos: o problema e para quem, a matriz CSD, as oportunidades, as premissas, a visão, o é, não é, faz, não faz, os cartões com esforço e valor, as ondas, o story map, as histórias com cenários Gherkin e as métricas.
3. Escreva só documentos, nunca código. O formato que o Dual-Track lê:
   - docs/produto.md com as seções ## Visão, ## Para quem, ## Matriz CSD (tabelas | | Certeza | Fonte |, | | Suposição | Fonte |, | | Dúvida | Fonte |), ## Árvore de oportunidades (tabela | | Oportunidade | ... |), ## Premissas (| | Premissa | Tipo | Importância | Evidência |), ## É, não é, faz, não faz e ## Métricas. As falas do dono, quando houver, como - **F1** "a fala".
   - docs/mapa-de-historias.md com ## A revisão das funcionalidades (| Cartão | Atividade | O que é | Origem | E | $ | ♥ | Confiança | Onda |, cartões C01 em diante, esforço E a EEE, valor $ a $$$ e ♥ a ♥♥♥, confiança verde, amarela ou vermelha), ## As ondas (| Onda | Cartões | E | $ | ♥ | Confiança | Estado |), ## O story map (| | atividade 1 | atividade 2 | ... |, uma linha **Tarefas** e uma linha **Onda N** por onda, com os cartões como "C01 nome curto" separados por " · ") e as histórias da próxima onda como ### H<onda>.<n> · título (Cxx) · trilha leve ou crítica, com os cenários num bloco gherkin.
   - CLAUDE.md na raiz, curto, com os comandos de teste e build e as regras do repositório, se faltar.
4. O que o código já faz entra como cartões de ondas entregues, com o estado feito. O que falta vira as próximas ondas.
5. O valor de negócio ($) e o valor para quem usa (♥) são meus: proponha, marque como proposta e me pergunte antes de fechar. O que você deduzir do código e eu não confirmei fica marcado como hipótese, nunca como certeza.
${faltas.length ? `\nO que o diagnóstico do Dual-Track achou faltando:\n${faltas.join("\n")}\n` : "\nO diagnóstico não achou nada faltando. Confira se os documentos batem com o código e diga o que mudou.\n"}
Comece pela leitura e me mostre o plano antes de escrever os arquivos.`;
}
