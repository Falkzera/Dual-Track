> **Estado:** em validação; a 0.5, com o UC25, revisada pelo agente revisor em 09/12/2026 e a validar pelo dono, a 0.6, com o UC26, revisada pelo agente revisor em 09/12/2026 e a validar pelo dono, a 0.7, com o UC27, revisada pelo agente revisor em 09/12/2026 e a validar pelo dono, a 0.8, com o UC28, revisada pelo agente revisor em 09/12/2026 e a validar pelo dono, a 0.9, com o UC29, revisado pelo agente revisor em 09/12/2026, a validar pelo dono, a 0.10, com a RN-23, revisada pelo agente revisor em 09/12/2026, a validar pelo dono, a 0.11, com a RN-24, revisada pelo agente revisor em 09/12/2026, a validar pelo dono, e a 0.12, com a RN-23 do destaque, revisada pelo agente revisor em 10/12/2026, a validar pelo dono · **Versão:** 0.12 · **Data:** 10/12/2026 · **Origem:** o código na `main` (commit e301239), o `docs/produto.md`, o `docs/mapa-de-historias.md`, o README, o CLAUDE.md e os `agent.md`

# Documento de requisitos · Dual-Track Studio

## 1. Introdução

### 1.1 Objetivos do documento
Especificar, em casos de uso, o que o Dual-Track faz hoje, depois das ondas 1 a 9, e o que a onda 15 muda, escrito antes do código dela. O sistema veio antes da documentação, então os casos saíram do código e dos documentos que já existiam, e servem para três coisas: o contrato de quem constrói e de quem testa as próximas ondas (agentes e pessoas de fora, desde que o código abriu), a reavaliação do que o código faz contra o que o dono pediu e a base das classes e dos objetos.

### 1.2 Público ao qual se destina
O dono do Dual-Track, que valida o negócio. Quem contribui pelo `CONTRIBUTING.md`. Os agentes que constroem e testam as próximas ondas, que recebem estes documentos como contexto.

### 1.3 Termos e acrônimos

| Termo | Significado |
|---|---|
| UC | Caso de uso |
| RNF, RN | Requisito não funcional e regra de negócio, com os IDs do `docs/produto.md` |
| Projeto | A pasta de um repositório aberta no painel, como no VS Code |
| Worktree | Uma das pastas de trabalho do mesmo repositório git, cada uma na sua branch. O painel lê uma por vez, a worktree lida |
| Onda | Um lote de até 3 cartões construído junto, com número e título no mapa |
| Cartão | Uma funcionalidade revisada do mapa (C01 em diante), com esforço (E), valor de negócio ($), valor para quem usa (♥), confiança e onda |
| História | O cartão escrito para construir ("Como dono, quero..."), com id `H<onda>.<n>`, a trilha (leve ou crítica) e os cenários |
| Cenário | Um critério de aceite em Gherkin (Dado, Quando, Então) |
| Diário | A pasta `coverage/onda-<N>/` em que o workflow grava cada passo de cada história |
| Passo | Uma fase do workflow numa história (1 teste, 2 construção, 3 revisão, 4 conserto), gravada como `<história>-<fase>-<papel>.inicio` e `.json` |
| Sessão | Uma conversa do Claude Code, aberta (com processo vivo) ou encerrada há pouco |
| Subagente, workflow | Os agentes que uma sessão lança, sozinhos ou num workflow em segundo plano |
| Quadro | Os oito frames da oficina de discovery, desenhados a partir do produto, do discovery e do mapa |
| Leitura rápida | A aba do terminal que roda só comandos de leitura, sem shell |
| Limites do agente | O "não faz": as regras que entram no contexto do agente e, com `[bloqueia: termos]`, barram comandos da leitura rápida |
| Conferir na mão | O estado do cenário sem teste automático, que alguém confere antes do merge |

### 1.4 Referências
- `docs/produto.md`, com as falas do dono F0 a F26 (de 16/11/2026 a 09/12/2026), as certezas, as regras de negócio e os requisitos não funcionais.
- `docs/mapa-de-historias.md`, com os cartões C01 a C54, as ondas 1 a 17 e as histórias das ondas 8, 9 e 15.
- `README.md`, `CLAUDE.md`, `src/agent.md`, `src-tauri/src/agent.md` e `docs/roteiro-de-evolucao.md`.
- O código na `main`, no commit e301239, de 04/12/2026.

