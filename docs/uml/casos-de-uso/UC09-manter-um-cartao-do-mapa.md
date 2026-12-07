> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.2 · **Data:** 07/12/2026 · **Origem:** C19, C23, C24, F11 e as histórias H8.2 e H8.3, o README (Story map), `lib/requisitos/cartao.ts`, `components/requisitos/DetalheDoCartao.tsx`, `EdicaoDoCartao.tsx`, `ApagarCartao.tsx`, `services/documentos.ts` e `src-tauri/src/files.rs` · **Diagrama:** [Decidir o que construir](diagrama-decidir-o-que-construir.md)

# UC09 · Manter um cartão do mapa

- **Identificação:** UC09
- **Caso de uso:** Manter um cartão do mapa
- **Breve descrição:** O dono vê um cartão do mapa por inteiro e corrige o que a IA sugeriu: edita o que ele é, a atividade, a onda, o esforço, os valores e a confiança, cria um cartão novo ou apaga um. O painel grava no mapa só as linhas que mudam, e só se o arquivo não mudou desde a leitura.
- **Ator:** Dono do projeto
- **Prioridade:** Essencial
- **Pré-Condições:** o story map aberto (UC08), num projeto com o mapa de histórias.
- **Pós-Condições:** na edição, na criação e no apagar, o mapa tem as linhas do cartão, da célula do story map e da onda refeitas (os cartões, as somas e a confiança), e o resto do arquivo fica igual (RN-05).
- **Pontos de extensão:** Ir à fonte de uma referência (passo 2)
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto escolhe um cartão no story map. | 2. O sistema mostra o cartão inteiro: o que ele é, de onde veio (com as fontes como chips), a onda, as histórias com os cenários e os "Fora do escopo" de outras histórias que citam o cartão; Extend (o dono abre uma referência) Ir à fonte de uma referência. |
| 3. O Dono do projeto escolhe o que fazer com o cartão: editar (A) ou apagar (C). | |

Criar um cartão (B) não parte de um cartão escolhido: é o outro começo do caso, no lugar dos passos 1 a 3.

**A. Editar o cartão**

| Ação do ator | Resposta do sistema |
|---|---|
| A1. O Dono do projeto muda o que o cartão é, a atividade, a onda, o esforço (E), o valor ($), o valor para quem usa (♥) ou a confiança. | A2. O sistema mostra a conta da onda de destino contra as regras do sequenciador (RN-04): os cartões, o esforço, o $ e o ♥ somados e a confiança da onda. |
| A3. O Dono do projeto salva. | A4. O sistema confere que o mapa não mudou desde a leitura e grava só a linha do cartão, as células do story map de onde ele sai e para onde vai e as linhas das ondas afetadas. |
| | A5. O sistema relê o mapa e mostra o cartão atualizado. |

**B. Criar um cartão**

| Ação do ator | Resposta do sistema |
|---|---|
| B1. Este caso de uso também começa quando o Dono do projeto pede um cartão novo no story map, que só oferece o pedido quando o mapa tem a revisão das funcionalidades. | B2. O sistema propõe o número seguinte ao maior da revisão. |
| B3. O Dono do projeto escreve o que ele é e escolhe a atividade, a onda, o E, o $, o ♥ e a confiança. | B4. O sistema mostra a conta da onda com o cartão novo (RN-04). |
| B5. O Dono do projeto salva. | B6. O sistema confere que o mapa não mudou e grava o cartão na revisão, na célula da atividade e da onda no story map e na linha da onda, com as somas refeitas. |

**C. Apagar o cartão**

| Ação do ator | Resposta do sistema |
|---|---|
| C1. O Dono do projeto pede para apagar o cartão. | C2. O sistema mostra as linhas do mapa que citam o cartão (histórias e "Fora do escopo"), que ficarão como estão. |
| C3. O Dono do projeto confirma. | C4. O sistema confere que o mapa não mudou e tira o cartão da revisão, da célula do story map e da linha da onda, com as somas refeitas. |

- **Sequências Alternativas (Fluxos Alternativos):**

**A2a, B4a. A onda passa das regras do sequenciador:**
1. O sistema mostra cada regra quebrada (mais de 3 cartões, esforço acima de 5, menos de 4 $ ou 4 ♥, mais de 1 vermelho, 3 amarelos ou vermelhos juntos) e deixa salvar mesmo assim.
2. O fluxo segue no passo seguinte.

**A2b, B4b. A confiança da onda está escrita num formato que o painel não escreve:**
1. O sistema avisa, antes de salvar, que vai deixar a confiança da onda como está.
2. O fluxo segue no passo seguinte.

**A4a, B6a, C4a. O mapa mudou desde a leitura (o agente o editou, por exemplo):**
1. O sistema não grava nada e pede para reler o mapa.
2. A operação é cancelada.

**A4b, B6b, C4b. Um passo do workflow está rodando na worktree:**
1. O sistema recusa a gravação com o nome do passo, e ela fica para depois (RN-13).
2. A operação é cancelada.

**C3a. O dono desiste:**
1. Nada é gravado.
2. A operação é cancelada.

- **Requisitos Não-Funcionais Específicos:**
  - Gravar mexe só nas linhas que a edição muda e só em `.md` dentro da worktree lida (RNF-03, RN-05).

## Pontos a validar

- O apagar não mexe nas linhas que citam o cartão. Foi "decidido na construção" da H8.2, e o dono pode mudar.
- A regra 2 do CLAUDE.md diz que o painel grava no mapa **e no produto**. A tela só grava o mapa. O produto **deve** ganhar edição na tela, ou a regra **deve** dizer só o mapa?

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor: o ramo B como outro começo do caso, o número seguinte ao maior e o aviso da confiança da onda como A2b e B4b, antes de salvar |
