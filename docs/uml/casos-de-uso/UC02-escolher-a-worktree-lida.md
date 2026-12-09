> **Estado:** em validação, revisado pelo agente revisor em 09/12/2026 · **Versão:** 0.5 · **Data:** 09/12/2026 · **Origem:** C10, C47, F6 e F24, a história H15.3 do mapa, o README, `src-tauri/src/worktree.rs`, `components/painel/usePastaLida.ts` e `lib/pastas.ts` · **Diagrama:** [Começar](diagrama-comecar.md)

# UC02 · Escolher a worktree lida

- **Identificação:** UC02
- **Caso de uso:** Escolher a worktree lida
- **Breve descrição:** O dono escolhe, entre as worktrees do projeto aberto, a pasta que o painel lê. Sem escolha, o painel lê a worktree com o diário de onda mais recente, ou, sem diário em nenhuma, a worktree em dia com a base, e avisa quando a onda anda noutra worktree do mesmo repositório.
- **Ator:** Dono do projeto (iniciador), Git, Workflow das ondas
- **Prioridade:** Importante
- **Pré-Condições:** um projeto aberto (UC01) que está no git.
- **Pós-Condições:** a worktree escolhida é a lida e fica guardada no aparelho; o Kanban da onda, o código, os testes e os requisitos passam a ser dela.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre a lista de worktrees no topo. | 2. O sistema lista as worktrees do projeto que o Git conhece, com a branch e a onda do diário de cada uma, e marca a sugerida, a de diário mais recente. |
| 3. O Dono do projeto escolhe uma worktree. | 4. O sistema confere que ela é uma worktree do projeto aberto e passa a lê-la. |
| | 5. O sistema guarda a escolha no aparelho. |

- **Sequências Alternativas (Fluxos Alternativos):**

**1a. O painel abre o projeto, e o dono não escolheu nada nesta abertura:**
1. O sistema lê a worktree que o dono escolheu na tela numa abertura anterior, menos quando ela não tem onda e outra worktree tem; nesse caso lê a de diário mais recente.
2. Sem escolha guardada, o sistema lê a sugerida (passo 2 e 2a). Só a pasta escolhida pelo dono na tela fica guardada para a próxima abertura. A pasta que o painel escolhe sozinho não conta como escolha, para o projeto não ficar preso na principal parada num branch antigo.
3. O caso termina.

**1b. O dono clica numa sessão (UC12) ou num cartão do Kanban (UC19):**
1. O sistema passa a ler a worktree da sessão ou do cartão.
2. O fluxo volta ao passo 5.

**2a. Nenhuma worktree tem diário de onda:**
1. A sugerida é a worktree mais perto da base: a com menos commits atrás dela e, no empate, menos commits a mais. Sem main nem master, a principal.
2. O fluxo volta ao passo 3.

**4a. A pasta pedida não é uma worktree do projeto aberto:**
1. O sistema não lê nada dela e lê a worktree sugerida no lugar.
2. O caso termina.

**4b. A onda anda noutra worktree do mesmo repositório:**
1. Quando o diário de outra worktree gravou há até 15 min e mais recente que o da lida, o sistema avisa em que worktree a onda está andando.
2. O fluxo volta ao passo 5.

- **Requisitos Não-Funcionais Específicos:**
  - O git é lido com `--no-optional-locks` (RNF-03), e um link simbólico não leva a leitura para fora da worktree.
  - A lista de worktrees é relida a cada 10 s.

## Pontos a validar

- O aviso da onda noutra worktree (4b) foi deduzido de `lib/pastas.ts`. Ele **deve** levar o dono para lá, ou só avisar, como hoje?

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor: o fim do 4a, os 15 min do 4b e a releitura a cada 10 s |
| 0.3 | 09/12/2026 | Onda 15 (H15.3): sem diário, a sugerida é a worktree em dia com a base, e não a principal parada num branch antigo |
| 0.4 | 09/12/2026 | Revisão do agente revisor e decisões do desenvolvimento, a validar pelo dono: o 1c virou o 2a, desvio do passo 2, e o 1a diz que só a pasta escolhida pelo dono na tela fica guardada para a próxima abertura |
| 0.5 | 09/12/2026 | Segunda revisão do código: no 2a, a sugerida é a worktree mais perto da base, e não só a que tem a ponta dela, porque depois de um fetch noutra worktree nenhuma tinha a ponta e o painel voltava para a principal parada; a principal fica para o projeto sem main nem master |