## 2. Descrição geral do sistema

### 2.1 Abrangência e sistemas relacionados
O Dual-Track é um app de desktop local, para o macOS, que abre a pasta de um projeto feito com agentes de IA e mostra duas visões dele: os requisitos (o quadro, o story map e os cartões) e o desenvolvimento (as sessões, o Kanban, os testes e o código). Ele só lê o projeto observado, com uma exceção: grava no mapa de histórias a edição que a pessoa salva na tela (RN-05). Quem escreve código é o agente que a pessoa abre no terminal integrado.

**Fica fora desta documentação** o que ainda não tem código nem caso de uso: a atividade Verificar, as ondas 10 a 14 (C28, C29, C33 e C35 a C45) e as 16 e 17 (C49 a C54), e os cartões sem onda (C30 a C32, C34). A onda 15 (C46 a C48) já está aqui, com a UC24 e as versões novas das fichas que ela muda. Pelo portão da documentação, os casos de uso de cada onda vêm antes do código dela.

**Os sistemas relacionados**, que também são atores: o Claude Code, o Codex e o Antigravity CLI (os agentes de IA), o workflow que grava o diário das ondas, o git, o macOS, o servidor de voz local e o OrbStack.

**As seis perguntas do slide 35.** Quem usa é o dono do projeto. Quem instala e mantém é a mesma pessoa, que baixa o `.dmg` ou roda pelo código, sem caso de uso próprio. Quem liga e desliga é o dono, e ao fechar o app tudo o que ele subiu (os terminais e o servidor de voz) se encerra. Nenhum sistema usa o Dual-Track. Quem recebe informação é o dono, na tela e pela notificação do macOS. Quem fornece informação são o Claude Code, o workflow, o git, o OrbStack e o servidor de voz, e o relógio dispara a vigia das sessões.

### 2.2 Descrição dos usuários

| Ator | Quem é | O que quer do sistema |
|---|---|---|
| Dono do projeto | O papel de quem abre a pasta de um projeto no painel, decide o que construir e confere o que os agentes entregam | Abrir e diagnosticar o projeto, ver e corrigir os requisitos, saber que sessão espera por ele, conversar com o agente e conferir a entrega (UC01 a UC22) |
| Relógio | O tempo, que a cada 2 s dispara a leitura das sessões, com a janela à vista ou não | Avisar a sessão que passa a esperar ou que termina (UC15) |
| Agente de IA | Sistema. O Claude Code, o Codex ou o Antigravity CLI, aberto no terminal integrado | Receber o pedido e o contexto da história (UC16) |
| Claude Code | Sistema, e é um Agente de IA. Além de ser aberto no terminal, grava o registro das sessões, as conversas, os subagentes e o jornal dos workflows | Fornecer o estado de cada sessão (UC12) e as conversas encerradas (UC14) |
| Workflow das ondas | Sistema. O workflow de desenvolvimento que grava o diário `coverage/onda-<N>/` de cada passo | Fornecer em que passo cada história está e o estado de cada cenário (UC02, UC21, UC23) |
| Git | Sistema. O repositório do projeto, lido sempre com `--no-optional-locks` | Fornecer as worktrees, as branches, os commits, o diff, se o PR entrou na `main` e o andamento de cada branch e dos PRs na base (UC01, UC02, UC03, UC22, UC23, UC24) |
| macOS | Sistema. A janela de escolher pasta, a central de notificações e o Dock | Mostrar a janela de escolher pasta (UC01) e receber o aviso (UC15) |
| Servidor de voz | Sistema local, na porta 5219, que o app sobe se achar o ambiente e a voz de referência | Falar a pauta da ligação (UC11) |
| OrbStack | Sistema. As máquinas e os contêineres em que os testes podem rodar | Fornecer as máquinas, os contêineres e o que roda neles (UC21) |

## 3. Casos de uso

### 3.1 Diagramas
Um diagrama por assunto. Os assuntos seguem as atividades do story map que já têm código, com dois ajustes. "Conversar com o agente" saiu de Orquestrar as sessões, onde estão as tarefas "conversar no terminal · cercar o agente" do C02, porque falar com o agente e acompanhar o que ele faz são objetivos diferentes do dono. E a atividade Por baixo, que é o que sustenta as outras e não um objetivo do dono, foi dividida entre Começar (C10, a worktree lida) e Acompanhar a entrega (C01, a leitura do diário).
- [Começar](casos-de-uso/diagrama-comecar.md)
- [Decidir o que construir](casos-de-uso/diagrama-decidir-o-que-construir.md)
- [Orquestrar as sessões](casos-de-uso/diagrama-orquestrar-as-sessoes.md)
- [Conversar com o agente](casos-de-uso/diagrama-conversar-com-o-agente.md)
- [Acompanhar a entrega](casos-de-uso/diagrama-acompanhar-a-entrega.md)

