> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.1 · **Data:** 07/12/2026 · **Origem:** C07, C08, C09, F2 e F3, o README (Diamante e Quadro), `lib/requisitos/quadro.ts`, `components/requisitos/Diamante.tsx`, `QuadroDeRequisitos.tsx` e `useDocumentosDoProjeto.ts` · **Diagrama:** [Decidir o que construir](diagrama-decidir-o-que-construir.md)

# UC07 · Consultar os requisitos no quadro

- **Identificação:** UC07
- **Caso de uso:** Consultar os requisitos no quadro
- **Breve descrição:** O dono vê o discovery do projeto como numa oficina: o Diamante Duplo com as quatro fases e o que falta em cada uma, e o Quadro com os oito frames desenhados a partir do documento de produto e do mapa. Só lê; a seção que falta vira frame vazio com o aviso de onde deveria estar.
- **Ator:** Dono do projeto
- **Prioridade:** Importante
- **Pré-Condições:** um projeto aberto (UC01), com a visão de Requisitos escolhida no topo.
- **Pós-Condições:** nada muda no projeto.
- **Pontos de extensão:** Ir à fonte de uma referência (passo 6)
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre o Diamante. | 2. O sistema lê o documento de produto e o mapa da worktree lida e mostra as quatro fases (descobrir, definir, desenvolver, entregar), com os frames de cada uma, quantos itens os documentos têm e o que falta. |
| 3. O Dono do projeto escolhe um frame do Diamante. | 4. O sistema abre o Quadro nesse frame. Os oito frames são a matriz CSD, as falas e a síntese, a persona e as job stories, a árvore de oportunidades, o mapa de premissas, a Lean Inception, o story map e as métricas, e cada linha de tabela ou de lista vira um post-it. |
| 5. O Dono do projeto escolhe um post-it. | 6. O sistema mostra o texto inteiro do post-it ao lado, com as referências dele (F1b, O3, RN-01) como chips; Extend (o dono abre uma referência) Ir à fonte de uma referência. |

- **Sequências Alternativas (Fluxos Alternativos):**

**1a. O dono abre o Quadro direto, pela aba:**
1. O sistema mostra os oito frames.
2. O fluxo volta ao passo 5.

**4a. A seção de um frame não está nos documentos:**
1. O sistema desenha o frame vazio, com o aviso da seção que falta e de onde ela deveria estar.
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
