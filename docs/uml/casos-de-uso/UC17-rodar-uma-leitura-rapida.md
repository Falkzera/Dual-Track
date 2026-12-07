> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.2 · **Data:** 07/12/2026 · **Origem:** C02, a regra 2 do CLAUDE.md, o README (Leitura rápida), `src-tauri/src/readonly_terminal.rs`, `lib.rs` (`run_terminal_command`) e `rules.rs` · **Diagrama:** [Conversar com o agente](diagrama-conversar-com-o-agente.md)

# UC17 · Rodar uma leitura rápida

- **Identificação:** UC17
- **Caso de uso:** Rodar uma leitura rápida
- **Breve descrição:** O dono roda um comando de leitura na worktree lida (git status, log, diff, ls, grep) sem abrir um shell. O sistema só executa o que não escreve nada e o que não bate nos limites do agente.
- **Ator:** Dono do projeto
- **Prioridade:** Importante
- **Pré-Condições:** um projeto aberto (UC01) e a aba Leitura rápida aberta na gaveta de baixo.
- **Pós-Condições:** nada muda no projeto; o dono vê a saída do comando.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto digita um comando na Leitura rápida e o envia. | 2. O sistema confere o comando contra os limites do agente que têm `[bloqueia: termos]` (UC18). |
| | 3. O sistema divide o comando, sem shell, e confere que só lê: cada programa está entre os 18 de leitura, o git só usa subcomandos de leitura, nenhuma opção grava arquivo ou roda programa e o `find` não usa ação que apaga ou executa. |
| | 4. O sistema roda o comando, com os pipes, na worktree lida, com 20 s de tempo máximo (RN-12). |
| | 5. O sistema mostra a saída, o erro e o código de saída. |

- **Sequências Alternativas (Fluxos Alternativos):**

**2a. O comando tem um termo que um limite bloqueia:**
1. O sistema mostra "[GUARDRAIL] O comando bate na regra "Não faz": "<a regra>". Não executado." e o código 126.
2. A operação é cancelada.

**3a. O comando não é só de leitura:**
1. O sistema mostra "[SOMENTE LEITURA]" com o motivo (o programa que não é de leitura, a opção proibida) e o código 126.
2. A operação é cancelada.

**4a. O comando passa de 20 s:**
1. O sistema derruba todas as etapas do pipe.
2. O fluxo volta ao passo 5.

**5a. A saída passa de 256 KB:**
1. O sistema corta a saída no limite.
2. O caso termina.

- **Requisitos Não-Funcionais Específicos:**
  - Toda leitura nova que a validação aceitar ganha um teste dos dois lados, o que passa e o que é barrado (regra 2 do CLAUDE.md, RNF-03).
  - O git roda com o pager desligado e `--no-optional-locks`.
  - Sem projeto aberto, o comando é recusado com o código 126, sem executar. É a guarda da ponte com a tela, porque a pré-condição já pede o projeto.

## Pontos a validar

- Os números (18 programas, 20 s, 256 KB) foram deduzidos do código (RN-12).

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor: o alternativo "nenhum projeto aberto", que contradizia a pré-condição, virou um não funcional, e o 4b passou a 4a |
