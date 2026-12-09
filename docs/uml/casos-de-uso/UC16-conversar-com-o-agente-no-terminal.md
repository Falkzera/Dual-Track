> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.2 · **Data:** 07/12/2026 · **Origem:** C02 e F0, o README (Terminal), `src-tauri/src/pty.rs`, `rules.rs`, `components/TerminalIntegrado.tsx`, `GavetaInferior.tsx` e `components/painel/useContextoDoAgente.ts` · **Diagrama:** [Conversar com o agente](diagrama-conversar-com-o-agente.md)

# UC16 · Conversar com o agente no terminal

- **Identificação:** UC16
- **Caso de uso:** Conversar com o agente no terminal
- **Breve descrição:** Na gaveta de baixo, o dono usa um terminal de verdade, com o shell de login aberto na worktree lida, e conversa nele com o agente de IA. "Claude com contexto" abre o Claude Code já com a visão do produto, o "para quem", os limites do agente e os cenários da história escolhida.
- **Ator:** Dono do projeto (iniciador), Agente de IA
- **Prioridade:** Essencial
- **Pré-Condições:** o app rodando como desktop e um projeto aberto (UC01).
- **Pós-Condições:** o terminal continua vivo na pasta em que abriu (a worktree lida naquela hora), mesmo com a gaveta escondida, com o agente aberto nele.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre o terminal, pelo topo ou com ⌘\`. | 2. O sistema abre um terminal com o shell de login na worktree lida, nas cores do tema. |
| 3. O Dono do projeto pede "Claude com contexto". | 4. O sistema monta o contexto: a visão e o "para quem" do documento de produto, os limites do agente (UC18), sem o marcador de bloqueio, e os cenários da história escolhida. |
| | 5. O sistema grava o contexto num arquivo temporário, fora do projeto, e roda no terminal `claude --append-system-prompt-file <arquivo>`. |
| 6. O Dono do projeto conversa com o Agente de IA no terminal. | 7. O sistema passa ao terminal o que o dono digita e mostra o que o agente responde. |

- **Sequências Alternativas (Fluxos Alternativos):**

**3a. O dono abre o Codex ou o Antigravity CLI:**
1. O sistema roda `codex` ou `agy` no terminal, sem o arquivo de contexto.
2. O fluxo volta ao passo 6.

**3b. O dono só usa o shell:**
1. O sistema roda no shell o que o dono digita, como qualquer terminal.
2. O caso termina quando o dono fecha a gaveta ou o app.

**4a. O documento de produto não tem a seção Visão:**
1. O contexto leva o aviso de que a pasta lida não tem a Visão no documento de produto.
2. O fluxo volta ao passo 5.

**6a. O dono troca a worktree lida com o terminal aberto:**
1. O shell continua na pasta em que abriu, para não matar o agente que roda nele, e o sistema avisa "sessão aberta em outra worktree".
2. Se o dono reabre o terminal, o sistema encerra a sessão e abre um shell novo na worktree escolhida, e o fluxo volta ao passo 3. Senão, volta ao passo 6.

**6b. O agente pede a atenção do dono (o sino do Claude Code ou o aviso do Codex):**
1. A aba do terminal pulsa até o dono olhar.
2. O fluxo volta ao passo 6.

**7a. O dono troca o tema com o terminal aberto:**
1. O sistema troca as cores do terminal sem matar o shell.
2. O fluxo volta ao passo 6.

- **Requisitos Não-Funcionais Específicos:**
  - O terminal fica montado mesmo com a gaveta escondida, para não morrer, e cada terminal tem a sua trava.
  - Ao fechar o app, todos os terminais que ele abriu se encerram.
  - No modo navegador não há terminal.

## Pontos a validar

- A oportunidade da história vai vazia no contexto, apesar de o mapa ligar cada cartão a uma oportunidade (dívida do roteiro).
- O texto dos documentos do projeto vai para o agente como instrução de sistema. O C43 (onda 13) propõe avisar o trecho que tenta dar ordem ao agente.
- Este é o único lugar em que o painel executa um comando sozinho: os pedidos do UC04, do UC11 e do UC14 só colam e esperam o Enter.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor: o 6a, da troca de worktree com o terminal aberto, o 6b, do sino, e a pós-condição na pasta em que o terminal abriu |
