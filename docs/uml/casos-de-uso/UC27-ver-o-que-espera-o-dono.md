> **Estado:** em validação; a 0.1 revisada pelo agente revisor em 09/12/2026 e a validar pelo dono, e a 0.2, com o UC29, revisado pelo agente revisor em 09/12/2026, a validar pelo dono · **Versão:** 0.2 · **Data:** 09/12/2026 · **Origem:** C50, O7, O3 e F24, a história H16.2 do mapa · **Diagrama:** [Orquestrar as sessões](diagrama-orquestrar-as-sessoes.md)

# UC27 · Ver o que espera o dono

- **Identificação:** UC27
- **Caso de uso:** Ver o que espera o dono
- **Breve descrição:** O dono vê, numa janela aberta pelo sino do topo, tudo o que espera por ele: as sessões que pedem uma resposta, as perguntas que os agentes deixaram no quadro de construção e ainda não foram respondidas e os achados de um agente supervisor nas tarefas que não terminaram. As perguntas respondidas ficam à parte, recolhidas. O dono responde a sessão por ela, e a pergunta na própria janela (UC29) ou no arquivo de perguntas do projeto.
- **Ator:** Dono do projeto
- **Prioridade:** Importante
- **Pré-Condições:** um projeto aberto (UC01).
- **Pós-Condições:** o dono sabe o que espera por ele; nada muda no projeto.
- **Pontos de extensão:** Responder uma pergunta do quadro (passo 5, em cada pergunta aberta), desde a versão 0.2
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| | 1. Include Ler o quadro de construção. Além das tarefas, o sistema lê, ao lado do quadro, o arquivo `perguntas.md` e, na pasta `supervisao/`, o arquivo `<ID>.md` de cada tarefa do quadro, quando ele não está vazio. |
| | 2. O sistema separa as perguntas pelas seções `## ` do arquivo, fora dos blocos de código, e dá cada uma como respondida ou aberta (RN-20): respondida pela linha "**Resposta ...:**" com texto, nela ou na linha seguinte, e não pela sugestão nem pelas respostas possíveis. Do título da seção tira a data, a referência (o ID de uma tarefa, quando é um) e o assunto, como em `## 09/12/2026 · E2.4 · O atalho na busca`. |
| | 3. O sino do topo conta as sessões que esperam o dono (UC12), as perguntas abertas e as tarefas não feitas com achados da supervisão, e o cartão de cada tarefa no Kanban diz quantas perguntas abertas são dela e se a supervisão deixou achados. A referência vale com outra caixa, com negrito ou crase, e separada por vírgula, barra ou "e", como as dependências do quadro. |
| 4. O Dono do projeto clica no sino. | 5. O sistema abre a janela "Esperando você": as sessões que esperam, cada uma levando a ela com um clique; as perguntas abertas, a mais nova primeiro, com o texto de cada uma legível; os achados da supervisão por tarefa; e, recolhidas no fim, as perguntas respondidas, cada uma dizendo como foi respondida. |
| 6. O Dono do projeto fecha a janela. | 7. O caso termina. |

- **Sequências Alternativas (Fluxos Alternativos):**

**1a. O projeto não tem quadro de construção, ou o quadro não tem `perguntas.md` nem `supervisao/`:**
1. O sino conta só as sessões que esperam, e o clique leva à mais recente delas, como antes (UC12).
2. O caso termina.

**2a. A seção é uma resposta geral, com o título começando por "Respostas" e uma data, como "## Respostas do dono · 08/12/2026, 22h50 · ficam as sugestões das perguntas anteriores":**
1. A seção não é pergunta. As perguntas sem resposta própria de antes da data dela ficam respondidas "pela resposta geral de 08/12/2026"; as do mesmo dia também, com "conferir na mão se ela veio depois", porque a pergunta só tem a data e pode ter vindo depois da hora da resposta (RN-20). Com uma data impossível, como 99/99, a seção não responde nada.
2. O fluxo segue no passo 2, na seção seguinte.

**2b. O título da seção não tem data:**
1. A pergunta só fica respondida pela resposta escrita nela; a resposta geral não a alcança.
2. O fluxo segue no passo 2, na seção seguinte.

**2c. O arquivo de perguntas existe, mas não se deixa ler (passa de 1 MB, por exemplo):**
1. O sino conta o arquivo, e a janela diz que as perguntas dele ficam a conferir na mão (RN-20).
2. O fluxo segue no passo 3.

**3a. O achado da supervisão é de uma tarefa feita:**
1. O achado não conta no sino nem aparece no cartão, como o próprio quadro faz.
2. O fluxo segue no passo 3.

**4a. Não há nada esperando o dono:**
1. O sino não aparece.
2. O caso termina.

- **Requisitos Não-Funcionais Específicos:**
  - O quadro, as perguntas e a supervisão são lidos por um comando assíncrono, fora da thread principal (RNF-01), relidos a cada 10 s pelo sino e a cada 5 s com o Kanban aberto, uma leitura de cada vez: a leitura em curso, ou a de menos de 4 s, serve aos dois (RNF-02). Os achados da supervisão somam no máximo 1 MB por leitura.
  - O painel não escreve no arquivo de perguntas nem na supervisão (RNF-03), e não chama a rede (RNF-10).

## Pontos a validar

- **A resposta geral do mesmo dia.** O título dela tem a hora, e o das perguntas só a data. A pergunta do mesmo dia fica respondida, com "conferir na mão se ela veio depois" na lista das respondidas, e não conta no sino. Contá-la como aberta daria, no projeto real, 26 avisos de perguntas que a resposta geral quis responder.
- **A supervisão no sino.** Os achados de um supervisor são em boa parte para o agente que constrói, e não para o dono. Eles contam no sino ou só aparecem no cartão?
- **O nome do arquivo** `perguntas.md` e da pasta `supervisao/` são os do projeto real. Outro nome fica de fora até o C51, em que a pessoa aponta o formato na tela.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 09/12/2026 | Primeira versão, da história H16.2 (C50) |
| 0.1 | 09/12/2026 | Revisão do agente revisor: a resposta com texto e fora dos blocos de código (passo 2), a referência escrita de outro jeito (passo 3), a resposta geral do mesmo dia e a data impossível (2a), o arquivo que não se deixa ler (2c) e a leitura dividida entre o sino e o Kanban |
| 0.2 | 09/12/2026 | Onda 16 (H16.4): o ponto de extensão Responder uma pergunta do quadro (UC29) |
