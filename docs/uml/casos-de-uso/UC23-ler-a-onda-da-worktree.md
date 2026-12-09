> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.3 · **Data:** 07/12/2026 · **Origem:** C01 e F2, o README ("Como o painel acha o projeto"), `src-tauri/src/telemetry.rs`, `diary.rs`, `story_map.rs`, `git.rs`, `worktree_files.rs` e `components/painel/useLeituraDaWorktree.ts` · **Diagrama:** [Acompanhar a entrega](diagrama-acompanhar-a-entrega.md)

# UC23 · Ler a onda da worktree

- **Identificação:** UC23
- **Caso de uso:** Ler a onda da worktree
- **Breve descrição:** Tira a foto de uma worktree: a onda do diário mais recente, as histórias dela no mapa, o passo de cada uma, o estado de cada cenário e os arquivos que cada história mexeu no git. É incluído pelo Kanban (UC19) e pelo código (UC22), e nada nele é fixo de uma onda ou de uma pasta.
- **Ator:** nenhum (caso incluído); fornecem a informação o Workflow das ondas e o Git
- **Prioridade:** Essencial
- **Pré-Condições:** uma worktree do projeto aberto.
- **Pós-Condições:** quem incluiu o caso tem a foto da worktree; nada muda nela.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| | 1. Este caso de uso começa quando outro caso pede a foto de uma worktree, e o sistema acha nela o diário mais recente, `coverage/onda-<N>/`. |
| | 2. O sistema lê os passos do diário que o Workflow das ondas gravou: o commit em que cada um começou (`.inicio`), o que devolveu (`.json`) e, no fechamento, o PR. |
| | 3. O sistema lê no mapa as histórias da onda, com as tarefas e os cenários, no formato `### H<onda>.<n> · Título (Cxx)` ou `### <onda>.<n> Título (Cxx)`, e os cartões da onda que ainda não viraram história, que vão para a Fila. |
| | 4. O sistema pede ao Git a branch, a base, os commits recentes, os arquivos ainda não commitados e os mexidos contra a base, e os arquivos de cada história entre o commit em que ela começou e o último que gravou. |
| | 5. O sistema dá a cada história a coluna do Kanban (RN-14) e a cada cenário o estado que o diário registrou (RN-02). |
| | 6. O sistema devolve a foto ao caso que o incluiu. |

- **Sequências Alternativas (Fluxos Alternativos):**

**1a. A worktree não tem diário:**
1. O sistema devolve a foto sem onda e sem histórias, só com o git.
2. O caso termina.

**2a. Uma fase foi repetida (`-4-conserto-2`) ou pulada (a revisão sem achados não pede conserto):**
1. O sistema vale a execução mais recente de cada fase e não espera a fase pulada.
2. O fluxo volta ao passo 3.

**4a. O PR da onda entrou na branch base:**
1. O sistema dá o PR como feito quando o último commit do fechamento já está na base, local ou no `origin`, ou, no squash, quando o título de um commit da base tem o "(#N)" dele (RN-01). A base costuma ser a `main`, mas é a que a worktree segue.
2. O fluxo volta ao passo 5.

- **Requisitos Não-Funcionais Específicos:**
  - A foto é relida a cada 2 s, uma leitura de cada vez por pasta, e a resposta de uma pasta que já não é a escolhida é descartada (RNF-02).
  - O git é lido com `--no-optional-locks` (RNF-03), e o tamanho dos arquivos mexidos tem cache por data e tamanho.
  - Um acento ou um caractere especial no mapa ou no diário nunca derruba a leitura.

## Pontos a validar

- As trilhas paralelas gravam em `coverage/trilha-<nome>/`, com outro formato, e o painel só lê `coverage/onda-<N>/` (ideia do roteiro).

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor: os cartões da onda que vão para a Fila, o PR na branch base pelo commit ou pelo "(#N)", e o não funcional dito pelo que o sistema faz |
| 0.3 | 07/12/2026 | Segunda rodada do agente revisor, aprovado; os arquivos mexidos contra a base |
