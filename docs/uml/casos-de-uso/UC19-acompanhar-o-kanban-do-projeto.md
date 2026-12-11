> **Estado:** em validação; a 0.5, com o quadro de construção, revisado pelo agente revisor em 09/12/2026, a validar pelo dono, e a 0.6, com as três raias e as sessões, revisada pelo agente revisor em 09/12/2026, a validar pelo dono, e a 0.7, com o destaque no lugar das sessões, revisada pelo agente revisor em 10/12/2026, a validar pelo dono · **Versão:** 0.7 · **Data:** 10/12/2026 · **Origem:** C03, C12, C46, C47, C49, C57, C59, F2, F6, F24, F25, F31 e F32, as histórias H15.1, H15.2, H16.1, H18.1 e H18.3 do mapa, o README (Kanban do projeto), `lib/kanbanDoProjeto.ts`, `lib/kanbanComSessoes.ts`, `lib/telemetria.ts`, `components/painel/QuadroKanban.tsx` e `useKanbanDoProjeto.ts` · **Diagrama:** [Acompanhar a entrega](diagrama-acompanhar-a-entrega.md)

# UC19 · Acompanhar o Kanban do projeto

- **Identificação:** UC19
- **Caso de uso:** Acompanhar o Kanban do projeto
- **Breve descrição:** O dono vê num quadro de três raias (Fila, Em andamento e Feita), com a etapa de cada cartão em andamento, as histórias de todas as worktrees do projeto, os branches em trabalho e os PRs que entraram na base, as tarefas do quadro de construção, quando o projeto tem um, e os cartões que o mapa põe na fila. A coluna de cada cartão sai do diário, do quadro e do git, e não de quem arrasta o cartão, e cada cartão diz de que fonte veio. O cartão em andamento em que uma sessão do Claude trabalha agora ganha o destaque (RN-23); as sessões ficam na aba Sessões (UC12).
- **Ator:** Dono do projeto
- **Prioridade:** Essencial
- **Pré-Condições:** um projeto aberto (UC01) que está no git, com a visão de Desenvolvimento escolhida no topo.
- **Pós-Condições:** nada muda no projeto; com um cartão escolhido, a worktree lida é a dele.
- **Pontos de extensão:** Conferir uma história (passo 7)
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre a aba Kanban. | 2. Include Ler a onda da worktree, para cada worktree do projeto, Include Ler o andamento do git e Include Ler o quadro de construção. |
| | 3. O sistema põe cada história do diário na coluna que o diário e o git dão (RN-14): fila, teste (vermelho), construção, revisão e conserto, validação humana ou feita, com o nome da worktree e a fonte "diário" no cartão (RN-17). |
| | 4. O sistema põe cada branch em trabalho de uma worktree sem diário em Construção, ou em Revisão e conserto quando o último commit dele está no `origin` e não há arquivo sem commit, e cada PR que entrou na base em Feita, com a fonte "git". O PR que o fechamento de um diário registrou (o `pr_url` do diário) fica de fora, porque as histórias dele já aparecem pelo diário. O branch já na base e o sem trabalho não viram cartão (UC24). |
| | 5. O sistema põe na fila os cartões das ondas que o mapa marca como "agora" ou "em seguida" e que ainda não viraram história, com a fonte "mapa". |
| | 6. O sistema mostra os cartões em três raias: a Fila; Em andamento, com a coluna (teste, construção, revisão e conserto ou validação humana) escrita no cartão como a etapa, da validação humana ao teste, e na ordem em que vieram dentro da mesma etapa; e Feita, recolhida com a conta dos cartões. O cartão em andamento em que uma sessão do Claude trabalha agora ganha o destaque, como na aba Sessões: a faixa, a borda e o estado com o ponto pulsando, verdes, ou âmbar quando ela espera o dono (RN-23). No destaque, o estado da sessão vem com o título dela. O topo conta os cartões sendo feitos agora, os que esperam o dono e as sessões que trabalham ou esperam sem um só cartão em andamento, em âmbar quando uma delas espera o dono. O sistema mostra também os arquivos que mais de uma worktree está mudando, com o conflito certo marcado. |
| 7. O Dono do projeto escolhe um cartão; Extend (o dono escolhe um cartão) Conferir uma história. | 8. O sistema passa a ler a worktree do cartão (UC02) e mostra o cartão no painel da direita. |

