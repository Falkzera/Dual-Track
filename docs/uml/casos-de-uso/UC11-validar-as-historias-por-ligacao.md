> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.3 · **Data:** 07/12/2026 · **Origem:** C06, o README (Ligação), `lib/voz/pauta.ts`, `lib/voz/intencao.ts`, `components/voz/useLigacaoDeValidacao.ts`, `PalcoDaLigacao.tsx` e `scripts/agent.md` · **Diagrama:** [Decidir o que construir](diagrama-decidir-o-que-construir.md)

# UC11 · Validar as histórias por ligação

- **Identificação:** UC11
- **Caso de uso:** Validar as histórias por ligação
- **Breve descrição:** Numa ligação, a narradora lê a pauta montada a partir das histórias da onda, e o dono aprova, pede ajuste ou pede detalhe falando ou digitando. No fim, as decisões saem em Markdown para colar no terminal ou no mapa.
- **Ator:** Dono do projeto (iniciador), Servidor de voz
- **Prioridade:** Desejável
- **Pré-Condições:** a worktree lida tem uma onda com histórias.
- **Pós-Condições:** cada ponto da pauta está aprovado ou com ajuste, com a fala do dono; nada é gravado no projeto.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre a aba Ligação. | 2. O sistema monta a pauta, um ponto por história da onda, e pede ao Servidor de voz para já gerar as falas. |
| 3. O Dono do projeto começa a ligação. | 4. O sistema pede ao Servidor de voz a fala do ponto atual, toca e mostra a legenda. |
| | 5. O sistema ouve a resposta pelo reconhecimento de voz do macOS. |
| 6. O Dono do projeto responde (aprovo, quero ajustar, explica de novo). | 7. O sistema classifica a resposta como aprovar, ajustar, detalhar ou incerta. |
| | 8. O sistema marca o ponto como aprovado ou com ajuste, com a fala do dono, responde e passa ao ponto seguinte; o fluxo volta ao passo 4. |
| | 9. No último ponto, o sistema diz quantos pontos foram aprovados e quantos ficaram com ajuste. |
| 10. O Dono do projeto copia as decisões, ou as cola no terminal. | 11. O sistema copia as decisões em Markdown, ou as cola no terminal integrado sem executar. |

- **Sequências Alternativas (Fluxos Alternativos):**

**4a. O Servidor de voz não responde:**
1. O sistema avisa que a fala ficou só na legenda.
2. O fluxo volta ao passo 5.

**4b. O dono deixou a ligação muda:**
1. O sistema mostra só a legenda.
2. O fluxo volta ao passo 5.

**5a. O reconhecimento de voz não está disponível:**
1. O sistema avisa, e o dono responde digitando.
2. O fluxo volta ao passo 7.

**7a. A resposta pede detalhe:**
1. O sistema lê os cenários do ponto.
2. O fluxo volta ao passo 5.

**7b. A resposta é incerta (um ruído, uma frase sem pedido):**
1. O sistema pergunta se o dono aprova, quer ajustar ou quer que detalhe, sem aprovar nada sozinho.
2. O fluxo volta ao passo 5.

- **Requisitos Não-Funcionais Específicos:**
  - A voz roda na máquina, no servidor local da porta 5219 (RNF-10), e só no Apple Silicon (RNF-11).
  - "Não precisa mudar nada" aprova, e um ruído nunca aprova (o comentário de `lib/voz/intencao.ts`).

## Pontos a validar

- A montagem da pauta sabe abrir com um ponto dos limites do agente (`lib/voz/pauta.ts`), mas a tela sempre a monta sem limites (`App.tsx`). A ligação **deve** abrir com os limites? Está no R18 da [lista de reavaliação](../README.md).

- O cartão C06 está amarelo: o microfone dentro do app ainda não foi testado.
- O servidor de voz só sobe rodando pelo código (`pnpm tauri dev`), e o app lançado não o leva (dívida do roteiro).

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor das classes: a pauta abre com o ponto dos limites do agente |
| 0.3 | 07/12/2026 | Segunda rodada do agente revisor: o passo 2 volta a um ponto por história, como a tela faz, e o ponto dos limites vai para os pontos a validar |
