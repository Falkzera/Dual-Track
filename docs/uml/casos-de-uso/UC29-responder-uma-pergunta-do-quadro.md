> **Estado:** em validação, revisado pelo agente revisor em 09/12/2026, a validar pelo dono · **Versão:** 0.1 · **Data:** 09/12/2026 · **Origem:** C56, O3 e F30, a história H16.4 do mapa · **Diagrama:** [Orquestrar as sessões](diagrama-orquestrar-as-sessoes.md)

# UC29 · Responder uma pergunta do quadro

- **Identificação:** UC29
- **Caso de uso:** Responder uma pergunta do quadro
- **Breve descrição:** Na janela "Esperando você", o dono escreve a resposta de uma pergunta aberta que um agente deixou no quadro de construção. O painel grava a resposta no arquivo de perguntas do projeto, no fim da seção da pergunta, na linha que os agentes já leem e que o painel já reconhece como resposta. Só essa linha muda, e só se a pergunta não mudou desde a leitura.
- **Ator:** Dono do projeto
- **Prioridade:** Importante
- **Pré-Condições:** a janela "Esperando você" aberta (UC27), com uma pergunta aberta do arquivo de perguntas, no app de desktop.
- **Pós-Condições:** a seção da pergunta termina na linha "**Resposta do dono (dd/mm/aaaa):** <resposta>", e a pergunta conta como respondida (RN-20); o resto do arquivo e do projeto não mudou.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto escreve a resposta na caixa de uma pergunta aberta, na janela "Esperando você", e clica em "Responder". | 2. O sistema relê o quadro de construção (UC26) e o arquivo de perguntas ao lado dele, e acha nele a seção da pergunta exatamente como a janela a leu, uma vez só, e só como uma pergunta inteira: sem outro título fora dos blocos de código, com todo bloco fechado e sem ser a resposta geral (RN-22). |
| | 3. O sistema acrescenta no fim da seção, depois de uma linha em branco, a linha "**Resposta do dono (dd/mm/aaaa):** <resposta>", com a data do dia, e grava o arquivo: escreve um arquivo novo ao lado e troca o nome, para o arquivo de perguntas nunca ficar pela metade. O resto dele fica como está, inclusive o que um agente escreveu depois da leitura. |
| | 4. O sistema relê o quadro: a pergunta passa às respondidas, e o sino conta uma a menos. |

- **Sequências Alternativas (Fluxos Alternativos):**

**1a. A pergunta traz uma resposta sugerida (a linha que começa com "**Resposta sugerida"), e o Dono do projeto clica em "Fica a sugerida":**
1. O sistema põe "Fica a resposta sugerida." na caixa, sem gravar nada.
2. O fluxo segue no passo 1.

**1c. Um bloco de código da pergunta não fecha e engole as perguntas seguintes:**
1. A janela não mostra a caixa e diz para responder no arquivo de perguntas, porque a resposta cairia noutra pergunta.
2. O caso termina.

**1b. A caixa está vazia ou só com espaços:**
1. O botão "Responder" fica desligado.
2. O caso termina.

**2a. A seção mudou, sumiu ou aparece mais de uma vez no arquivo:**
1. O sistema não grava nada, diz na janela que a pergunta mudou desde a leitura e relê o quadro, para a janela mostrar a pergunta como está agora. A resposta fica na caixa.
2. O caso termina.

**2b. O projeto não tem mais o quadro, o arquivo de perguntas não se deixa regravar inteiro (passa de 1 MB, passaria com a resposta, não é UTF-8 ou usa quebras de linha do Windows, CRLF) ou a data do dia não veio no formato dd/mm/aaaa:**
1. O sistema não grava nada e diz o motivo na janela; quando o arquivo é o problema, diz para responder nele mesmo.
2. O caso termina.

**3a. Uma linha da resposta começa com "#", "```" ou "~~~", ou a resposta tem uma quebra de linha que não é a do arquivo:**
1. O sistema grava essa linha com uma barra invertida na frente, para a resposta não abrir uma seção nova nem um bloco de código no arquivo. Toda quebra de linha (o "\r" e os separadores de linha e de parágrafo do Unicode) vira a do arquivo, e o caractere invisível U+FEFF sai, porque a tela não lê a resposta através deles (RN-22).
2. O fluxo segue no passo 3.

- **Requisitos Não-Funcionais Específicos:**
  - A releitura e a gravação correm fora da thread principal (RNF-01). O botão fica desligado enquanto grava, e o sistema grava uma resposta de cada vez, também entre duas caixas.
  - O painel grava no projeto só a linha da resposta (RNF-03, com a exceção da RN-22) e não chama a rede (RNF-10).
  - Fora do app de desktop, no navegador, a janela não mostra a caixa de resposta.

## Pontos a validar

- **A exceção da regra 2 cresce.** O painel passa a gravar no arquivo de perguntas, que é do projeto observado (no projeto real, fora do git, na pasta principal). A trava é a seção da pergunta, e não o arquivo todo, porque os agentes escrevem nele o tempo todo e a trava no arquivo recusaria quase toda resposta. Entre reler e gravar passam milissegundos, e uma escrita de agente bem nesse instante pode se perder.
- **O agente vê a resposta quando relê o arquivo.** O painel não avisa a sessão do agente: mandar a resposta ao terminal dele seria falar com o agente, e o arquivo de perguntas já é o canal do projeto.
- **O arquivo novo ao lado.** Por um instante, ao lado do arquivo de perguntas, existe o arquivo novo (`.perguntas.md.dual-track-...`), que depois toma o nome dele. Ele é criado só se não existe, para um link deixado no caminho não levar a gravação para fora.
- **A data é a do dia, sem hora,** como as perguntas, e "Resposta do dono" é o rótulo que o projeto real já usa.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 09/12/2026 | Primeira versão, da história H16.4 (C56) |
| 0.1 | 09/12/2026 | Revisão do agente revisor: só uma pergunta inteira recebe resposta (passo 2), o bloco que não fecha (1c), o arquivo com CRLF ou que passaria de 1 MB (2b), as quebras de linha e o U+FEFF da resposta (3a), o arquivo novo ao lado (passo 3) e uma resposta de cada vez entre as caixas |
