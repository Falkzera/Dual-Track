> **Estado:** em validação, revisado pelo agente revisor em 09/12/2026 · **Versão:** 0.2 · **Data:** 09/12/2026 · **Origem:** C46, C47 e C48, F24 e F25, as histórias H15.1, H15.2 e H15.4 do mapa · **Diagrama:** [Acompanhar a entrega](diagrama-acompanhar-a-entrega.md)

# UC24 · Ler o andamento do git

- **Identificação:** UC24
- **Caso de uso:** Ler o andamento do git
- **Breve descrição:** Lê do git, que todo projeto tem, o que está em trabalho e o que já entrou na base: cada worktree num branch de trabalho, com os commits que a base não tem, os arquivos sem commit e se o branch foi enviado ao remoto, e os PRs que entraram na base nos últimos 14 dias. É incluído pelo Kanban (UC19) e pelo diagnóstico (UC03), e serve ao projeto sem diário e à comparação com o diário (RN-17).
- **Ator:** nenhum (caso incluído); fornece a informação o Git
- **Prioridade:** Essencial
- **Pré-Condições:** um projeto aberto (UC01).
- **Pós-Condições:** quem incluiu o caso tem o andamento do projeto; nada muda no projeto.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| | 1. Este caso de uso começa quando outro caso pede o andamento do projeto, e o sistema acha a base, a `main` ou a `master`, local ou no `origin`. Entre a local e a do `origin`, vale a mais nova quando uma tem a outra dentro, e a local quando divergiram. |
| | 2. O sistema pede ao Git as worktrees do repositório e deixa de fora a que está na base, a destacada, sem branch, e a principal bare. |
| | 3. O sistema pega a próxima worktree que sobrou, conta os commits que a base não tem e os arquivos sem commit, mudados ou novos, e vê se o último commit do branch também está no `origin`. |
| | 4. O sistema tira do nome do branch o código e o título. Cai sempre o que vem antes da primeira `/`, seja qual for a palavra (`feature`, `fix`, `claude` ou o nome de uma pessoa). Do resto, o código é o começo com até 3 letras, um número e, se houver, um segundo número, seguido de `-`, e o título é o que sobra, com `-` virando espaço. `feature/e6-1-cadastro-de-clientes` dá o código "E6.1" e o título "cadastro de clientes"; `h15-1` vira "H15.1", e `c47` vira "C47". |
| | 5. O sistema repete os passos 3 e 4 até não sobrar worktree. |
| | 6. O sistema lê o log da base com `--first-parent`, para não pegar os commits de dentro de um merge, e fica com os commits dos últimos 14 dias que têm "(#N)" no fim do título, os PRs que entraram por squash. De cada um tira o número, o código e o título sem o tipo do commit. O código é o trecho entre parênteses logo antes do "(#N)", quando tem o formato do passo 4, como "(E7.3)". O escopo de `feat(web):` e um "(parte 2)" não contam. |
| | 7. O sistema devolve o andamento ao caso que o incluiu, com a fonte "git" em cada item (RN-17). O branch é identificado pela pasta da worktree, e o PR pelo commit, nunca pelo número, porque o mesmo "(#1)" pode aparecer duas vezes numa main. |

- **Sequências Alternativas (Fluxos Alternativos):**

**1a. Não há `main` nem `master`, local ou no `origin`, ou a pasta não está no git:**
1. O andamento volta vazio, sem base, e quem incluiu trata o andamento como não reconhecido.
2. O caso termina.

**3a. O trabalho do branch já está na base:**
1. O sistema dá o trabalho como na base em dois casos. O merge do branch na base não muda nenhum arquivo, ou o diff inteiro do branch desde que saiu da base (`git diff <merge-base> <branch>`) tem o mesmo `patch-id --stable` de um commit da base, entre os 300 últimos depois do ponto de saída. O segundo cobre o caso comum em que outro PR mudou as mesmas linhas na base depois do squash, que o primeiro sozinho erraria.
2. O branch não vira item, e o trabalho dele aparece pelo PR, no passo 6.
3. O fluxo volta ao passo 5.

**3b. O branch não tem commit fora da base nem arquivo sem commit:**
1. O sistema marca o branch como sem trabalho ainda, e ele não vira item.
2. O fluxo volta ao passo 5.

**4a. O nome do branch não começa por um código:**
1. O código e o título são o próprio nome, sem o que vem antes da primeira `/`, e o título troca `-` por espaço. `fix/grafia-do-titulo` dá o código "grafia-do-titulo" e o título "grafia do titulo". Número puro, como `31-2`, não é código.
2. O fluxo volta ao passo 5.

**4b. O git não confirma que o trabalho entrou (3a), mas a base tem um commit `(<código do branch>) (#N)`:**
1. O branch continua em trabalho, com o aviso "pode já estar na main (#N), conferir na mão", e o Kanban o põe na coluna que o git diz. O painel não decide sozinho (RNF-04).
2. O fluxo volta ao passo 5.

**6a. O commit da base é um merge do GitHub ("Merge pull request #N from dono/branch"):**
1. O sistema lê o número do PR no começo do título e tira o código e o título do nome do branch, pela regra do passo 4.
2. O fluxo volta ao passo 6, no commit seguinte.

**6b. O título do commit não tem código antes do "(#N)":**
1. O PR se chama "#N", com o título sem o tipo do commit.
2. O fluxo volta ao passo 6, no commit seguinte.

- **Requisitos Não-Funcionais Específicos:**
  - O git é lido com `--no-optional-locks` (RNF-03). O teste de merge (`merge-tree --write-tree`) grava os objetos numa pasta temporária fora do projeto, com o repositório como alternativo, e não toca em nenhuma worktree nem em `.git/objects`.
  - O andamento fica guardado por 15 s, porque são várias chamadas ao git por worktree, e a leitura nunca empilha (RNF-02).
  - O painel não chama a rede: o PR aberto no GitHub não é lido, e o branch enviado aparece como enviado, sem número de PR (RNF-10).

## Pontos a validar

- O painel nunca faz `fetch`. O PR já aceito no GitHub fica "enviado ao remoto" até alguém buscar o `origin`.
- Só os PRs dos últimos 14 dias aparecem. Bastam para "o que foi finalizado", ou o dono quer a onda inteira, ou um número fixo de PRs?
- O branch enviado ao remoto, sem alteração nova, vai para Revisão e conserto. É uma dedução do painel, a validar com o dono. Num projeto em que o próprio agente faz o merge, enviado quase sempre quer dizer PR aberto esperando o CI.
- A worktree principal bare fica fora, como a destacada.
- Quando a `main` local e a do `origin` divergiram, vale a local.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 09/12/2026 | Primeira versão, da onda 15 (C46 a C48) |
| 0.2 | 09/12/2026 | Revisão do agente revisor e decisões do desenvolvimento, a validar pelo dono: o teste de merge fora de `.git/objects`, o trabalho na base também pelo `patch-id` (3a) e o aviso de conferir na mão (4b), a regra do código e do título, o log com `--first-parent`, o PR sem código (6b), a identidade pela pasta e pelo commit, a base que não existe (1a), os alternativos que pulavam para o passo 4 e agora seguem para a próxima worktree, e os casos de borda nos pontos a validar |
