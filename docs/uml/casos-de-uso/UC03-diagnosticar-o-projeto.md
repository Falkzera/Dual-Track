> **Estado:** em validação; a 0.5, com a UML pronta, revisada pelo agente revisor em 09/12/2026 e a validar pelo dono, a 0.6, com o formato apontado, revisado pelo agente revisor em 09/12/2026, a validar pelo dono, e a 0.7, com o discovery, revisada pelo agente revisor em 09/12/2026, a validar pelo dono · **Versão:** 0.7 · **Data:** 09/12/2026 · **Origem:** C17, C48, F12 e F25, a história H15.4 do mapa, o README, `lib/diagnostico.ts`, `components/projeto/DiagnosticoDoProjeto.tsx` e `src/App.tsx` · **Diagrama:** [Começar](diagrama-comecar.md)

# UC03 · Diagnosticar o projeto

- **Identificação:** UC03
- **Caso de uso:** Diagnosticar o projeto
- **Breve descrição:** O dono vê o que o projeto aberto já tem para ser acompanhado no método (o git, o andamento, pelo diário ou pelo git, o CLAUDE.md, o documento de produto, o mapa de histórias, a UML, os oito frames do quadro e os cenários) e o que falta, com o motivo de cada falta. O documento que existe noutro formato aparece assim, e não como falta. É incluído pela abertura do projeto e também se abre pelo menu.
- **Ator:** Dono do projeto
- **Prioridade:** Essencial
- **Pré-Condições:** um projeto aberto (UC01).
- **Pós-Condições:** nada muda no projeto; o dono sabe o que ele tem e o que falta.
- **Pontos de extensão:** Pedir ao agente os documentos que faltam (passo 5); Apontar o formato do projeto (passo 5, no item do mapa ou do quadro de construção)
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre o diagnóstico no menu do projeto. | 2. O sistema lê, na worktree lida, as worktrees do git, o CLAUDE.md da raiz, o documento de produto, o de discovery e o mapa de histórias. |
| | 3. Include Ler o andamento do git. O sistema também conta os diários de onda das worktrees e a UML, os documentos em Markdown dentro de `docs/`, em qualquer subpasta, com um diagrama Mermaid ou a ficha de um caso de uso. |
| | 4. O sistema mostra cada item com o que achou, com o que falta ou noutro formato: o repositório git (quantas worktrees e a branch), o CLAUDE.md, o produto, o mapa, o andamento (pelo diário ou pelo git), o quadro de construção, quando há um, a UML, cada um dos oito frames do quadro e os cenários do mapa, em bloco gherkin ou em lista, e quantos itens estão prontos. |
| 5. O Dono do projeto lê o diagnóstico; Extend (o dono pede ao Claude) Pedir ao agente os documentos que faltam; Extend (o painel não acha o mapa ou o quadro) Apontar o formato do projeto. | |
| 6. O Dono do projeto fecha o diagnóstico. | |

- **Sequências Alternativas (Fluxos Alternativos):**

**1a. O diagnóstico é incluído pela abertura do projeto (UC01, passo 7):**
1. O sistema abre o diagnóstico sozinho.
2. O fluxo volta ao passo 2.

**4a. A pasta não está no git:**
1. O item do git aparece faltando, com o aviso de que o Kanban, as branches e as sessões dependem dele.
2. O fluxo volta ao passo 5.

**4b. Algum documento de um frame não existe:**
1. O item do frame aparece faltando, e o aviso cita só o documento que falta.
2. O fluxo volta ao passo 5.

**4c. Todos os documentos de um frame existem, e o que falta nele está só em documentos em que o painel não acha nenhuma das seções que procura:**
1. O item do frame aparece noutro formato, e não como falta, e fica fora do pedido ao agente (UC04), que cita o documento entre os que não se reescrevem. Com o mapa noutro formato e sem cenários, o item dos cenários também aparece noutro formato.
2. O fluxo volta ao passo 5.

**4d. O documento tem ao menos uma seção reconhecida, mas não a do frame, ou tem a do frame sem nada que o quadro leia (RN-24):**
1. O item do frame continua faltando, com o aviso de onde a seção deveria estar, ou de que ela está vazia ou noutro formato.
2. O fluxo volta ao passo 5.

**4e. A UML existe, ou os cenários do mapa estão em lista:**
1. A UML em que todo documento com Mermaid tem imagem aparece pronta, porque a aba UML a mostra (UC25). Com diagrama sem imagem, ela aparece reconhecida, e não pronta, com o número de documentos e o de diagramas que o painel ainda não desenha (C55); os cenários em lista também aparecem reconhecidos, com o aviso de que o painel ainda não os mostra nas histórias (C52). O reconhecido fica fora da conta dos prontos e do pedido. Quando a leitura da UML para no limite de arquivos, o número vem como "pelo menos".
2. O fluxo volta ao passo 5.

**4f. Sem diário, sem branch em trabalho e sem PR na base, ou sem base (UC24, 1a):**
1. O item do andamento aparece faltando e fica fora do pedido ao agente, porque o agente não escreve andamento.
2. O fluxo volta ao passo 5.

**4g. O CLAUDE.md, o produto ou o mapa ainda não foram lidos:**
1. Os itens deles aparecem desconhecidos, e não como falta, e o pedido ao agente espera a leitura.
2. O fluxo volta ao passo 5.

- **Requisitos Não-Funcionais Específicos:**
  - O diagnóstico só lê e não grava nada no projeto (RNF-03).

## Pontos a validar

- O diagnóstico passa a contar a UML na onda 15 (4e), em qualquer subpasta de `docs/`. Conferir se o código começou antes da UML validada é o C54, da onda 17.
- O diagnóstico também não lê o rigor (C35), que é da onda 11.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.1 | 07/12/2026 | Revisão do agente revisor, aprovado sem ajustes |
| 0.2 | 09/12/2026 | Onda 15 (H15.4): o andamento e a UML reconhecidos, o frame noutro formato fora do pedido e os cenários em lista contados |
| 0.3 | 09/12/2026 | Revisão do agente revisor e decisões do desenvolvimento, a validar pelo dono: o 2.1 virou o passo 3, com os seguintes e os alternativos renumerados; a falta, o noutro formato e a seção que continua falta (4b a 4d), a UML em qualquer subpasta de `docs/` e os cenários em lista com aviso (4e), o andamento que falta fora do pedido (4f), e a origem e a breve descrição com a H15.4 |
| 0.4 | 09/12/2026 | Revisão do código da H15.4: o noutro formato quando o que falta está só em documentos sem seção reconhecida (4c), os cenários com o mapa noutro formato, o reconhecido fora dos prontos e a UML "pelo menos" (4e), e o que não foi lido (4g) |
| 0.5 | 09/12/2026 | Onda 17 (H17.1): a UML pronta quando todo diagrama tem imagem, porque a aba UML a mostra (UC25), e reconhecida com os diagramas sem imagem (4e) |
| 0.6 | 09/12/2026 | Onda 16 (H16.3): o item do quadro de construção e o ponto de extensão Apontar o formato do projeto (UC28) |
| 0.7 | 09/12/2026 | Onda 18 (H18.2, C58), pela revisão do agente revisor: o documento de discovery no passo 2, e a seção do frame achada sem nada que o quadro leia, que continua faltando (4d) |