### 3.2 Especificações

| ID | Caso de uso | Assunto | Ator | Prioridade | Cartões | Documento |
|---|---|---|---|---|---|---|
| UC01 | Abrir um projeto | Começar | Dono do projeto, macOS, Git | Essencial | C16 | [UC01](casos-de-uso/UC01-abrir-um-projeto.md) |
| UC02 | Escolher a worktree lida | Começar | Dono do projeto, Git, Workflow das ondas | Importante | C10, C47 | [UC02](casos-de-uso/UC02-escolher-a-worktree-lida.md) |
| UC03 | Diagnosticar o projeto | Começar | Dono do projeto | Essencial | C17, C48, C58 | [UC03](casos-de-uso/UC03-diagnosticar-o-projeto.md) |
| UC04 | Pedir ao agente os documentos que faltam | Começar | Dono do projeto | Importante | C17, C48 | [UC04](casos-de-uso/UC04-pedir-ao-agente-os-documentos-que-faltam.md) |
| UC28 | Apontar o formato do projeto | Começar | Dono do projeto | Importante | C51 | [UC28](casos-de-uso/UC28-apontar-o-formato-do-projeto.md) |
| UC05 | Aprender a usar o painel | Começar | Dono do projeto | Desejável | C18 | [UC05](casos-de-uso/UC05-aprender-a-usar-o-painel.md) |
| UC06 | Ajustar a tela | Começar | Dono do projeto | Desejável | C15 | [UC06](casos-de-uso/UC06-ajustar-a-tela.md) |
| UC07 | Consultar os requisitos no quadro | Decidir o que construir | Dono do projeto | Importante | C07, C08, C09, C58 | [UC07](casos-de-uso/UC07-consultar-os-requisitos-no-quadro.md) |
| UC08 | Consultar o story map | Decidir o que construir | Dono do projeto | Importante | C11 | [UC08](casos-de-uso/UC08-consultar-o-story-map.md) |
| UC09 | Manter um cartão do mapa | Decidir o que construir | Dono do projeto | Essencial | C19, C23, C24 | [UC09](casos-de-uso/UC09-manter-um-cartao-do-mapa.md) |
| UC10 | Ir à fonte de uma referência | Decidir o que construir | Dono do projeto | Importante | C20, C22, C58 | [UC10](casos-de-uso/UC10-ir-a-fonte-de-uma-referencia.md) |
| UC11 | Validar as histórias por ligação | Decidir o que construir | Dono do projeto, Servidor de voz | Desejável | C06 | [UC11](casos-de-uso/UC11-validar-as-historias-por-ligacao.md) |
| UC12 | Acompanhar as sessões do projeto | Orquestrar as sessões | Dono do projeto, Claude Code | Essencial | C14, C59 | [UC12](casos-de-uso/UC12-acompanhar-as-sessoes-do-projeto.md) |
| UC13 | Arrumar uma sessão | Orquestrar as sessões | Dono do projeto | Importante | C25 | [UC13](casos-de-uso/UC13-arrumar-uma-sessao.md) |
| UC14 | Retomar uma sessão encerrada | Orquestrar as sessões | Dono do projeto, Claude Code | Importante | C26 | [UC14](casos-de-uso/UC14-retomar-uma-sessao-encerrada.md) |
| UC15 | Avisar a sessão que espera ou termina | Orquestrar as sessões | Relógio, Dono do projeto, macOS | Essencial | C13 | [UC15](casos-de-uso/UC15-avisar-a-sessao-que-espera-ou-termina.md) |
| UC16 | Conversar com o agente no terminal | Conversar com o agente | Dono do projeto, Agente de IA | Essencial | C02 | [UC16](casos-de-uso/UC16-conversar-com-o-agente-no-terminal.md) |
| UC17 | Rodar uma leitura rápida | Conversar com o agente | Dono do projeto | Importante | C02 | [UC17](casos-de-uso/UC17-rodar-uma-leitura-rapida.md) |
| UC18 | Manter os limites do agente | Conversar com o agente | Dono do projeto | Importante | nenhum | [UC18](casos-de-uso/UC18-manter-os-limites-do-agente.md) |
| UC19 | Acompanhar o Kanban do projeto | Acompanhar a entrega | Dono do projeto | Essencial | C03, C12, C46, C47, C57, C59 | [UC19](casos-de-uso/UC19-acompanhar-o-kanban-do-projeto.md) |
| UC20 | Conferir uma história | Acompanhar a entrega | Dono do projeto | Essencial | C03, C47 | [UC20](casos-de-uso/UC20-conferir-uma-historia.md) |
| UC21 | Acompanhar os testes | Acompanhar a entrega | Dono do projeto, OrbStack, Workflow das ondas | Importante | C04 | [UC21](casos-de-uso/UC21-acompanhar-os-testes.md) |
| UC22 | Ler o código da história | Acompanhar a entrega | Dono do projeto, Git | Importante | C05, C27, C59 | [UC22](casos-de-uso/UC22-ler-o-codigo-da-historia.md) |
| UC23 | Ler a onda da worktree | Acompanhar a entrega | (incluído) | Essencial | C01 | [UC23](casos-de-uso/UC23-ler-a-onda-da-worktree.md) |
| UC24 | Ler o andamento do git | Acompanhar a entrega | (incluído) | Essencial | C46, C47, C48 | [UC24](casos-de-uso/UC24-ler-o-andamento-do-git.md) |
| UC25 | Ver a UML do projeto | Decidir o que construir | Dono do projeto | Essencial | C53 | [UC25](casos-de-uso/UC25-ver-a-uml-do-projeto.md) |
| UC26 | Ler o quadro de construção | Acompanhar a entrega | (incluído) | Importante | C49, C50 | [UC26](casos-de-uso/UC26-ler-o-quadro-de-construcao.md) |
| UC27 | Ver o que espera o dono | Orquestrar as sessões | Dono do projeto | Importante | C50 | [UC27](casos-de-uso/UC27-ver-o-que-espera-o-dono.md) |
| UC29 | Responder uma pergunta do quadro | Orquestrar as sessões | Dono do projeto | Importante | C56 | [UC29](casos-de-uso/UC29-responder-uma-pergunta-do-quadro.md) |

