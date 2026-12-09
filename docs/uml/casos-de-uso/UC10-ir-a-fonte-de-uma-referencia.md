> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026; a 0.2, com o discovery, revisada pelo agente revisor em 09/12/2026, a validar pelo dono · **Versão:** 0.2 · **Data:** 09/12/2026 · **Origem:** C20, C22, F13 e a história H8.1, o README (Quadro), `lib/requisitos/referencias.ts` e `components/requisitos/Referencias.tsx` · **Diagrama:** [Decidir o que construir](diagrama-decidir-o-que-construir.md)

# UC10 · Ir à fonte de uma referência

- **Identificação:** UC10
- **Caso de uso:** Ir à fonte de uma referência
- **Breve descrição:** De um post-it do quadro ou de um cartão, o dono abre uma referência (uma fala F, uma oportunidade O, uma regra RN, uma história H, um ADR) e vê o trecho de onde ela veio. Do trecho, abre o documento na aba Código, na linha.
- **Ator:** Dono do projeto
- **Prioridade:** Importante
- **Pré-Condições:** o quadro (UC07) ou o cartão (UC09) aberto, com uma referência à vista.
- **Pós-Condições:** nada muda no projeto; o documento da referência está aberto na aba Código, na linha do trecho.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre uma referência (F1b, O3, RN-01, H8.1, ADR-0002). | 2. O sistema acha onde o id está definido no produto, no discovery, no mapa ou nos ADRs da worktree lida. |
| | 3. O sistema mostra o trecho da definição, com o arquivo e a linha. |
| 4. O Dono do projeto abre o arquivo e a linha. | 5. O sistema mostra o documento na aba Código, com a linha do trecho marcada e no meio da tela. |

- **Sequências Alternativas (Fluxos Alternativos):**

**2a. Nenhum documento define o id:**
1. O sistema mostra a referência como não encontrada, sem como abrir documento por ela.
2. O caso termina.

**2b. A referência é um ADR:**
1. O sistema acha o arquivo `docs/adr/` do ADR.
2. O fluxo volta ao passo 3.

- **Requisitos Não-Funcionais Específicos:**
  - Abrir na linha não permite editar o documento nem abrir arquivo de fora da worktree lida (o "Fora do escopo" da H8.1).

## Pontos a validar

- As certezas do produto (C1 a C12) e os cartões do mapa (C01 a C45) dividem a letra C, e a busca acha os dois (dívida do roteiro). Uma referência "C1" **deve** levar à certeza, ao cartão ou mostrar os dois?

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.1 | 07/12/2026 | Revisão do agente revisor, aprovado sem ajustes |
| 0.2 | 09/12/2026 | Onda 18 (H18.2, C58), pela revisão do agente revisor: o documento de discovery entre os que definem as referências, porque a matriz CSD e as falas vêm dele |