- **Sequências Alternativas (Fluxos Alternativos):**

**3a. A mesma história do diário está em duas worktrees:**
1. O sistema mostra a história uma vez, na worktree em que ela está mais adiantada (RN-15). A regra vale só para as histórias do diário. O cartão do branch é identificado pela pasta da worktree, e o do PR pelo commit (UC24).
2. O fluxo volta ao passo 4.

**3b. A worktree tem diário e o branch dela tem trabalho no git:**
1. O sistema mostra só os cartões do diário daquela worktree, e o branch dela não vira cartão do git.
2. O fluxo volta ao passo 4.

**3b.1a. O PR do fechamento da onda entrou na base e o branch tem commits depois do fechamento que o diário registrou:**
1. O sistema mostra também o cartão do git daquela worktree, com "trabalho depois da onda N" e os commits contados desde o fechamento, e não desde a base, onde os commits da onda nunca entram por squash. Sem commit depois do fechamento nem arquivo sem commit, não há cartão.
2. O fluxo volta ao passo 4.

**3c. O diário e o git discordam (RN-17):**
1. Quando o diário põe uma história fora de Feita, sem o PR do fechamento, e o git diz que o trabalho da worktree dela já está na base (UC24, 3a), o cartão fica na coluna do diário e avisa "o git diz que o trabalho desta worktree já está na main".
2. O fluxo volta ao passo 4.

**4a. O git não confirma que o trabalho do branch entrou, mas a base tem um commit com o código dele (UC24, 4b):**
1. O cartão fica na coluna que o git diz e avisa "pode já estar na main (#N), conferir na mão".
2. O fluxo volta ao passo 5.

**4b. O projeto tem um quadro de construção (UC26):**
1. O sistema põe cada tarefa do quadro numa coluna, com a fonte "quadro" (RN-17): a livre e a esperando na Fila, com "livre, pode pegar" ou "espera" e as dependências que faltam; a em andamento em Construção, com quem pegou e a última nota; e a feita em Feita, com o fim e o último "PR #N" que o resumo do `feito.txt` cita. A tarefa largada diz quantas vezes foi largada, e o selo "quadro" diz o arquivo do quadro.
2. O branch em trabalho e o PR na base com o código de uma tarefa em andamento ou feita (UC24) entram no cartão dela, sem cartão próprio: só o primeiro branch, e o PR da feita só quando ela não cita outro número. O segundo branch, o PR de outro número e o branch ou PR de uma tarefa livre ou esperando ficam à parte, com a fonte "git" (RN-17). A tarefa em andamento cujo PR já entrou na base avisa. A tarefa em andamento com o branch enviado ao remoto sem alteração nova vai para Revisão e conserto, e a feita com o branch ainda em trabalho fica em Feita, com o aviso de conferir na mão (RNF-04).
3. A tarefa em andamento sem nota há 3 h ou mais, contadas da última nota com data ou, sem nota nenhuma, de quando foi pega, avisa "3 h sem nota". Com notas, mas nenhuma com data, não se sabe, e não avisa. A hora com o fuso (`Z` ou `-03:00`) é lida no fuso dela.
4. O fluxo segue no passo 5.

**5a. O mapa não tem a seção "As ondas por tema":**
1. O sistema põe na fila os cartões das ondas ainda não feitas da tabela de "As ondas".
2. O fluxo volta ao passo 6.

**5b. A pasta não tem o mapa de histórias:**
1. A fila fica vazia, e o quadro mostra só os cartões do diário e do git.
2. O fluxo volta ao passo 6.

**6a. Nada anda nem espera na fila:**
1. O sistema mostra a Feita aberta, com os cartões. Ela não se recolhe sozinha quando algo passa a andar.
2. O fluxo volta ao passo 7.