## 4. Requisitos não funcionais genéricos

Os do `docs/produto.md`, com os mesmos IDs, e dois deduzidos do código. O tipo é o do slide 26.

| ID | Tipo | Requisito | Critério |
|---|---|---|---|
| RNF-01 | Desempenho | A janela não congela | Todo comando do Tauri que toca disco, git ou processo é assíncrono |
| RNF-02 | Desempenho | A leitura periódica não empilha | Toda leitura periódica tem a guarda de "já estou lendo" |
| RNF-03 | Segurança | O painel só lê o projeto observado, com as exceções da RN-05 e da RN-22 | Git com `--no-optional-locks`, e toda leitura nova da leitura rápida tem teste do que passa e do que é barrado |
| RNF-04 | Confiabilidade | A tela não inventa estado | O que não se sabe aparece como pendente, desconhecido ou "conferir na mão", nunca como verde |
| RNF-05 | Adequação a padrões | Nada fixo de uma onda, de uma história ou de uma pasta | Nenhum caminho de projeto ou da máquina de quem desenvolve no código, e dado de exemplo só no modo navegador e nos testes |
| RNF-06 | Adequação a padrões | Arquivo pequeno | Nenhum arquivo passa de 400 linhas, e os que passam estão nas dívidas |
| RNF-07 | Confiabilidade | Bug consertado não volta | Todo conserto tem um teste que falhou antes pelo motivo do bug |
| RNF-08 | Usabilidade | A tela fala a língua de quem usa | Todo texto de tela em português do Brasil |
| RNF-09 | Usabilidade | A tela é enxuta e tem os dois temas | Claro, escuro ou como o macOS, guardado no aparelho, com as cores só pelos tokens do tema |
| RNF-10 | Segurança | O projeto não sai da máquina | Nenhuma chamada de rede além do servidor de voz local e da IA que a pessoa abre no terminal |
| RNF-11 | Restrição de hardware e software | Roda no macOS, e a voz só no Apple Silicon | O app é Tauri v2 para o macOS; a voz pede o ambiente `~/.venvs/mlx-audio` (deduzido do README) |
| RNF-12 | Confiabilidade | O formato interno do Claude Code pode mudar sem quebrar a tela | Todo campo lido do registro das sessões e das conversas é opcional, e o que falta vira vazio, nunca erro (deduzido do `src-tauri/src/agent.md`) |

