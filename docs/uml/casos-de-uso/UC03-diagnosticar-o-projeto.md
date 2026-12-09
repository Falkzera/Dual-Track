> **Estado:** em validação; a versão 0.2, da onda 15, para o agente revisor · **Versão:** 0.2 · **Data:** 09/12/2026 · **Origem:** C17 e F12, o README, `lib/diagnostico.ts`, `components/projeto/DiagnosticoDoProjeto.tsx` e `src/App.tsx` · **Diagrama:** [Começar](diagrama-comecar.md)

# UC03 · Diagnosticar o projeto

- **Identificação:** UC03
- **Caso de uso:** Diagnosticar o projeto
- **Breve descrição:** O dono vê o que o projeto aberto já tem para ser acompanhado no método (o git, o CLAUDE.md, o documento de produto, o mapa de histórias, os oito frames do quadro e os cenários) e o que falta, com o motivo de cada falta. É incluído pela abertura do projeto e também se abre pelo menu.
- **Ator:** Dono do projeto
- **Prioridade:** Essencial
- **Pré-Condições:** um projeto aberto (UC01).
- **Pós-Condições:** nada muda no projeto; o dono sabe o que ele tem e o que falta.
- **Pontos de extensão:** Pedir ao agente os documentos que faltam (passo 4)
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre o diagnóstico no menu do projeto. | 2. O sistema lê, na worktree lida, as worktrees do git, o CLAUDE.md da raiz, o documento de produto e o mapa de histórias. |
| | 2.1. Include Ler o andamento do git, e o sistema conta os documentos em Markdown de `docs/uml/` e os diários de onda das worktrees. |
| | 3. O sistema mostra cada item com o que achou ou com o que falta: o repositório git (quantas worktrees e a branch), o CLAUDE.md, o produto, o mapa, o andamento (pelo diário ou pelo git), a UML, cada um dos oito frames do quadro e os cenários do mapa, em bloco gherkin ou em lista, e quantos itens estão prontos. |
| 4. O Dono do projeto lê o diagnóstico; Extend (o dono pede ao Claude) Pedir ao agente os documentos que faltam. | |
| 5. O Dono do projeto fecha o diagnóstico. | |

- **Sequências Alternativas (Fluxos Alternativos):**

**1a. O diagnóstico é incluído pela abertura do projeto (UC01, passo 7):**
1. O sistema abre o diagnóstico sozinho.
2. O fluxo volta ao passo 2.

**3a. A pasta não está no git:**
1. O item do git aparece faltando, com o aviso de que o Kanban, as branches e as sessões dependem dele.
2. O fluxo volta ao passo 4.

**3b. Um frame não acha a sua seção e o documento dela não existe:**
1. O item do frame aparece faltando, com o aviso de onde a seção deveria estar.
2. O fluxo volta ao passo 4.

**3c. Um frame não acha a sua seção, mas o documento dela existe (onda 15):**
1. O item do frame aparece noutro formato, e não como falta, e fica fora do pedido ao agente (UC04), para ninguém reescrever o documento.
2. O fluxo volta ao passo 4.

**3d. A UML existe:**
1. O item da UML aparece reconhecido, com o número de documentos e o aviso de que o painel ainda não desenha os diagramas (C53).
2. O fluxo volta ao passo 4.

- **Requisitos Não-Funcionais Específicos:**
  - O diagnóstico só lê e não grava nada no projeto (RNF-03).

## Pontos a validar

- O diagnóstico passa a contar o pacote UML (`docs/uml/`) na onda 15 (3d). Conferir se o código começou antes da UML validada é o C54, da onda 17.
- O diagnóstico também não lê o rigor (C35), que é da onda 11.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.1 | 07/12/2026 | Revisão do agente revisor, aprovado sem ajustes |
| 0.2 | 09/12/2026 | Onda 15 (H15.4): o andamento e a UML reconhecidos, o frame noutro formato fora do pedido e os cenários em lista contados |
