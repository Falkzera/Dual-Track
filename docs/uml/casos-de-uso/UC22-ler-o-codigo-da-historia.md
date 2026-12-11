> **Estado:** em validação; a 0.2 revisada pelo agente revisor em 07/12/2026, e a 0.3, com o arquivo do ⌘K fora do Kanban e dos Testes, revisada pelo agente revisor em 10/12/2026, a validar pelo dono · **Versão:** 0.3 · **Data:** 10/12/2026 · **Origem:** C05, C27, C59, F0 e F15, a história H18.3, o README (Código), `components/DraculaCodeViewer.tsx`, `components/painel/useLeituraDaWorktree.ts`, `PaletaDeComandos.tsx`, `lib/codigo.ts`, `src-tauri/src/files.rs` e `worktree_files.rs` · **Diagrama:** [Acompanhar a entrega](diagrama-acompanhar-a-entrega.md)

# UC22 · Ler o código da história

- **Identificação:** UC22
- **Caso de uso:** Ler o código da história
- **Breve descrição:** Na aba Código, o dono lê os arquivos que a onda mexeu e os documentos, cada um como arquivo, diff ou commit, colorido pela gramática do VS Code no tema da tela. Com "Seguir" ligado, o arquivo aberto acompanha o último que o agente gravou.
- **Ator:** Dono do projeto (iniciador), Git
- **Prioridade:** Importante
- **Pré-Condições:** um projeto aberto (UC01), com a visão de Desenvolvimento escolhida no topo.
- **Pós-Condições:** nada muda no projeto.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre a aba Código. | 2. Include Ler a onda da worktree. |
| | 3. O sistema mostra a árvore dos arquivos que a onda mexeu, agrupados por pasta e com o ponto de cada um (novo, editando, salvo), e a dos documentos de `docs/`. |
| 4. O Dono do projeto escolhe um arquivo e o modo (arquivo, diff ou commit). | 5. O sistema pede ao Git o arquivo, o diff do que ainda não foi commitado (ou, sem mudança pendente, o último commit que mexeu nele) ou o commit, sem sair da worktree lida. |
| | 6. O sistema mostra o conteúdo colorido pela gramática da linguagem, no Dracula escolhido no tema escuro ou no Alucard no tema claro, com o fundo de diff nas linhas que mudaram. |

- **Sequências Alternativas (Fluxos Alternativos):**

**1a. O dono busca o arquivo com ⌘K de outra aba:**
1. O sistema lista os arquivos mexidos na worktree que casam com o que o dono digita.
2. O dono escolhe um. Com o Kanban ou os Testes no centro, o sistema abre o arquivo no painel da direita; com uma aba que não tem esse painel (as Sessões ou as visões de Requisitos), abre a aba Código com ele.
3. O fluxo volta ao passo 5.

**4a. O dono busca o arquivo com ⌘K:**
1. O sistema lista os arquivos mexidos na worktree que casam com o que o dono digita.
2. O dono escolhe um, e o fluxo volta ao passo 5.

**4b. O dono liga "Seguir":**
1. A cada leitura, o sistema abre o último arquivo que o agente mexeu, menos quando um commit está aberto, e escolhe a história do passo que roda.
2. O fluxo volta ao passo 5.

**5a. O caminho sai da worktree, ou é um link simbólico que leva para fora dela:**
1. O sistema recusa a leitura.
2. A operação é cancelada.

**6a. O arquivo é de uma linguagem que o sistema não conhece:**
1. O sistema mostra as linhas inteiras, na cor do texto do tema, sem erro.
2. O caso termina.

- **Requisitos Não-Funcionais Específicos:**
  - O arquivo aberto é relido a cada 1,5 s, e enquanto a versão nova é colorida, a linha que não mudou fica com a cor de antes.
  - O colorido só carrega quando a aba colore o primeiro arquivo, e cada linguagem quando aparece.
  - A aba só lê: editar é do terminal (o "Fora do escopo" da H9.3).
  - O arquivo, o diff e o commit mostram só as primeiras 450 linhas, com o aviso do corte.

## Pontos a validar

- O caso lê o que a onda mexeu na worktree, e não só a história. O nome **deve** passar a "Ler o código da onda"? O ID UC22 fica o mesmo.
- O diff por história, lado a lado e com comentário por linha (o Monaco), está nas ideias do roteiro, sem cartão.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor: o diff do que não foi commitado no passo 5, o limite de 450 linhas e a pergunta do nome |
| 0.3 | 10/12/2026 | Onda 18 (H18.3), pela revisão do agente revisor: o arquivo do ⌘K escolhido numa aba sem o painel da direita abre no Código, em vez de sumir (1a); na segunda rodada, a regra saiu do 4a, em que a aba Código já está aberta, para o 1a, a busca de outra aba |
