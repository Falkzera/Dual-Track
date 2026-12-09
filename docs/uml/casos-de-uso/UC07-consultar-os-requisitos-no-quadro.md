> **Estado:** em validação; a 0.2, com o C58, revisada pelo agente revisor em 09/12/2026, a validar pelo dono · **Versão:** 0.2 · **Data:** 09/12/2026 · **Origem:** C07, C08, C09, C58, F2, F3 e F31, a história H18.2, o README (Diamante e Quadro), `lib/requisitos/markdown.ts`, `quadro.ts`, `gruposDoQuadro.ts` e `diamante.ts`, `components/requisitos/Diamante.tsx`, `QuadroDeRequisitos.tsx` e `useDocumentosDoProjeto.ts` · **Diagrama:** [Decidir o que construir](diagrama-decidir-o-que-construir.md)

# UC07 · Consultar os requisitos no quadro

- **Identificação:** UC07
- **Caso de uso:** Consultar os requisitos no quadro
- **Breve descrição:** O dono vê o discovery do projeto como numa oficina: o Diamante Duplo com as quatro fases e quanto do que cada uma pede já está escrito, e o Quadro com os oito frames desenhados a partir do documento de produto, do de discovery e do mapa. Só lê; a parte que não está escrita fica pendente, com o documento em que deveria estar.
- **Ator:** Dono do projeto
- **Prioridade:** Importante
- **Pré-Condições:** um projeto aberto (UC01), com a visão de Requisitos escolhida no topo.
- **Pós-Condições:** nada muda no projeto.
- **Pontos de extensão:** Ir à fonte de uma referência (passo 6)
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre o Diamante. | 2. O sistema lê o documento de produto, o de discovery e o mapa da worktree lida e mostra as quatro fases (descobrir, definir, desenvolver, entregar), cada uma com quantas das partes que ela pede já estão escritas, e os frames de cada fase, com quantos itens têm e o documento de cada parte escrita. Cada parte é achada pelo título da seção ou pela parte em negrito no começo de um parágrafo, e a matriz CSD e as falas, primeiro no discovery (RN-24). |
| 3. O Dono do projeto escolhe um frame do Diamante. | 4. O sistema abre o Quadro nesse frame. Os oito frames são a matriz CSD, as falas e a síntese, a persona e as job stories, a árvore de oportunidades, o mapa de premissas, a Lean Inception, o story map e as métricas, e cada linha de tabela ou de lista vira um post-it. |
| 5. O Dono do projeto escolhe um post-it. | 6. O sistema mostra o texto inteiro do post-it ao lado, com as referências dele (F1b, O3, RN-01) como chips; Extend (o dono abre uma referência) Ir à fonte de uma referência. |

- **Sequências Alternativas (Fluxos Alternativos):**

**1a. O dono abre o Quadro direto, pela aba:**
1. O sistema mostra os oito frames.
2. O fluxo volta ao passo 5.

**2a. O dono abre o documento de uma parte escrita:**
1. O sistema mostra o documento na aba Código, com a linha em que a parte começa marcada.
2. O caso de uso termina.

**2b. Uma parte que a fase pede não está escrita, ou está sem nada que o quadro leia:**
1. O sistema mostra a parte como pendente, com o documento em que ela deveria estar, e não a conta como escrita.
2. O fluxo volta ao passo 3.

**4a. Uma parte do frame não está nos documentos:**
1. O sistema desenha o frame com o que está escrito, vazio quando nada está, e o aviso de cada parte pendente e de onde ela deveria estar.
2. O fluxo volta ao passo 5.

**4b. O documento mudou enquanto a visão está aberta:**
1. O sistema relê os documentos a cada 5 s e redesenha o que mudou.
2. O fluxo volta ao passo 5.

- **Requisitos Não-Funcionais Específicos:**
  - Os documentos são relidos a cada 5 s só enquanto a visão de Requisitos está aberta, com a guarda de "já estou lendo" (RNF-02).
  - O quadro só lê: nada se edita no Quadro nem no Diamante.

## Pontos a validar

- O Diamante e o Quadro ficaram num caso só. Ver o ponto do [diagrama](diagrama-decidir-o-que-construir.md).

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.1 | 07/12/2026 | Revisão do agente revisor, aprovado sem ajustes |
| 0.2 | 09/12/2026 | Onda 18 (H18.2, C58): o documento de discovery, a parte em negrito (RN-24), o andamento de cada fase no Diamante, o 2a (abrir o documento da parte) e o 2b (a parte pendente) |
| 0.2 | 09/12/2026 | Revisão do agente revisor: a parte achada sem nada lido fica pendente (2b), o frame com parte pendente desenha o que está escrito (4a) e a origem com o `markdown.ts` e o `gruposDoQuadro.ts` |
