> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.2 · **Data:** 07/12/2026 · **Origem:** C13 e F4, o README ("O aviso"), `src-tauri/src/vigia.rs`, `avisos.rs` (adaptado do vAgents, ver `TERCEIROS.md`) e `components/painel/useAjustes.ts` · **Diagrama:** [Orquestrar as sessões](diagrama-orquestrar-as-sessoes.md)

# UC15 · Avisar a sessão que espera ou termina

- **Identificação:** UC15
- **Caso de uso:** Avisar a sessão que espera ou termina
- **Breve descrição:** A cada 2 s, mesmo com a janela escondida, o sistema confere o estado das sessões. A que passa a esperar o dono (uma permissão, uma resposta) ou que termina um trabalho vira uma notificação do macOS, e o Dock e o título da janela contam as que esperam.
- **Ator:** Relógio (iniciador), Dono do projeto, macOS
- **Prioridade:** Essencial
- **Pré-Condições:** o app está aberto, com a janela à vista ou escondida.
- **Pós-Condições:** o número no Dock e no título da janela é o das sessões que esperam; quem mudou de estado gerou no máximo um aviso.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Relógio completa 2 s. | 2. O sistema lê o registro das sessões abertas e compara o estado de cada uma com o da leitura anterior. |
| | 3. Uma sessão passou a esperar o dono: o sistema monta o aviso de que ela espera, com o que espera. |
| | 4. O sistema manda a notificação ao macOS, com o nome da pasta da sessão no título e o motivo no corpo ("Esperando..." ou "Terminou em..."), e com som se o dono deixou o som ligado (UC06). |
| | 5. O sistema atualiza o número de sessões que esperam no Dock e no título da janela. |
| 6. O Dono do projeto vê a notificação e vai à sessão pelo sino (UC12, 1a). | |

- **Sequências Alternativas (Fluxos Alternativos):**

**3a. A sessão terminou um trabalho:**
1. Ela trabalhou 15 s ou mais e está parada, sem agente em segundo plano, há 8 s seguidos (RN-11).
2. O sistema monta o aviso de que ela terminou, e o fluxo volta ao passo 4.

**3b. Nenhuma sessão mudou de estado, ou a que mudou já esperava quando o app abriu:**
1. O sistema não avisa.
2. O fluxo volta ao passo 5.

**3c. O mesmo aviso da mesma sessão saiu há menos de 30 s:**
1. O sistema não repete o aviso (RN-11).
2. O fluxo volta ao passo 5.

**3d. A sessão está quieta há mais de 1 h:**
1. O sistema não avisa e não a conta (RN-07).
2. O fluxo volta ao passo 5.

**3e. A sessão espera por uma janela que o próprio dono abriu no terminal (o `/config`, por exemplo):**
1. O sistema não avisa.
2. O fluxo volta ao passo 5.

**4a. O dono desligou a notificação (UC06):**
1. O sistema não manda a notificação.
2. O fluxo volta ao passo 5.

- **Requisitos Não-Funcionais Específicos:**
  - O aviso nasce no Rust, porque a tela escondida para de rodar JavaScript.
  - A parada de 8 s não cai no intervalo entre duas fases de um workflow.

## Pontos a validar

- O Dock e o título contam as sessões que esperam em **todos** os projetos, e não só no aberto (dívida do roteiro). O aviso **deve** ser só do projeto aberto?
- As regras de quando avisar (RN-11) vieram do vAgents e só estão no código.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor: o alternativo 3e, da janela que o dono abriu, e o título e o corpo da notificação |
