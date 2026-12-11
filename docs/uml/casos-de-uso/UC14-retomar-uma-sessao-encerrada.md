> **Estado:** em validação; a 0.1 revisada pelo agente revisor em 07/12/2026, a 0.2, com as encerradas no Kanban, desfeita a pedido do dono, e a 0.3, com as encerradas de volta no fim da aba Sessões, revisada pelo agente revisor em 10/12/2026, a validar pelo dono · **Versão:** 0.3 · **Data:** 10/12/2026 · **Origem:** C26, C59, F4 e as histórias H9.2 e H18.3, `src-tauri/src/encerradas.rs`, `lib/sessoesArrumadas.ts` (`comandoParaRetomar`) e `components/sessoes/SessoesEncerradas.tsx` · **Diagrama:** [Orquestrar as sessões](diagrama-orquestrar-as-sessoes.md)

# UC14 · Retomar uma sessão encerrada

- **Identificação:** UC14
- **Caso de uso:** Retomar uma sessão encerrada
- **Breve descrição:** O dono vê as sessões do projeto que terminaram nas últimas 8 horas e retoma uma no terminal integrado, na pasta em que ela começou. O comando fica no terminal à espera do Enter.
- **Ator:** Dono do projeto (iniciador), Claude Code
- **Prioridade:** Importante
- **Pré-Condições:** um projeto aberto (UC01) e a aba Sessões aberta (UC12).
- **Pós-Condições:** o terminal integrado tem o comando que retoma a conversa, sem executar.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre as encerradas, recolhidas no fim da aba Sessões. | 2. O sistema procura as conversas do Claude Code encerradas no projeto (RN-10): mexidas nas últimas 8 h, sem processo aberto que as registre, numa pasta que ainda existe e é do projeto. |
| | 3. O sistema mostra cada uma com o título, o último pedido, a worktree, a branch e há quanto tempo mexeu. |
| 4. O Dono do projeto clica em "Retomar aqui" numa delas. | 5. O sistema abre o terminal integrado e cola nele `cd '<pasta em que ela começou>' && claude --resume <id>`, sem executar. |
| 6. O Dono do projeto confere e aperta Enter (UC16). | |

- **Sequências Alternativas (Fluxos Alternativos):**

**2a. Nenhuma conversa se encaixa:**
1. O sistema não mostra encerradas.
2. O caso termina.

**5a. A conversa é de outra pasta de configuração do Claude Code:**
1. O sistema põe `CLAUDE_CONFIG_DIR=<pasta>` antes do `claude --resume`.
2. O fluxo volta ao passo 6.

- **Requisitos Não-Funcionais Específicos:**
  - As encerradas são relidas a cada 30 s, só com a aba aberta, e cada conversa encerrada é lida uma vez.
  - A pasta "/p/app-velho" começa como "/p/app" e não é do projeto "/p/app" (o cenário da H9.2).

## Pontos a validar

- A pasta do `--resume` é a em que a conversa começou, e não a da última resposta, que pode estar noutra depois de um `cd` (decisão do `src-tauri/src/agent.md`).

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.1 | 07/12/2026 | Revisão do agente revisor, aprovado sem ajustes |
| 0.2 | 09/12/2026 | Onda 18 (H18.1): as encerradas ficam recolhidas no topo do Kanban, porque a aba Sessões deixou de existir |
| 0.3 | 10/12/2026 | Onda 18 (H18.3, F32): as encerradas voltaram ao fim da aba Sessões, como na 0.1 |