## 5. Regras de negócio

As RN-01 a RN-09 são as do `docs/produto.md`. As RN-10 em diante foram escritas no mapa, no README ou só no código, e as que vieram só do código estão marcadas como deduzidas.

| ID | Regra | Casos de uso afetados | Origem |
|---|---|---|---|
| RN-01 | A história só fica feita quando o PR dela entrou na `main` | UC19, UC23 | Produto |
| RN-02 | Cenário aprovado é o que o diário diz que passou, e o que não tem teste automático aparece como "conferir na mão" | UC20, UC23 | Produto |
| RN-03 | A cor do cartão é a confiança: verde, amarela ou vermelha | UC08, UC09 | Produto |
| RN-04 | A onda tem até 3 cartões, esforço somado até 5, pelo menos 4 $ e 4 ♥, no máximo 1 vermelho e nunca 3 amarelos ou vermelhos juntos, e o cartão que depende de outro vem depois dele. A tela avisa e não impede, e não confere a dependência | UC09 | Produto, mapa e H8.3 |
| RN-05 | O painel grava no mapa só a edição que a pessoa salvou, só as linhas que ela muda e só se o arquivo não mudou desde a leitura | UC09 | Produto |
| RN-06 | Só reabre um projeto que já foi aberto pela janela de escolher pasta | UC01 | Produto |
| RN-07 | A sessão sem trabalhar e sem mudar de estado há mais de 1 h fica quieta e sai do sino e do Dock | UC12, UC15 | Produto |
| RN-08, RN-09 | A revisão e a segurança por história e a trilha conferida no diff | nenhum hoje | Produto, propostas das ondas 11 a 13 |
| RN-10 | Sessão encerrada é a conversa do projeto mexida nas últimas 8 h, que nenhum processo aberto registra e cuja pasta ainda existe e é do projeto | UC14 | Mapa, H9.2 |
| RN-11 | O aviso de que a sessão terminou só sai depois de 15 s ou mais de trabalho e de 8 s parada sem agente em segundo plano, e o mesmo aviso não se repete antes de 30 s | UC15 | Deduzida do `avisos.rs` |
| RN-12 | A leitura rápida aceita só 18 programas de leitura e os subcomandos de leitura do git, e corta a execução em 20 s e a saída em 256 KB | UC17 | Deduzida do `readonly_terminal.rs` e do `lib.rs` |
| RN-13 | A gravação no mapa é recusada enquanto um passo do workflow roda na worktree | UC09 | Deduzida do `files.rs` |
| RN-14 | A coluna do Kanban sai do diário. Com um passo da história em andamento, a fase 1 é Teste, a 2 é Construção e a 3 ou 4 é Revisão e conserto. Sem passo em andamento, a história com a fase 1 feita espera em Construção, e a com a fase 2, 3 ou 4 feita, em Revisão e conserto. A história completa (construção e revisão feitas, e o conserto feito ou pulado) fica em Validação humana até o PR da onda entrar na `main`, e aí fica Feita. O cartão da onda que ainda não tem passo fica na Fila | UC19, UC23 | README, `telemetry.rs` e `diary.rs` |
| RN-15 | A mesma história do diário em duas worktrees aparece uma vez, na mais adiantada. O cartão do git não passa por ela, porque o do branch é identificado pela pasta da worktree e o do PR pelo commit | UC19, UC24 | `src/agent.md`; o cartão do git, decisão do desenvolvimento de 09/12/2026, a validar pelo dono |
| RN-16 | Os ajustes, o nome, a cor e o grupo das sessões e os limites do agente ficam guardados no aparelho, nunca no projeto | UC06, UC13, UC18 | Mapa, H9.1 (o nome, a cor e o grupo), RNF-09 e F8 (os ajustes); os limites, deduzidos do `useNaoFaz.ts` |
| RN-17 | Todo estado no Kanban diz de que fonte veio (o diário da onda, o quadro de tarefas, o git, que inclui os PRs que entraram na base, e o mapa), e duas fontes que discordam aparecem as duas, sem o painel escolher uma em silêncio | UC19, UC24 | Produto, proposta da onda 15 |
| RN-18 | A imagem de um documento da UML só é lida de dentro do projeto: o link que sai dele, ou o link simbólico que aponta para fora dele, não é seguido, e só se lê arquivo de imagem (png, jpg, jpeg, gif, webp ou svg) de até 10 MB | UC25 | Mapa, H17.1, RNF-03 |
| RN-19 | O estado de uma tarefa do quadro de construção sai só dos arquivos dela: feita só com o arquivo do fim, em andamento com a pasta da tarefa, e livre ou esperando pelas dependências. O ID que não é só letra, número, ponto, hífen e sublinhado não vira tarefa nem caminho de arquivo, e o quadro é lido, nunca escrito | UC19, UC26 | Mapa, H16.1 (C49) |
| RN-20 | Uma pergunta do quadro está respondida quando a seção dela tem a resposta escrita (a linha "**Resposta ...:**" com texto, fora de um bloco de código) ou quando a data dela vem antes da de uma resposta geral (a seção "Respostas" com a data), e a tela diz qual das duas. A do mesmo dia da resposta geral fica respondida com "conferir na mão", porque pode ter vindo depois dela. O arquivo de perguntas que não se deixa ler conta no sino, a conferir. A sem resposta fica aberta, no sino e no cartão da tarefa dela. O achado da supervisão só conta enquanto a tarefa não está feita. O painel não escreve nas perguntas nem na supervisão | UC27 | Mapa, H16.2 (C50) |
| RN-21 | O formato apontado na tela fica guardado no app, por projeto, como o caminho do arquivo relativo à pasta do projeto, e nunca no projeto. Só vale um `.md` dentro do projeto, na pasta lida ou na principal do repositório, e fora de outra worktree ou de outro repositório que fique dentro dele; o quadro apontado precisa de até 1 MB, da tabela "ID", "Tarefa" e "Depende de" e da pasta `tarefas/` ao lado. O apontado vem antes do que o painel acha sozinho, em qualquer das pastas lidas; o que não existe na worktree, ou deixou de ser um quadro, não vale, e o painel volta a procurar | UC28 | Mapa, H16.3 (C51) |
| RN-22 | A resposta do dono a uma pergunta do quadro é gravada no arquivo de perguntas só quando ele clica em "Responder", só como a linha "**Resposta do dono (dd/mm/aaaa):** <resposta>" no fim da seção da pergunta, depois de uma linha em branco, e só se a seção ainda está no arquivo como a janela a leu, uma vez só, e é uma pergunta inteira (sem outro título fora dos blocos de código e com todo bloco fechado). O resto do arquivo fica como está, inclusive o que os agentes escreveram depois da leitura. A linha da resposta que começa com "#", "```" ou "~~~" ganha uma barra invertida na frente, e toda quebra de linha vira a do arquivo, para a tela ler a resposta e não abrir seção nem bloco de código. O arquivo com quebras de linha do Windows, ou que passaria de 1 MB, não é regravado | UC29 | Mapa, H16.4 (C56), RNF-03 |
| RN-23 | O cartão em andamento (fora da Fila e de Feita) do Kanban ganha o destaque de uma sessão aberta quando é o único cartão em andamento da worktree em que ela roda: verde quando ela trabalha ou um workflow dela trabalha, âmbar quando ela espera o dono, e âmbar na frente quando há mais de uma sessão. A sessão parada, a de estado desconhecido e a quieta há mais de 1 h (RN-07) não destacam nada. Sem cartão em andamento na worktree, ou com mais de um, como as histórias de uma onda do diário, nenhum cartão se destaca, porque o painel não sabe em qual deles a sessão trabalha, e a sessão que trabalha ou espera conta entre as sem cartão, no topo do Kanban, em âmbar quando uma delas espera o dono. As sessões ficam na aba Sessões (UC12) | UC19, UC12 | Mapa, H18.1, H18.3, F31, F32 |
| RN-24 | O quadro dos requisitos acha cada parte do método pelo título da seção `## ` e, sem ele, pela parte em negrito no começo de um parágrafo ("**Visão.**", "**Job stories**"), que vai até o próximo título ou a próxima parte em negrito; o negrito no meio da frase, num item de lista ou num bloco de código não abre parte. A matriz CSD e as falas, ele procura primeiro no `docs/discovery.md` e depois no produto, e nas falas o registro das conversas vem antes de outra seção de falas. As tabelas de é, não é, faz e não faz sem seção própria, ele acha pelo cabeçalho, fora dos blocos de código. O mapa, só pelos títulos (o mapa noutro formato é o C52). Quando a mesma parte pode vir do mapa ou do produto (o backlog ou as funcionalidades, as ondas ou o sequenciador), vale a primeira que tem algo escrito. Uma parte só conta como escrita quando ele a acha e lê algo dela; a que ele não acha, ou acha sem nada que ele leia, fica pendente, com o documento em que deveria estar, e nunca conta como escrita | UC03, UC07, UC10 | Mapa, H18.2, F31 |

