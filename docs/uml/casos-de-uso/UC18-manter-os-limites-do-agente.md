> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.1 · **Data:** 07/12/2026 · **Origem:** o README (Limites do agente), `components/painel/LimitesDoAgente.tsx`, `useNaoFaz.ts` e `src-tauri/src/rules.rs` (`termos_que_a_regra_bloqueia`) · **Diagrama:** [Conversar com o agente](diagrama-conversar-com-o-agente.md)

# UC18 · Manter os limites do agente

- **Identificação:** UC18
- **Caso de uso:** Manter os limites do agente
- **Breve descrição:** O dono escreve o que o agente não faz nesta máquina. Toda regra entra no contexto do agente (UC16), e a que termina em `[bloqueia: termos]` também barra os comandos da leitura rápida que têm esses termos (UC17).
- **Ator:** Dono do projeto
- **Prioridade:** Importante
- **Pré-Condições:** a aba Limites do agente aberta na gaveta de baixo.
- **Pós-Condições:** a lista de limites está guardada no aparelho (RN-16) e vale no próximo contexto e na próxima leitura rápida.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre os Limites do agente. | 2. O sistema mostra os limites guardados. |
| 3. O Dono do projeto escreve um limite novo, com ou sem `[bloqueia: termo1, termo2]` no fim. | 4. O sistema acrescenta o limite à lista e a guarda no aparelho. |
| 5. O Dono do projeto remove um limite. | 6. O sistema tira o limite da lista e a guarda no aparelho. |

- **Sequências Alternativas (Fluxos Alternativos):**

**2a. O guardado está quebrado ou não é uma lista de textos:**
1. O sistema começa com a lista vazia.
2. O fluxo volta ao passo 3.

- **Requisitos Não-Funcionais Específicos:**
  - O marcador `[bloqueia: ...]` não vai para o contexto do agente: lá a regra entra como "PROIBIDO: <regra>".

## Pontos a validar

- Os limites não têm cartão no mapa: o código faz e nenhum cartão pede. O C42 (onda 13) propõe levá-los a um hook que barra o próprio agente.
- Os limites valem para a máquina, e não para o projeto. Eles **devem** ser por projeto?

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.1 | 07/12/2026 | Revisão do agente revisor, aprovado sem ajustes |
