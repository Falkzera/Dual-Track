> **Estado:** em validação; a versão 0.2, da onda 15, para o agente revisor · **Versão:** 0.2 · **Data:** 09/12/2026 · **Origem:** C03, C12, C46, C47, F2, F6, F24 e F25, as histórias H15.1 e H15.2 do mapa, o README (Kanban do projeto), `lib/kanbanDoProjeto.ts`, `lib/telemetria.ts`, `components/painel/QuadroKanban.tsx` e `useKanbanDoProjeto.ts` · **Diagrama:** [Acompanhar a entrega](diagrama-acompanhar-a-entrega.md)

# UC19 · Acompanhar o Kanban do projeto

- **Identificação:** UC19
- **Caso de uso:** Acompanhar o Kanban do projeto
- **Breve descrição:** O dono vê num quadro de seis colunas, da fila à feita, as histórias de todas as worktrees do projeto, os branches em trabalho e os PRs que entraram na base, e os cartões que o mapa põe na fila. A coluna de cada cartão sai do diário e do git, e não de quem arrasta o cartão, e cada cartão diz de que fonte veio.
- **Ator:** Dono do projeto
- **Prioridade:** Essencial
- **Pré-Condições:** um projeto aberto (UC01) que está no git, com a visão de Desenvolvimento escolhida no topo.
- **Pós-Condições:** nada muda no projeto; com um cartão escolhido, a worktree lida é a dele.
- **Pontos de extensão:** Conferir uma história (passo 6)
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre a aba Kanban. | 2. Include Ler a onda da worktree, para cada worktree do projeto, e Include Ler o andamento do git. |
| | 3. O sistema põe cada história na coluna que o diário e o git dão (RN-14): fila, teste (vermelho), construção, revisão e conserto, validação humana ou feita, com o nome da worktree e a fonte "diário" no cartão (RN-17). |
| | 3.1. O sistema põe cada branch em trabalho da worktree sem diário em Construção, ou em Revisão e conserto quando ele foi enviado ao remoto, e cada PR que entrou na base em Feita, com a fonte "git". O branch já na base e o sem trabalho não viram cartão. |
| | 4. O sistema põe na fila os cartões das ondas que o mapa marca como "agora" ou "em seguida" e que ainda não viraram história, com a fonte "mapa". |
| | 5. O sistema mostra os arquivos que mais de uma worktree está mudando, com o conflito certo marcado. |
| 6. O Dono do projeto escolhe um cartão; Extend (o dono escolhe um cartão) Conferir uma história. | 7. O sistema passa a ler a worktree do cartão (UC02). |

- **Sequências Alternativas (Fluxos Alternativos):**

**3a. A mesma história está em duas worktrees:**
1. O sistema mostra a história uma vez, na worktree em que ela está mais adiantada (RN-15).
2. O fluxo volta ao passo 4.

**3b. A worktree tem diário e o branch dela tem trabalho no git:**
1. O sistema mostra só os cartões do diário daquela worktree, sem repetir o cartão do git.
2. O fluxo volta ao passo 4.

**3c. O diário e o git discordam (RN-17):**
1. Quando o diário põe uma história fora de Feita e o git diz que o trabalho da worktree dela já está na base, o cartão fica na coluna do diário e avisa o que o git diz.
2. O fluxo volta ao passo 4.

**4a. O mapa não tem a seção "As ondas por tema":**
1. O sistema põe na fila os cartões das ondas ainda não feitas da tabela de "As ondas".
2. O fluxo volta ao passo 5.

**4b. A pasta não tem o mapa de histórias:**
1. A fila fica vazia, e o quadro mostra só as histórias dos diários.
2. O fluxo volta ao passo 5.

- **Requisitos Não-Funcionais Específicos:**
  - As outras worktrees, o andamento do git e o mapa são lidos a cada 5 s, só com o Kanban aberto, sem empilhar leituras (RNF-02).
  - A coluna com cartão ocupa o espaço e a vazia encolhe, para as seis caberem ao lado do inspetor.

## Pontos a validar

- O cartão não se arrasta: a coluna é sempre a que o diário diz (RNF-04). É o que o dono quer?
- O limite do trabalho em andamento (3 e 3, dúvida D5) ainda não aparece no quadro. É o C44, da onda 14.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.1 | 07/12/2026 | Revisão do agente revisor, aprovado sem ajustes |
| 0.2 | 09/12/2026 | Onda 15: o andamento do git (UC24) incluído, a fonte de cada cartão e as fontes que discordam (RN-17) |
