> **Estado:** em validação; a 0.1 revisada pelo agente revisor em 09/12/2026 e a validar pelo dono, e a 0.2, com as perguntas e a supervisão, revisado pelo agente revisor em 09/12/2026, a validar pelo dono · **Versão:** 0.2 · **Data:** 09/12/2026 · **Origem:** C49, C50, O7, F24 e F25, as histórias H16.1 e H16.2 do mapa · **Diagrama:** [Acompanhar a entrega](diagrama-acompanhar-a-entrega.md)

# UC26 · Ler o quadro de construção

- **Identificação:** UC26
- **Caso de uso:** Ler o quadro de construção
- **Breve descrição:** Lê o quadro de tarefas que um projeto usa para coordenar várias sessões ao mesmo tempo: uma tabela em Markdown com o ID, a tarefa e do que ela depende, e uma pasta por tarefa pega, com quem pegou, as notas do andamento e o fim. É incluído pelo Kanban (UC19), que põe cada tarefa numa coluna, e pelo que espera o dono (UC27), que lê também as perguntas e a supervisão, e serve ao projeto que guarda o andamento fora do git.
- **Ator:** nenhum (caso incluído)
- **Prioridade:** Importante
- **Pré-Condições:** um projeto aberto (UC01) que está no git.
- **Pós-Condições:** quem incluiu o caso tem as tarefas do quadro, cada uma com o estado; nada muda no projeto.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| | 1. Este caso de uso começa quando o Kanban pede o quadro do projeto, e o sistema procura na pasta principal do repositório, a primeira da lista das worktrees, e na pasta lida. Em cada uma, olha a raiz e as pastas de primeiro nível, sem as escondidas e sem as de dependência ou de build. |
| | 2. O quadro é o Markdown, na raiz ou numa pasta de primeiro nível, com uma tabela cujo cabeçalho tem "ID", "Tarefa" (ou "Tarefas") e "Depende de" (ou "Dependências"), ao lado de uma pasta `tarefas/`. Com mais de um, vale o que tem mais tarefas pegas em `tarefas/` e, empatando, mais linhas: o exemplo de um guia ao lado não toma o lugar do quadro. |
| | 3. O sistema lê cada linha da tabela: o ID, a tarefa (a barra escapada `\|` fica no texto), as dependências, separadas por vírgula, ponto e vírgula, barra ou "e" ("nada", "nenhum", "nenhuma", "-" ou "—" quer dizer nenhuma), e o tipo, quando a coluna existe. O ID repetido noutra tabela fica com a primeira linha. |
| | 4. Da pasta `tarefas/<ID>/` de cada tarefa, o sistema lê quem pegou e quando (`dono.txt`, as linhas `quem:` e `inicio:`), as notas, uma por linha com a data e a hora no começo (`notas.txt`, lidas pelo fim, os últimos 64 KB, e a última nota é a última com data), e o fim (`feito.txt`, a linha `fim:` e o resumo). O `feito.txt` que existe diz que a tarefa terminou, mesmo quando não se deixa ler ("sem data"). Conta também as vezes que a tarefa foi largada, pelas pastas `tarefas/.largadas/<ID>-AAAAMMDD-HHMMSS`. |
| | 5. O sistema dá o estado de cada tarefa (RN-19): feita, com o `feito.txt`; em andamento, com a pasta e sem ele; livre, sem pasta e com todas as dependências feitas; esperando, sem pasta e com alguma dependência que não está feita. |
| | 6. O sistema lê, ao lado do quadro, o arquivo `perguntas.md` e, na pasta `supervisao/`, o `<ID>.md` não vazio de cada tarefa do quadro, sem seguir link simbólico que saia do quadro e até 1 MB cada, e os achados somam no máximo 1 MB. O arquivo de perguntas que existe e não se deixa ler volta marcado assim, e não vazio. |
| | 7. O sistema devolve as tarefas a quem incluiu o caso, na ordem do quadro, com a fonte "quadro" (RN-17), a pasta e o arquivo do quadro, o texto das perguntas e os achados da supervisão. |

- **Sequências Alternativas (Fluxos Alternativos):**

**2a. Nenhum Markdown tem a tabela, ou a pasta `tarefas/` falta ao lado dele:**
1. O quadro volta vazio, e o Kanban fica com o diário, o git e o mapa, como antes.
2. O caso termina.

**3a. O ID da linha tem um caractere fora de letra, número, ponto, hífen e sublinhado, ou começa por ponto:**
1. A linha não vira tarefa, e nenhum arquivo é lido por ela (RN-19).
2. O fluxo segue no passo 3, na linha seguinte.

**3b. A dependência não está no quadro:**
1. A dependência conta como não feita, e a tarefa espera por ela, como o próprio quadro faz.
2. O fluxo segue no passo 3.

**4a. A pasta da tarefa, um arquivo dela, a pasta `tarefas/` ou a `.largadas/` é um link simbólico, ou o quadro aponta para fora do projeto:**
1. O sistema não o segue: a tarefa fica como se a pasta não tivesse o arquivo, as largadas de fora não contam, e o quadro de fora, ou com `tarefas/` que é link, não é lido.
2. O fluxo segue no passo 4, na tarefa seguinte.

- **Requisitos Não-Funcionais Específicos:**
  - A leitura é um comando assíncrono, fora da thread principal (RNF-01), relida a cada 5 s só enquanto o Kanban está aberto, uma de cada vez (RNF-02).
  - O painel só lê o quadro; quem pega, anota, conclui e larga a tarefa são as sessões, pelos comandos do próprio projeto (RNF-03).
  - O git é chamado só para listar as worktrees, com `--no-optional-locks`, e o painel não chama a rede (RNF-10).

## Pontos a validar

- **O quadro como variação reconhecida.** Ele veio do projeto real que coordena várias sessões ao mesmo tempo (F24, F25). Se vira o formato que o método recomenda é a D7, que segue aberta.
- **Os nomes dos arquivos da tarefa** (`dono.txt`, `notas.txt`, `feito.txt` e a pasta `.largadas/`) são os desse projeto. Outro projeto com outros nomes fica sem quadro até o C51, em que a pessoa aponta o formato na tela.
- **A prioridade** foi proposta pelo $$$ e pelo ♥♥♥ do C49, que o dono ainda não confirmou.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 09/12/2026 | Primeira versão, da história H16.1 (C49) |
| 0.1 | 09/12/2026 | Revisão do agente revisor: a escolha entre mais de um Markdown, as variações da tabela, as notas pelo fim, o fim que não se deixa ler e os links simbólicos (passos 2 a 4, 3a e 4a) |
| 0.2 | 09/12/2026 | Onda 16 (H16.2): as perguntas e a supervisão lidas junto com o quadro (passo 6), incluído também pelo UC27 |
