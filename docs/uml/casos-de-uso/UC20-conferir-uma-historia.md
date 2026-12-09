> **Estado:** em validação, revisado pelo agente revisor em 09/12/2026 · **Versão:** 0.3 · **Data:** 09/12/2026 · **Origem:** C03, C47, F7 e F24, a história H15.1 do mapa, o README (o inspetor da história), `components/painel/InspetorDaHistoria.tsx`, `src-tauri/src/telemetry.rs`, `diary.rs` e `story_map.rs` · **Diagrama:** [Acompanhar a entrega](diagrama-acompanhar-a-entrega.md)

# UC20 · Conferir uma história

- **Identificação:** UC20
- **Caso de uso:** Conferir uma história
- **Breve descrição:** Do Kanban, o dono abre o inspetor de uma história e confere o que ela entregou: as tarefas, os cenários com o estado que o diário registrou e o porquê, os testes que cobrem cada cenário, os commits e os arquivos que ela mexeu. O cartão que veio do git mostra só o que o git sabe.
- **Ator:** Dono do projeto
- **Prioridade:** Essencial
- **Pré-Condições:** o Kanban aberto (UC19), com um cartão escolhido.
- **Pós-Condições:** nada muda no projeto.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto escolhe um cartão no Kanban. | 2. O sistema abre o inspetor da história ao lado do quadro, com os quatro passos do workflow e o passo em que ela está agora. |
| | 3. O sistema mostra as tarefas da história no mapa, cada uma ligada aos arquivos que ela mexeu, com o estado (feita, em andamento ou a fazer). |
| | 4. O sistema mostra cada cenário que o passo de teste registrou no diário, com o Dado, o Quando e o Então do mapa, o estado (passou ou falhou), o motivo e os testes que o cobrem. Quando a construção ou o conserto deixou a suíte verde, todo cenário registrado conta como passou. |
| | 5. O sistema mostra os arquivos que a história mexeu, entre o commit em que ela começou e o último que gravou, e os 12 commits mais recentes da worktree. |
| 6. O Dono do projeto escolhe um arquivo. | 7. O sistema abre o arquivo ou o diff na aba Código (UC22). |

- **Sequências Alternativas (Fluxos Alternativos):**

**1a. O dono abre ou fecha o inspetor com ⌘J:**
1. O sistema mostra ou esconde o inspetor da história escolhida.
2. O caso termina ao esconder.

**1b. O cartão é da fila, e ainda não virou história:**
1. O sistema avisa que o cartão ainda está na fila do mapa e vira história quando a onda dele for a próxima, sem tarefas e cenários.
2. O caso termina.

**1c. O cartão é de um branch do git (UC24):**
1. O sistema mostra o branch, a pasta da worktree, os commits e os arquivos sem commit, e passa a ler a worktree do cartão (UC02).
2. O caso termina.

**1d. O cartão é de um PR que entrou na base, sem worktree:**
1. O sistema mostra só o número, o título e quando o PR entrou na base, e a pasta lida não muda.
2. O caso termina.

**4a. O passo de teste ainda não registrou nenhum cenário da história:**
1. O sistema mostra os cenários do mapa como pendentes, sem motivo, e nunca como verdes (RN-02, RNF-04).
2. O fluxo volta ao passo 5.

**4b. O cenário não tem teste automático:**
1. O sistema mostra o cenário como "conferir na mão", com o motivo que o diário registrou, mesmo com a suíte verde.
2. O fluxo volta ao passo 5.

**4c. O diário registrou um estado que o painel não conhece:**
1. O sistema mostra o cenário como pendente (RNF-04).
2. O fluxo volta ao passo 5.

- **Requisitos Não-Funcionais Específicos:**
  - O cenário do diário casa com o do mapa pelo nome dele, e o estado nunca é inventado (RNF-04).

## Pontos a validar

- **O cenário do mapa que o diário não registrou**, numa história que já tem outros cenários registrados, não aparece no inspetor (`telemetry.rs`). Ele **deve** aparecer como pendente? Está no R12 da [lista de reavaliação](../README.md).
- **A suíte verde** da construção faz passar todo cenário registrado, até o que o teste registrou vermelho. É essa a regra?
- **Os commits** do passo 5 são os recentes da worktree, e não os da história (R13).
- Os achados da revisão e da segurança por história (C39, C41) ainda não aparecem aqui. São das ondas 12 e 13.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor: os cenários como o código os mostra (o 4a só sem nenhum registro, a suíte verde e o 4c), os commits recentes da worktree, os quatro passos e o aviso do cartão da fila |
| 0.3 | 09/12/2026 | Onda 15 (C47), da revisão do agente revisor: o cartão de um branch do git (1c) e o de um PR sem worktree (1d) |
