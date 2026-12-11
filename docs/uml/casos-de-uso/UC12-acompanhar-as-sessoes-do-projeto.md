> **Estado:** em validação; a 0.2 revisada pelo agente revisor em 07/12/2026, a 0.3, com as sessões no Kanban, desfeita a pedido do dono, e a 0.4, com a aba Sessões de volta, revisada pelo agente revisor em 10/12/2026, a validar pelo dono · **Versão:** 0.4 · **Data:** 10/12/2026 · **Origem:** C14, C59, F4, F5, F8 e F32, a história H18.3 do mapa, o README (Sessões), `src-tauri/src/sessoes.rs`, `subagentes.rs`, `workflows.rs`, `transcricao.rs`, `conflitos.rs`, `lib/sessoes.ts`, `lib/arvoreDaSessao.ts` e `components/sessoes/` · **Diagrama:** [Orquestrar as sessões](diagrama-orquestrar-as-sessoes.md)

# UC12 · Acompanhar as sessões do projeto

- **Identificação:** UC12
- **Caso de uso:** Acompanhar as sessões do projeto
- **Breve descrição:** O dono vê, num cartão por sessão, todas as sessões do Claude Code abertas em qualquer worktree do projeto: o estado, do que ela trata, o último pedido e a árvore dos agentes que ela pôs para trabalhar. Escolhida uma sessão, vê o detalhe dela e o painel vai para a pasta em que ela roda.
- **Ator:** Dono do projeto (iniciador), Claude Code
- **Prioridade:** Essencial
- **Pré-Condições:** um projeto aberto (UC01) que está no git.
- **Pós-Condições:** nada muda no projeto nem nas sessões; com uma sessão escolhida, a worktree lida é a dela.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre a aba Sessões. | 2. O sistema lê o registro que o Claude Code grava de cada sessão aberta na máquina e fica com as de qualquer worktree do projeto. |
| | 3. O sistema lê de cada sessão a conversa (título, último pedido, última fala, ações e arquivos escritos), os subagentes e os workflows em segundo plano, com os agentes de cada um. |
| | 4. O sistema mostra um cartão por sessão, com o estado (trabalhando, esperando você e o que espera, parada ou desconhecido), o título, o último pedido e a árvore dos agentes, com o passo de cada um que roda. Os cartões ficam agrupados pelos grupos do dono (UC13) e depois por worktree. |
| | 5. O sistema mostra os arquivos que mais de uma worktree do projeto está mudando, com o conflito certo marcado. |
| 6. O Dono do projeto escolhe uma sessão. | 7. O sistema passa a ler a worktree da sessão (UC02) e mostra ao lado o detalhe: o último pedido, a última fala do Claude, as ações recentes e os arquivos que ela escreveu, tirados da conversa dela, porque o git não sabe quem escreveu o quê quando duas sessões rodam na mesma pasta. |
| 8. O Dono do projeto escolhe um arquivo escrito. | 9. O sistema abre o diff do arquivo na aba Código (UC22). |

- **Sequências Alternativas (Fluxos Alternativos):**

**1a. O dono clica no sino do topo:**
1. O sistema escolhe a sessão que passou a esperar por último.
2. O fluxo volta ao passo 7.

**1b. O dono clica no estado da sessão no cartão de uma tarefa do Kanban (UC19, 7b):**
1. O sistema abre a aba Sessões e escolhe essa sessão.
2. O fluxo volta ao passo 7.

**2a. Nenhuma sessão aberta no projeto:**
1. O sistema mostra a aba sem cartões.
2. O caso termina.

**3a. Um campo do registro ou da conversa falta ou mudou de formato:**
1. O sistema deixa o campo vazio e o estado como desconhecido, sem erro (RNF-12).
2. O fluxo volta ao passo 4.

**4a. A sessão está quieta, sem trabalhar e sem mudar de estado há mais de 1 h:**
1. O sistema recolhe o cartão no fim da lista (RN-07).
2. O fluxo volta ao passo 5.

- **Requisitos Não-Funcionais Específicos:**
  - As sessões são relidas a cada 3 s, com a aba aberta ou não, porque o sino do topo depende delas, sem empilhar leituras (RNF-02).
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
| 0.4 | 10/12/2026 | Onda 18 (H18.3, F32): a aba Sessões voltou, como na 0.2, a pedido do dono, e saíram o 4b, o 8a e o 8b; o 1b novo, do destaque no cartão do Kanban para a sessão |
