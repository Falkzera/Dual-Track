> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.2 · **Data:** 07/12/2026 · **Origem:** C16 e F10, o README ("Como o painel acha o projeto"), `src-tauri/src/projeto.rs`, `src/App.tsx` (`abrirProjeto`) e `components/projeto/BoasVindas.tsx` · **Diagrama:** [Começar](diagrama-comecar.md)

# UC01 · Abrir um projeto

- **Identificação:** UC01
- **Caso de uso:** Abrir um projeto
- **Breve descrição:** O dono escolhe a pasta de um projeto, como no VS Code, e o painel passa a acompanhar o repositório inteiro dela: as worktrees, as branches, as sessões e os documentos. Os projetos abertos por último ficam guardados para voltar com um clique.
- **Ator:** Dono do projeto (iniciador), macOS, Git
- **Prioridade:** Essencial
- **Pré-Condições:** o app está aberto.
- **Pós-Condições:** o projeto escolhido é o projeto atual e está no topo dos recentes, guardados na pasta de configuração do app; todas as leituras do painel passam a ser dele.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto pede para abrir uma pasta, nas boas-vindas ou no menu do projeto. | 2. O sistema mostra a janela de escolher pasta do macOS. |
| 3. O Dono do projeto escolhe a pasta do projeto. | 4. O sistema pede ao Git a worktree principal da pasta e abre o repositório por ela, mesmo quando a pasta escolhida é uma subpasta ou outra worktree. |
| | 5. O sistema guarda o projeto como o atual e no topo dos recentes. |
| | 6. O sistema mostra o nome do projeto no canto esquerdo do topo e passa a ler a worktree sugerida (UC02). |
| | 7. Include Diagnosticar o projeto. |

- **Sequências Alternativas (Fluxos Alternativos):**

**1a. O dono reabre um projeto recente:**
1. O sistema lista os projetos abertos por último, sem os que já tinham sumido do disco quando o app abriu.
2. O Dono do projeto escolhe um deles.
3. O fluxo volta ao passo 5.

**1a.2a. O projeto pedido nunca foi aberto pela janela de escolher pasta:**
1. O sistema recusa a reabertura e nada muda (RN-06). A tela só lista os recentes, e esta é a guarda da ponte com a tela para o pedido que chegue de outro jeito.
2. A operação é cancelada.

**1a.2b. A pasta do recente sumiu depois que o app abriu:**
1. O sistema avisa que a pasta não existe mais, e o projeto atual continua o mesmo.
2. A operação é cancelada.

**3a. O dono fecha a janela sem escolher:**
1. O projeto atual continua o mesmo.
2. A operação é cancelada.

**4a. A pasta não está no git:**
1. O sistema abre a pasta mesmo assim, sem worktrees, branches, Kanban e sessões.
2. O fluxo volta ao passo 5.

- **Requisitos Não-Funcionais Específicos:**
  - Abrir a janela e ler o git não congela a tela (RNF-01): o comando é assíncrono.
  - A lista guarda até 8 projetos recentes (`GUARDADOS` em `projeto.rs`).

## Pontos a validar

- O limite de 8 recentes foi deduzido do código. É a regra que o dono quer?
- O diagnóstico abre a cada abertura de projeto (passo 7). Ver o ponto do [diagrama](diagrama-comecar.md).

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor: o alternativo 1a.2b, da pasta que sumiu, e o 1a.2a marcado como guarda |
