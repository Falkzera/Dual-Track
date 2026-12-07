> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.2 · **Data:** 07/12/2026 · **Origem:** C17 e F12, o README ("Montar o que falta com o Claude"), `lib/diagnostico.ts` (`pedidoDoDiagnostico`), `src/App.tsx` (`montarComOClaude`) e `src-tauri/src/pty.rs` (`gravar_contexto`) · **Diagrama:** [Começar](diagrama-comecar.md)

# UC04 · Pedir ao agente os documentos que faltam

- **Identificação:** UC04
- **Caso de uso:** Pedir ao agente os documentos que faltam
- **Breve descrição:** Do diagnóstico, o dono deixa no terminal o pedido para o Claude ler o projeto e escrever os documentos que faltam, no formato que o painel lê. O pedido espera o Enter do dono, e o painel não escreve nada no projeto.
- **Ator:** Dono do projeto
- **Prioridade:** Importante
- **Pré-Condições:** o diagnóstico (UC03) está aberto.
- **Pós-Condições:** o terminal integrado tem o comando que abre o Claude com o pedido, sem executar.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto pede para montar o que falta com o Claude. | 2. O sistema monta o pedido: ler o projeto antes de escrever, seguir a engenharia de requisitos, escrever só documentos e nunca código, no formato que o painel lê, marcar o $ e o ♥ como proposta e o que foi deduzido como hipótese, mostrar o plano antes de escrever os arquivos, e a lista do que o diagnóstico achou faltando, menos o git. |
| | 3. O sistema grava o pedido num arquivo temporário, fora do projeto. |
| | 4. O sistema fecha o diagnóstico, abre o terminal integrado e cola nele o comando que abre o Claude com o pedido, sem apertar Enter. |
| 5. O Dono do projeto confere o comando e o envia (UC16). | |

- **Sequências Alternativas (Fluxos Alternativos):**

**2a. O diagnóstico não achou nada faltando:**
1. O botão se chama "Pedir ao Claude para conferir", e o pedido diz que nada falta e pede para conferir se os documentos batem com o código.
2. O fluxo volta ao passo 3.

- **Requisitos Não-Funcionais Específicos:**
  - O painel não envia nada ao agente sozinho: o comando espera o Enter do dono.

## Pontos a validar

- O pedido abre sempre o Claude Code, e não o Codex nem o Antigravity CLI, que o terminal também oferece (UC16). A dúvida D2 do produto pergunta que IAs entram no diagnóstico.
- O pedido não pede o pacote UML. Se o diagnóstico passar a conferi-lo (UC03), o pedido acompanha.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor: o plano antes de escrever e o git fora da lista, no passo 2 |
