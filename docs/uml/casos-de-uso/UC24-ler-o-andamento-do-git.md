> **Estado:** rascunho, para o agente revisor · **Versão:** 0.1 · **Data:** 09/12/2026 · **Origem:** C46, C47 e C48, F24 e F25, as histórias H15.1, H15.2 e H15.4 do mapa · **Diagrama:** [Acompanhar a entrega](diagrama-acompanhar-a-entrega.md)

# UC24 · Ler o andamento do git

- **Identificação:** UC24
- **Caso de uso:** Ler o andamento do git
- **Breve descrição:** Lê do git, que todo projeto tem, o que está em trabalho e o que já entrou na base: cada worktree num branch de trabalho, com os commits que a base não tem, os arquivos sem commit e se o branch foi enviado ao remoto, e os PRs que entraram na base nos últimos 14 dias. É incluído pelo Kanban (UC19) e pelo diagnóstico (UC03), e vale para o projeto sem diário de onda.
- **Ator:** nenhum (caso incluído); fornece a informação o Git
- **Prioridade:** Essencial
- **Pré-Condições:** um projeto aberto (UC01) que está no git.
- **Pós-Condições:** quem incluiu o caso tem o andamento do projeto; nada muda no projeto.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| | 1. Este caso de uso começa quando outro caso pede o andamento do projeto, e o sistema acha a base: a `main` (ou a `master` do legado), local ou no `origin`, a que tiver a outra dentro dela. |
| | 2. O sistema pede ao Git as worktrees do repositório e deixa de fora a que está na base e a destacada, sem branch. |
| | 3. Para cada worktree que sobra, o sistema conta os commits que a base não tem e os arquivos alterados sem commit, e vê se o último commit do branch também está no `origin`. |
| | 4. O sistema tira do nome do branch o código e o título: `feature/e6-1-catalogo-dos-postos` dá o código "E6.1" e o título "catalogo dos postos". |
| | 5. O sistema pede ao Git os commits da base dos últimos 14 dias com "(#N)" no fim do título, o PR que entrou por squash, e tira de cada um o número, o código entre parênteses antes dele, quando há, e o título sem o tipo do commit. |
| | 6. O sistema devolve o andamento ao caso que o incluiu, com a fonte "git" em cada item (RN-17). |

- **Sequências Alternativas (Fluxos Alternativos):**

**3a. O merge do branch na base não muda nenhum arquivo:**
1. O sistema marca o branch como já na base, porque o trabalho dele entrou, quase sempre por squash, e o PR dele aparece pelo passo 5.
2. O fluxo volta ao passo 4.

**3b. O branch não tem commit fora da base nem arquivo alterado:**
1. O sistema marca o branch como sem trabalho ainda.
2. O fluxo volta ao passo 4.

**4a. O nome do branch não começa por um código:**
1. O código é o nome do branch sem o tipo (`fix/grafia-durval-de-goes` dá "grafia-durval-de-goes"), e o título é o mesmo nome com espaços.
2. O fluxo volta ao passo 5.

**5a. O commit da base vem de um merge do GitHub ("Merge pull request #N from ..."):**
1. O sistema lê o número do PR no começo do título.
2. O fluxo volta ao passo 6.

- **Requisitos Não-Funcionais Específicos:**
  - O git é lido com `--no-optional-locks` (RNF-03), e o teste de merge (`merge-tree`) não toca em nenhuma worktree.
  - O andamento fica guardado por 15 s, porque são umas cinco chamadas ao git por worktree, e a leitura nunca empilha (RNF-02).
  - O painel não chama a rede: o PR aberto no GitHub não é lido, e o branch enviado aparece como enviado, sem número de PR (RNF-10).

## Pontos a validar

- Os 14 dias de PRs na base bastam para "o que foi finalizado", ou o dono quer a onda inteira, ou um número fixo de PRs?
- O branch enviado ao remoto vai para Revisão e conserto. Num projeto em que o próprio agente faz o merge, enviado quase sempre quer dizer PR aberto esperando o CI. É essa a coluna?

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 09/12/2026 | Primeira versão, da onda 15 (C46 a C48) |
