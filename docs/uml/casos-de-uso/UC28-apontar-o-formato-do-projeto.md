> **Estado:** em validação, revisado pelo agente revisor em 09/12/2026, a validar pelo dono · **Versão:** 0.1 · **Data:** 09/12/2026 · **Origem:** C51, O7, F25 e a dúvida D8 do produto, a história H16.3 do mapa · **Diagrama:** [Começar](diagrama-comecar.md)

# UC28 · Apontar o formato do projeto

- **Identificação:** UC28
- **Caso de uso:** Apontar o formato do projeto
- **Breve descrição:** Quando o painel não acha o mapa de histórias ou o quadro de construção do projeto, porque o arquivo está noutro lugar ou com outro nome, o dono aponta o arquivo no diagnóstico. A escolha fica guardada no app, por projeto, e nunca no projeto, e vale em toda worktree dele. O dono também pode esquecer a escolha, e o painel volta a procurar sozinho.
- **Ator:** Dono do projeto
- **Prioridade:** Importante
- **Pré-Condições:** o diagnóstico do projeto aberto (UC03).
- **Pós-Condições:** o mapa ou o quadro apontado é o que o painel lê, no quadro de requisitos, no story map e no Kanban; nenhum arquivo do projeto mudou.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto clica em "Apontar" no item do mapa de histórias ou do quadro de construção do diagnóstico, ou em "Apontar um", na linha que diz que o painel não achou um quadro. | 2. O sistema abre a janela do macOS para escolher um arquivo Markdown, começando na pasta lida. |
| 3. O Dono do projeto escolhe o arquivo. | 4. O sistema confere o arquivo (RN-21): um `.md` (também o arquivo para onde um link leva) dentro do projeto, na pasta lida ou na principal do repositório, e fora de outra worktree ou de outro repositório que fique dentro dele; para o quadro, até 1 MB, com a tabela "ID", "Tarefa" e "Depende de" e a pasta `tarefas/` ao lado. |
| | 5. O sistema guarda, na pasta de configuração do app, o caminho do arquivo relativo à pasta do projeto, com a pasta principal do repositório como chave: a de uma worktree é a principal dela, e um submódulo é um projeto à parte. |
| | 6. O sistema relê o projeto, com uma leitura nova do quadro: o apontado vem antes do que o painel acharia sozinho, em qualquer das pastas que ele lê, e o item do diagnóstico diz "apontado na tela", com o arquivo e o botão "Esquecer". |

- **Sequências Alternativas (Fluxos Alternativos):**

**3a. O Dono do projeto fecha a janela sem escolher:**
1. Nada muda.
2. O caso termina.

**4a. O arquivo está fora do projeto ou dentro de outra worktree ou repositório, não é `.md`, ou é o quadro sem a tabela, sem a pasta `tarefas/` ao lado ou com mais de 1 MB:**
1. O sistema não guarda a escolha e diz o motivo no item.
2. O caso termina.

**6a. Numa worktree, o arquivo apontado não existe:**
1. O painel procura sozinho, como se nada tivesse sido apontado, e o item diz que o apontado não está nesta worktree.
2. O caso termina.

**6b. O quadro apontado existe, mas perdeu a tabela ou a pasta `tarefas/` ao lado:**
1. O painel procura o quadro sozinho, e o item diz que o apontado perdeu a tabela ou a pasta `tarefas/`.
2. O caso termina.

**7a. O Dono do projeto clica em "Esquecer":**
1. O sistema apaga a escolha guardada, e o painel volta a procurar sozinho.
2. O caso termina.

- **Requisitos Não-Funcionais Específicos:**
  - A escolha e a releitura correm fora da thread principal (RNF-01).
  - O painel não escreve no projeto para guardar a escolha (RNF-03), e não chama a rede (RNF-10).
  - O arquivo das escolhas que existe e não se deixa ler não é sobrescrito: a escolha nova vale até o app fechar. A gravação troca o arquivo inteiro de uma vez.
  - Fora do app de desktop, no navegador, o diagnóstico não mostra os botões de apontar.

## Pontos a validar

- **A escolha no app, e não no projeto (D8).** O cartão C51 já dizia "guardada no app, nunca no projeto", e a regra 2 do repositório não deixa o painel escrever no projeto. O projeto declarar o formato num arquivo dele continua possível depois, como outra fonte, mas a D8 segue aberta no produto até o dono decidir.
- **Só o mapa e o quadro.** O diário das ondas tem o formato do próprio método (`coverage/onda-<N>/`), e apontar uma pasta noutro formato não faria o painel entendê-la. O produto e a UML ficam para depois, se aparecerem noutro lugar num projeto real.
- **O caminho relativo vale em toda worktree.** O mapa, que está no git, existe em cada worktree; o quadro, fora do git, só na pasta principal, onde o painel já o procura.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 09/12/2026 | Primeira versão, da história H16.3 (C51) |
| 0.1 | 09/12/2026 | Revisão do agente revisor: o "Apontar um" (passo 1), a outra worktree, o submódulo, o link para um arquivo que não é `.md` e o quadro de mais de 1 MB (4 e 4a), a chave do projeto (5), a leitura nova e o apontado antes em qualquer pasta (6), o quadro que deixou de ser quadro (6b) e o arquivo das escolhas que não se lê |
