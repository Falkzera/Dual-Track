> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.1 · **Data:** 07/12/2026 · **Origem:** C18 e F9, o README ("Como usar"), `components/projeto/ComoUsar.tsx` e `JanelasDoProjeto.tsx` · **Diagrama:** [Começar](diagrama-comecar.md)

# UC05 · Aprender a usar o painel

- **Identificação:** UC05
- **Caso de uso:** Aprender a usar o painel
- **Breve descrição:** O dono percorre o tutorial em seis passos, do abrir a pasta ao que o painel faz e não faz. Na primeira vez que o app abre no aparelho, o tutorial abre sozinho.
- **Ator:** Dono do projeto
- **Prioridade:** Desejável
- **Pré-Condições:** nenhuma.
- **Pós-Condições:** fica guardado no aparelho que o tutorial já foi visto.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre "Como usar" no menu do projeto. | 2. O sistema mostra o primeiro dos seis passos (abra a pasta do projeto, faça o diagnóstico, os requisitos, o desenvolvimento, o terminal e os avisos, o que o painel faz e não faz), com a lista dos passos ao lado. |
| 3. O Dono do projeto avança, volta ou escolhe um passo na lista. | 4. O sistema mostra o passo escolhido. |
| 5. O Dono do projeto fecha o tutorial, ou clica em "Começar" no último passo. | 6. O sistema fecha o tutorial. |

- **Sequências Alternativas (Fluxos Alternativos):**

**1a. O app abre pela primeira vez neste aparelho:**
1. O sistema abre o tutorial sozinho e guarda que ele já foi visto.
2. O fluxo volta ao passo 2.

- **Requisitos Não-Funcionais Específicos:**
  - nenhum

## Pontos a validar

- nenhum

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.1 | 07/12/2026 | Revisão do agente revisor, aprovado sem ajustes |