**7a. O dono abre ou recolhe a Feita:**
1. O sistema mostra ou esconde os cartões dela, e a escolha vale para o projeto até ele fechar o app.
2. O fluxo volta ao passo 7.

**7b. O dono clica no estado da sessão no cartão destacado:**
1. O sistema abre a aba Sessões com o detalhe dessa sessão (UC12, 1b).
2. O caso termina.

**7c. O dono clica na conta das sessões sem cartão, no topo:**
1. O sistema abre a aba Sessões (UC12).
2. O caso termina.

**8a. O cartão é de um PR, sem worktree:**
1. A pasta lida não muda.
2. O caso termina.

- **Requisitos Não-Funcionais Específicos:**
  - As outras worktrees, o andamento do git e o mapa são lidos a cada 5 s, só com o Kanban aberto, sem empilhar leituras (RNF-02).
  - A raia Em andamento tem o dobro da largura das outras, e a Feita recolhida fica estreita, para as três caberem ao lado do inspetor.

## Pontos a validar

- O cartão não se arrasta: a coluna é sempre a que o diário ou o git dizem (RNF-04, RN-17). É o que o dono quer?
- O limite do trabalho em andamento (3 e 3, dúvida D5) ainda não aparece no quadro. É o C44, da onda 14.
- A ordem dentro de Em andamento, da validação humana ao teste, põe em cima o que está mais perto de esperar o dono. É a ordem que ele quer, ou a do método, do teste à validação?
- A Feita começa recolhida, e aberta só quando nada anda nem espera na fila; a que abriu sozinha não se recolhe sozinha. A escolha de abrir ou recolher não fica guardada no aparelho.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.1 | 07/12/2026 | Revisão do agente revisor, aprovado sem ajustes |
| 0.2 | 09/12/2026 | Onda 15: o andamento do git (UC24) incluído, a fonte de cada cartão e as fontes que discordam (RN-17) |
| 0.3 | 09/12/2026 | Revisão do agente revisor e decisões do desenvolvimento, a validar pelo dono: o 3.1 virou o passo 4, com os seguintes e as referências renumerados; o PR que o diário registrou fora do git, a RN-15 só para as histórias do diário, o branch enviado sem alteração nova, o trabalho depois da onda fechada (3b.1a), o aviso de conferir na mão (4a), o quadro sem mapa (5b) e o cartão de PR sem worktree (8a) |
| 0.4 | 09/12/2026 | Revisão do código da H15.2: a onda fechada é a do PR do fechamento na base, e o trabalho depois dela conta desde o fechamento (3b.1a) |
| 0.5 | 09/12/2026 | Onda 16 (H16.1): o quadro de construção incluído (UC26), com as tarefas nas colunas, o branch e o PR da tarefa no cartão dela e as 3 h sem nota (4b) |
| 0.5 | 09/12/2026 | Revisão do agente revisor: o segundo branch e o PR de outro número à parte, o PR que só o resumo do fim cita, as notas sem data e o fuso (4b) |
| 0.6 | 09/12/2026 | Onda 18 (H18.1): as três raias, com a etapa no cartão em andamento, a sessão no cartão (UC12, RN-23), o cartão ao lado no lugar do detalhe da sessão (passo 8) e a Feita recolhida ou aberta (6a, 7a); o UC12 incluído no passo 6 |
| 0.6 | 09/12/2026 | Revisão do agente revisor: o Include do UC12 no passo 6, a escolha da Feita como 7a (ação do dono), e a Feita que abriu sozinha não se recolhe sozinha (6a) |
| 0.7 | 10/12/2026 | Onda 18 (H18.3, F32): as sessões saíram do Kanban e voltaram à aba delas (UC12); o cartão em andamento ganha o destaque da sessão que trabalha nele (passo 6, RN-23), e o 7b e o 7c levam à aba Sessões; o UC12 deixou de ser incluído |
| 0.7 | 10/12/2026 | Revisão do agente revisor: a breve descrição sem a sessão no cartão, o 6b e o 6c renumerados para 7b e 7c (ações do dono depois do passo 6, como o 7a), as sessões que trabalham ou esperam no lugar de "ativas", e a faixa e o título da sessão no destaque |
