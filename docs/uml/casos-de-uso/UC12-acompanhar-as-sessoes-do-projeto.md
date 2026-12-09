> **Estado:** em validação; a 0.2 revisada pelo agente revisor em 07/12/2026, e a 0.3, com as sessões no Kanban, revisada pelo agente revisor em 09/12/2026, a validar pelo dono · **Versão:** 0.3 · **Data:** 09/12/2026 · **Origem:** C14, C57, F4, F5, F8 e F31, a história H18.1 do mapa, o README (As sessões no Kanban), `src-tauri/src/sessoes.rs`, `subagentes.rs`, `workflows.rs`, `transcricao.rs`, `conflitos.rs`, `lib/sessoes.ts`, `lib/arvoreDaSessao.ts`, `lib/kanbanComSessoes.ts`, `components/sessoes/` e `components/painel/QuadroKanban.tsx` · **Diagrama:** [Orquestrar as sessões](diagrama-orquestrar-as-sessoes.md)

# UC12 · Acompanhar as sessões do projeto

- **Identificação:** UC12
- **Caso de uso:** Acompanhar as sessões do projeto
- **Breve descrição:** O dono vê no Kanban, num cartão por sessão, todas as sessões do Claude Code abertas em qualquer worktree do projeto: o estado, do que ela trata, o último pedido e a árvore dos agentes que ela pôs para trabalhar. Cada sessão aparece no cartão da tarefa em que trabalha, ou entre as sessões sem cartão, no topo. Escolhida uma sessão, vê o detalhe dela ao lado e o painel vai para a pasta em que ela roda.
- **Ator:** Dono do projeto (iniciador), Claude Code
- **Prioridade:** Essencial
- **Pré-Condições:** um projeto aberto (UC01) que está no git.
- **Pós-Condições:** nada muda no projeto nem nas sessões; com uma sessão escolhida, a worktree lida é a dela.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre o Kanban, que o inclui (UC19, passo 6). | 2. O sistema lê o registro que o Claude Code grava de cada sessão aberta na máquina e fica com as de qualquer worktree do projeto. |
| | 3. O sistema lê de cada sessão a conversa (título, último pedido, última fala, ações e arquivos escritos), os subagentes e os workflows em segundo plano, com os agentes de cada um. |
| | 4. O sistema mostra um cartão por sessão, com o estado (trabalhando, esperando você e o que espera, parada ou desconhecido), o título, o último pedido e a árvore dos agentes, com o passo de cada um que roda. Cada sessão fica no cartão em andamento da worktree em que ela roda (RN-23), e o cartão com uma sessão esperando o dono ganha a borda âmbar. As que não têm cartão ficam no topo do Kanban, agrupadas pelos grupos do dono (UC13) e depois por worktree. O topo conta as sessões esperando, trabalhando e paradas. |
| | 5. O sistema mostra os arquivos que mais de uma worktree do projeto está mudando, com o conflito certo marcado. |
| 6. O Dono do projeto escolhe uma sessão. | 7. O sistema passa a ler a worktree da sessão (UC02) e mostra no painel da direita, no lugar do cartão da história (UC20), o detalhe, numa aba ao lado da história e do arquivo aberto: o último pedido, a última fala do Claude, as ações recentes e os arquivos que ela escreveu, tirados da conversa dela, porque o git não sabe quem escreveu o quê quando duas sessões rodam na mesma pasta. |
| 8. O Dono do projeto escolhe um arquivo escrito. | 9. O sistema abre o diff do arquivo na aba Código (UC22). |

- **Sequências Alternativas (Fluxos Alternativos):**

**1a. O dono clica no sino do topo:**
1. O sistema abre o Kanban e escolhe a sessão que passou a esperar por último.
2. O fluxo volta ao passo 7.

**2a. Nenhuma sessão aberta no projeto:**
1. O sistema mostra o Kanban sem sessões.
2. O caso termina.

**3a. Um campo do registro ou da conversa falta ou mudou de formato:**
1. O sistema deixa o campo vazio e o estado como desconhecido, sem erro (RNF-12).
2. O fluxo volta ao passo 4.

**4a. A sessão está quieta, sem trabalhar e sem mudar de estado há mais de 1 h:**
1. O sistema recolhe o cartão no topo do Kanban, junto das encerradas (RN-07, RN-23, UC14), e não o põe no cartão da tarefa.
2. O fluxo volta ao passo 5.

**4b. A worktree da sessão tem mais de um cartão em andamento, como as histórias de uma onda do diário:**
1. O sistema põe a sessão entre as sem cartão, porque não sabe em qual delas ela trabalha (RN-23).
2. O fluxo volta ao passo 5.

**8a. O dono escolhe o cartão de uma tarefa:**
1. O sistema mostra o cartão no painel da direita (UC20), e a aba da sessão sai dele.
2. O caso termina.

**8b. O dono abre um arquivo pela busca (⌘K) com o detalhe da sessão aberto:**
1. O sistema mostra o arquivo no painel da direita, e o detalhe da sessão continua na aba dele.
2. O caso termina.

- **Requisitos Não-Funcionais Específicos:**
  - As sessões são relidas a cada 3 s, com o Kanban aberto ou não, porque o sino do topo depende delas, sem empilhar leituras (RNF-02).
  - A conversa e o jornal do workflow são lidos aos pedaços, de onde a leitura anterior parou, e só os subagentes que mexeram na última hora são abertos.
  - Da pasta das sessões só se abrem os `*.json`; os `*.key`, que são credenciais, nunca são lidos.
  - O detalhe mostra até 25 ações e 40 arquivos.

## Pontos a validar

- Os limites de 25 ações e 40 arquivos foram deduzidos de `sessoes.rs`. São da tela: a conversa guarda 40 ações e 60 arquivos, e o diagrama de classes não os carrega.
- O aviso dos arquivos em comum (passo 5) não tem cartão no mapa. Ver a lista de reavaliação do [README](../README.md).

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor: a releitura das sessões vale com a aba fechada, e o 7a entrou no passo 7, porque é o comportamento de sempre |
| 0.3 | 09/12/2026 | Onda 18 (H18.1): as sessões no Kanban, cada uma no cartão da tarefa em que trabalha (RN-23); a aba Sessões deixou de existir; o 4b, o 8a e o 8b novos, e o detalhe da sessão no painel da direita |
| 0.3 | 09/12/2026 | Revisão do agente revisor: o UC12 incluído pelo Kanban (passo 1), o detalhe da sessão no painel da direita, o 7a renumerado para 8a (o id 7a saiu na 0.2), o 8b do ⌘K e o requisito da releitura sem a aba que saiu |
