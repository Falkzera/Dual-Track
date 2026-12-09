> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.2 · **Data:** 07/12/2026 · **Origem:** C11 e F7, o README (Story map), `lib/requisitos/quadro.ts` (`storyMapDoMapa`, `revisaoDoMapa`) e `components/requisitos/StoryMapEmGrade.tsx` · **Diagrama:** [Decidir o que construir](diagrama-decidir-o-que-construir.md)

# UC08 · Consultar o story map

- **Identificação:** UC08
- **Caso de uso:** Consultar o story map
- **Breve descrição:** O dono vê o story map do projeto em tela cheia, com as atividades em cima e uma onda por linha. Cada cartão que está na revisão das funcionalidades mostra o esforço, o valor de negócio e o valor para quem usa, na cor da confiança.
- **Ator:** Dono do projeto
- **Prioridade:** Importante
- **Pré-Condições:** um projeto aberto (UC01), com a visão de Requisitos escolhida no topo.
- **Pós-Condições:** nada muda no projeto.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre a aba Story map. | 2. O sistema lê, no mapa da worktree lida, a tabela de "O story map" e a revisão das funcionalidades. |
| | 3. O sistema mostra as atividades nas colunas e uma linha por onda, com o nome da onda numa faixa por cima dela. |
| | 4. O sistema mostra em cada cartão o código, o nome curto, o E, o $ e o ♥, na cor da confiança (RN-03). |
| 5. O Dono do projeto escolhe um cartão. | 6. O sistema abre o cartão inteiro (UC09). |

- **Sequências Alternativas (Fluxos Alternativos):**

**2a. A pasta não tem o mapa de histórias:**
1. O sistema avisa que falta o `docs/mapa-de-historias.md` ou o `docs/02-mapa-de-historias.md`.
2. O caso termina.

**2b. O mapa não tem a seção do story map:**
1. O sistema avisa que o mapa não tem a seção "## O story map" com a tabela das atividades.
2. O caso termina.

**4a. O cartão do story map não está na revisão das funcionalidades:**
1. O sistema mostra o cartão só com o texto da célula, sem E, $ e ♥, em rosa, e ele não abre ao clique.
2. O fluxo volta ao passo 5.

**4b. O cartão está na revisão sem confiança:**
1. O sistema mostra o cartão em cinza, nunca na cor de uma confiança que ninguém deu (RNF-04).
2. O fluxo volta ao passo 5.

- **Requisitos Não-Funcionais Específicos:**
  - A revisão é achada em "## A revisão das funcionalidades" ou em "## O backlog", para servir aos projetos que já usavam o nome antigo.

## Pontos a validar

- Nenhum. O 4a e o 4b foram conferidos no código (`StoryMapEmGrade.tsx` e `corDaConfianca` em `lib/requisitos/quadro.ts`).

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor: o 4a como a tela mostra (rosa e sem clique) e o 4b, do cartão sem confiança |
