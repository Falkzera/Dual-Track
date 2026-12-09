> **Estado:** em validação; a 0.1 revisada pelo agente revisor em 07/12/2026, e a 0.2, com o grupo só nas sessões sem cartão, revisada pelo agente revisor em 09/12/2026, a validar pelo dono · **Versão:** 0.2 · **Data:** 09/12/2026 · **Origem:** C25, C57, F4 e as histórias H9.1 e H18.1, `lib/sessoesArrumadas.ts`, `components/sessoes/ArrumarSessao.tsx` e `useArrumacoes.ts` · **Diagrama:** [Orquestrar as sessões](diagrama-orquestrar-as-sessoes.md)

# UC13 · Arrumar uma sessão

- **Identificação:** UC13
- **Caso de uso:** Arrumar uma sessão
- **Breve descrição:** O dono dá a uma sessão um nome, uma cor e um grupo, para achá-la de relance quando várias rodam juntas. O que ele escolhe fica guardado no aparelho, nunca no projeto, e vale em todo lugar que mostra a sessão.
- **Ator:** Dono do projeto
- **Prioridade:** Importante
- **Pré-Condições:** o detalhe de uma sessão aberto (UC12, passo 7).
- **Pós-Condições:** o nome, a cor e o grupo da sessão estão guardados no aparelho, pelo id dela (RN-16).
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto escreve um nome para a sessão. | 2. O sistema mostra o nome no cartão no lugar do título, com o título embaixo. |
| 3. O Dono do projeto escolhe uma cor entre anil, azul, violeta, rosa, laranja e cinza. | 4. O sistema pinta o cartão com a cor. |
| 5. O Dono do projeto escreve um grupo. | 6. Quando a sessão está no topo do Kanban, entre as sem cartão ou entre as quietas (RN-23), o sistema a põe no grupo, que aparece antes das worktrees, com as outras sessões do mesmo grupo. |
| | 7. O sistema guarda o nome, a cor e o grupo no aparelho, pelo id da sessão. |

- **Sequências Alternativas (Fluxos Alternativos):**

**1a, 5a. O dono apaga o nome ou o grupo:**
1. O sistema volta a mostrar o título, ou devolve a sessão ao grupo da worktree dela.
2. O fluxo volta ao passo 7.

**6a. A sessão está no cartão de uma tarefa (RN-23):**
1. O sistema guarda o grupo, e a sessão continua no cartão. O grupo vale quando ela voltar ao topo, sem cartão ou quieta.
2. O fluxo volta ao passo 7.

**7a. O guardado das sessões está quebrado (não é JSON, ou tem uma cor que não existe):**
1. O sistema ignora o que não vale, e as sessões ficam sem nome, cor ou grupo.
2. O caso termina.

- **Requisitos Não-Funcionais Específicos:**
  - O âmbar e o verde ficam de fora das cores, porque são do estado da sessão.

## Pontos a validar

- O nome não vai para a notificação do macOS, que nasce no Rust ("Fora do escopo" da H9.1).

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.1 | 07/12/2026 | Revisão do agente revisor, aprovado sem ajustes |
| 0.2 | 09/12/2026 | Onda 18 (H18.1): o grupo vale só no topo do Kanban (as sem cartão e as quietas), e a sessão no cartão de uma tarefa fica nele (6a) |
| 0.2 | 09/12/2026 | Revisão do agente revisor: as quietas também ficam nos grupos do dono, no topo do Kanban |
