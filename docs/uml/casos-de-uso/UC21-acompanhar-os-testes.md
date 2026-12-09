> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.2 · **Data:** 07/12/2026 · **Origem:** C04, o README (Testes e OrbStack), `src-tauri/src/test_monitor.rs`, `test_logs.rs` e `components/OrbStackTestQueueView.tsx` · **Diagrama:** [Acompanhar a entrega](diagrama-acompanhar-a-entrega.md)

# UC21 · Acompanhar os testes

- **Identificação:** UC21
- **Caso de uso:** Acompanhar os testes
- **Breve descrição:** O dono vê a fila de testes da worktree lida: o que roda agora, o resultado de cada execução que o agente deixou nos logs e os comandos e cenários que o diário registrou, junto das máquinas e dos contêineres do OrbStack.
- **Ator:** Dono do projeto (iniciador), OrbStack, Workflow das ondas
- **Prioridade:** Importante
- **Pré-Condições:** um projeto aberto (UC01), com a visão de Desenvolvimento escolhida no topo.
- **Pós-Condições:** nada muda no projeto nem nas máquinas.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre a aba Testes e OrbStack. | 2. O sistema pede ao OrbStack as máquinas e os contêineres, com o estado de cada um e os processos que rodam neles. |
| | 3. O sistema acha os processos de teste desta worktree, que são os que têm o caminho dela na linha de comando. |
| | 4. O sistema lê os 10 logs mais recentes (`.txt` ou `.log` com nome de teste, como e2e, verif, test ou typecheck) que o agente deixou no scratchpad da worktree e tira de cada um a linha que resume a execução. |
| | 5. O sistema lê no diário os comandos de teste e os cenários de cada passo. |
| | 6. O sistema mostra a fila, cada execução com o estado (rodando, passou, falhou, na fila ou desconhecido), o resumo, o passo de origem e os testes dela. O log sem resumo está rodando só se mudou há menos de 45 s; depois disso, falhou se algum teste dele falhou, e senão é desconhecido. |
| 7. O Dono do projeto escolhe uma execução. | 8. O sistema mostra as primeiras 300 linhas da saída e cada teste da execução. |

- **Sequências Alternativas (Fluxos Alternativos):**

**2a. O OrbStack não está instalado ou não responde:**
1. O sistema mostra a fila sem máquinas e sem contêineres.
2. O fluxo volta ao passo 3.

**3a. Um processo tem na linha de comando o caminho de uma worktree aninhada noutra:**
1. O sistema dá o processo à worktree aninhada, a mais específica, e a worktree que a contém não o conta.
2. O fluxo volta ao passo 4.

- **Requisitos Não-Funcionais Específicos:**
  - A aba relê a cada 4 s, uma leitura de cada vez, porque cada uma leva centenas de milissegundos (RNF-02).

## Pontos a validar

- O alternativo 2a foi deduzido do código. Confirmar o que a aba mostra sem o OrbStack.
- O roteiro propõe que o workflow grave o relatório JSON dos testes no diário, para o painel não adivinhar pelo log.
- `OrbStackTestQueueView.tsx` passa de 400 linhas (dívida do roteiro).

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor: o 3a do jeito certo (fica com a aninhada), o estado desconhecido, os 45 s, os 10 logs e as 300 linhas |
