> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.1 · **Data:** 07/12/2026 · **Origem:** C15 e F8, o README ("Ajustes"), `components/painel/Ajustes.tsx`, `useAjustes.ts` e `lib/aparencia.ts` · **Diagrama:** [Começar](diagrama-comecar.md)

# UC06 · Ajustar a tela

- **Identificação:** UC06
- **Caso de uso:** Ajustar a tela
- **Breve descrição:** Pela engrenagem do topo, o dono escolhe o tema (claro, escuro ou como o macOS) e se quer a notificação e o som dos avisos, e consulta os atalhos de teclado. Os ajustes ficam no aparelho, nunca no projeto.
- **Ator:** Dono do projeto
- **Prioridade:** Desejável
- **Pré-Condições:** nenhuma.
- **Pós-Condições:** os ajustes estão guardados no aparelho (RN-16) e valem na tela, no código, no terminal e nos avisos.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre a engrenagem do topo. | 2. O sistema mostra o tema, a notificação, o som e os atalhos (⌘K busca um arquivo, ⌘J abre ou fecha o painel da história, ⌘\` abre ou fecha o terminal, ⌘B mostra a árvore de arquivos no Código). |
| 3. O Dono do projeto escolhe o tema. | 4. O sistema aplica o tema na tela, no código e no terminal, sem fechar o terminal. |
| 5. O Dono do projeto liga ou desliga a notificação ou o som. | 6. O sistema passa a escolha para a vigia das sessões (UC15). |
| | 7. O sistema guarda os ajustes no aparelho. |

- **Sequências Alternativas (Fluxos Alternativos):**

**2a. O guardado está quebrado ou falta um campo:**
1. O sistema usa o padrão no que faltar: tema escuro, notificação e som ligados.
2. O fluxo volta ao passo 2.

**4a. O tema escolhido é "como o macOS":**
1. O sistema segue o tema do macOS e muda junto quando ele muda.
2. O fluxo volta ao passo 5.

- **Requisitos Não-Funcionais Específicos:**
  - As cores de fundo e de borda vêm só dos tokens do tema (RNF-09).
  - A tela abre no tema guardado, sem passar pelo outro: o `index.html` lê a mesma chave antes de a tela aparecer (deduzido de `lib/aparencia.ts`).

## Pontos a validar

- Os atalhos só se consultam, não se mudam. É o que o dono quer?

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.1 | 07/12/2026 | Revisão do agente revisor, aprovado sem ajustes |