## Pontos a validar

- **O nome do ator.** Os documentos dizem "dono" para quem é dono do Dual-Track e para quem usa o painel. Com o código aberto (C11), quem usa pode ser outra pessoa. "Dono do projeto" (o dono do projeto aberto) serve?
- **As prioridades** foram propostas a partir do $ e do ♥ dos cartões, que o dono ainda não confirmou.
- **O que veio só do código**: RNF-11, RNF-12 e as RN-11 a RN-13. Elas descrevem o que o código faz, e o dono diz se é a regra que ele quer.
- **A RN-01 e o PR da história.** O produto diz que a história fica feita quando o PR dela entra na `main`, mas o workflow abre um PR por onda, no passo de fechamento, e o código usa esse (RN-14). Está no R10 da [lista de reavaliação](README.md).
- **A RN-04 do produto** não tem "nunca 3 amarelos ou vermelhos juntos" nem a ordem da dependência, que estão no mapa. O código confere a primeira e não a segunda (R11).
- **O assunto "Conversar com o agente"** fica separado, como aqui, ou volta para Orquestrar as sessões, como no mapa?

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código e dos documentos que existiam |
| 0.2 | 07/12/2026 | Revisão do agente revisor, 7 ajustes: a RN-14 como o código faz, a RN-04 com as regras do mapa, a origem da RN-16, o RNF-05 e o RNF-09 inteiros, os atores do UC01 e do UC02, os assuntos e a faixa dos cartões fora |
| 0.3 | 09/12/2026 | Onda 15: o UC24 (ler o andamento do git) e a RN-17 (a fonte de cada estado) |
| 0.4 | 09/12/2026 | Revisão do agente revisor e decisões do desenvolvimento, a validar pelo dono: os cartões da onda 15 nas fichas que ela muda, o Git com a UC03 e a UC24, a RN-15 só para as histórias do diário, a RN-17 como o produto a escreve, o que fica fora (2.1) e as referências (1.4) até a F26 e o C54 |
| 0.5 | 09/12/2026 | Onda 17 (H17.1): o UC25 (ver a UML do projeto) e a RN-18 (a imagem só de dentro do projeto) |
| 0.6 | 09/12/2026 | Onda 16 (H16.1): o UC26 (ler o quadro de construção) e a RN-19 (o estado da tarefa pelos arquivos dela) |
| 0.7 | 09/12/2026 | Onda 16 (H16.2): o UC27 (ver o que espera o dono) e a RN-20 (a pergunta respondida e a aberta) |
| 0.8 | 09/12/2026 | Onda 16 (H16.3): o UC28 (apontar o formato do projeto) e a RN-21 (o formato apontado, guardado no app) |
| 0.9 | 09/12/2026 | Onda 16 (H16.4): o UC29 (responder uma pergunta do quadro), a RN-22 (a resposta gravada na pergunta) e a exceção nova da RNF-03 |
| 0.10 | 09/12/2026 | Onda 18 (H18.1): a RN-23 (a sessão no cartão da tarefa) e o C57 no UC12 e no UC19 |
| 0.11 | 09/12/2026 | Onda 18 (H18.2): a RN-24 (onde o quadro acha cada parte do método), o C58 no UC03, no UC07 e no UC10, e o discovery no glossário do Quadro; pela revisão do agente revisor, a parte achada sem nada lido fica pendente, o mapa só pelos títulos, o registro antes das outras falas, as tabelas fora dos blocos de código e, entre o mapa e o produto, a primeira parte com algo escrito |
| 0.12 | 10/12/2026 | Onda 18 (H18.3, F32): a RN-23 passou a dizer qual cartão do Kanban ganha o destaque da sessão, que voltou à aba Sessões, e o C59 no UC12, no UC19 e no UC22; pela revisão do agente revisor, a conta âmbar das sem cartão que esperam o dono |
