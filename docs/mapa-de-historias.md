# Dual-Track · mapa de histórias

As funcionalidades revisadas, as ondas, o story map e as histórias da próxima onda, com os cenários. Para quem é o app e por quê, ver `docs/produto.md` (as falas F, as oportunidades O, as regras de negócio RN e os requisitos não funcionais RNF estão lá).

## Como se usa

- **Cada cartão (C01 em diante) se pendura numa oportunidade** do `docs/produto.md` (O1 a O6) e numa fala do dono (F) ou numa issue (#N).
- **As issues são a porta de entrada de quem contribui.** Bug, dúvida e proposta chegam por issue, e a proposta aceita vira um cartão aqui, com o número da issue na origem. O caminho inteiro está no `CONTRIBUTING.md`.
- **A revisão.** O esforço vai de `E` (um dia de trabalho com agentes) a `EE` (dois ou três dias) e `EEE` (uma semana ou mais). O valor de negócio vai de `$` a `$$$`, e o valor para quem usa, de `♥` a `♥♥♥`. A confiança é verde quando sabemos fazer, amarela quando há uma dúvida a tirar e vermelha quando a incerteza é grande. **O `$` e o `♥` são do dono, e os desta versão são uma proposta que ele ainda não confirmou.**
- **As ondas 1 a 5 foram registradas depois de feitas**, a partir do git e do roteiro, e não passaram pelo sequenciador. Da onda 8 em diante, até 3 cartões por onda, no máximo 1 vermelho, nunca 3 amarelos ou vermelhos juntos, esforço somado até 5, pelo menos 4 `$` e 4 `♥` por onda, e o cartão que depende de outro vem depois dele (RN-04).
- **Feita quer dizer na main** (RN-01). As ondas 1 a 9 entraram na main pelo próprio histórico, no primeiro envio do repositório para o GitHub. Da onda 10 em diante, cada história entra por PR, e o estado cita o número dele.
- **Os cenários de uma onda são escritos quando ela é a próxima.** Hoje, a onda 15. Cada cenário vira um teste com o nome dele.
- **A trilha de cada história.** É crítica quando grava no projeto observado, mexe na ponte entre a tela e o Rust ou traz dependência nova. É leve quando é só tela, com até 5 cenários.

## A revisão das funcionalidades

| Cartão | Atividade | O que é | Origem | E | $ | ♥ | Confiança | Onda |
|---|---|---|---|---|---|---|---|---|
| C01 | Por baixo | A onda lida do projeto. A onda vem do diário, as histórias do mapa e os arquivos de cada história do git, sem nada fixo de uma onda | O4, F2 | `EE` | `$$$` | `♥♥` | verde | 1 |
| C02 | Orquestrar as sessões | O terminal integrado. Um terminal de verdade na pasta lida, que abre o Claude com o contexto da história, e a leitura rápida que só aceita leitura | O3, F0 | `EE` | `$$$` | `♥♥♥` | verde | 1 |
| C03 | Acompanhar a entrega | O Kanban da onda. Seis colunas, da fila à feita, com os cenários no estado que o diário registrou | O4, F2 | `EE` | `$$$` | `♥♥♥` | verde | 1 |
| C04 | Acompanhar a entrega | Os testes. A fila de testes e o resultado de cada um | O4 | `EE` | `$$` | `♥♥` | verde | 2 |
| C05 | Acompanhar a entrega | O código de cada história. A árvore de arquivos e o que mudou em cada um | O4, F0 | `E` | `$$` | `♥♥` | verde | 2 |
| C06 | Decidir o que construir | A ligação de validação. A narradora lê a pauta das histórias e as decisões vão para o terminal | O2 | `EEE` | `$` | `♥♥` | amarela, o microfone dentro do app ainda não foi testado | 2 |
| C07 | Decidir o que construir | As duas visões. O topo troca entre Requisitos e Desenvolvimento | O1, F2 | `E` | `$$` | `♥♥♥` | verde | 3 |
| C08 | Decidir o que construir | O quadro dos artefatos. Os frames da oficina de discovery, desenhados a partir do produto e do mapa | O2, F2, F3 | `EE` | `$$` | `♥♥♥` | verde | 3 |
| C09 | Decidir o que construir | O Diamante. As quatro fases, com o que existe e o que falta em cada uma | O1, F2 | `E` | `$$` | `♥♥` | verde | 3 |
| C10 | Por baixo | Seguir a onda. O painel vai para a worktree em que a onda anda | O4, F6 | `E` | `$$` | `♥♥` | verde | 4 |
| C11 | Decidir o que construir | O story map com os valores. A tabela em tela cheia, com E, $ e ♥ e a cor da confiança | O2, F7 | `E` | `$$` | `♥♥♥` | verde | 4 |
| C12 | Acompanhar a entrega | O Kanban do projeto. As histórias de todas as worktrees e a fila do mapa | O4, F6 | `EE` | `$$$` | `♥♥♥` | verde | 4 |
| C13 | Orquestrar as sessões | O aviso. A notificação quando uma sessão espera ou termina, o sino e o número no Dock | O3, F4 | `EE` | `$$$` | `♥♥♥` | verde | 5 |
| C14 | Orquestrar as sessões | As sessões em cartões. Um cartão por sessão, com a árvore dos subagentes e dos agentes de workflow | O3, F4, F5, F8 | `EE` | `$$` | `♥♥♥` | verde | 5 |
| C15 | Começar | A tela enxuta e o tema. Menos coisa à vista, a engrenagem dos ajustes e o tema claro | O5, F8 | `E` | `$` | `♥♥` | verde | 5 |
| C16 | Começar | Abrir a pasta. A pasta do projeto se abre como no VS Code, e o painel acompanha o git, as branches, as worktrees e as sessões dela | O1, F10 | `EE` | `$$$` | `♥♥♥` | verde | 6 |
| C17 | Começar | O diagnóstico. O que o projeto tem e o que falta, e o pedido ao Claude para montar o que falta | O1, F12 | `EE` | `$$$` | `♥♥♥` | amarela, ainda não rodou num projeto sem documentos (P2) | 6 |
| C18 | Começar | O tutorial. Os passos de quem abre o Dual-Track pela primeira vez | O1, F9 | `E` | `$` | `♥♥` | verde | 6 |
| C19 | Decidir o que construir | O cartão por inteiro. O clique no cartão mostra o que ele é, de onde veio e as histórias, e deixa corrigir esforço, valores, confiança, atividade e onda | O2, F11 | `EE` | `$$$` | `♥♥♥` | verde | 7 |
| C20 | Decidir o que construir | As fontes conectadas. A fonte de um post-it ou cartão mostra o trecho de onde veio, e a matriz CSD sai um cartão por linha | O2, F13 | `E` | `$$` | `♥♥♥` | verde | 7 |
| C21 | Por baixo | Os documentos do próprio Dual-Track. O produto e este mapa, no formato que ele recomenda | O2, F14 | `E` | `$` | `♥` | verde | 7 |
| C22 | Decidir o que construir | Abrir na linha. A referência abre o documento na aba Código, na linha do trecho | O2, F13 | `E` | `$$` | `♥♥♥` | verde | 8 |
| C23 | Decidir o que construir | Criar e apagar cartão. Um cartão novo ou apagado mexe na revisão, no story map e na conta da onda | O2, F11 | `EE` | `$$` | `♥♥` | verde | 8 |
| C24 | Decidir o que construir | A confiança da onda. A coluna Confiança da tabela das ondas se refaz quando um cartão muda de cor | O2, F11 | `E` | `$` | `♥` | verde | 8 |
| C25 | Orquestrar as sessões | Nome, cor e grupo por sessão, guardados no app e nunca no projeto | O3, F4 | `EE` | `$$` | `♥♥` | verde | 9 |
| C26 | Orquestrar as sessões | As sessões encerradas. A sessão fechada fica algumas horas na lista, com "retomar aqui" no terminal | O3, F4 | `E` | `$$` | `♥♥` | verde | 9 |
| C27 | Começar | O código e o terminal no tema da tela. Claros no tema claro, e o código colorido pela gramática do VS Code | O5, F8, F15 | `E` | `$` | `♥♥` | verde | 9 |
| C28 | Orquestrar as sessões | As abas de terminal. Uma por sessão ou worktree, para orquestrar de dentro do app | O3, F4 | `EE` | `$$$` | `♥♥♥` | verde | 10 |
| C29 | Orquestrar as sessões | O mapa das sessões. Todas num canvas com zoom, agrupadas, com a que espera pulsando | O3, F4 | `EE` | `$$` | `♥♥` | amarela, o dono pediu tela enxuta e não disse se quer o canvas (D3) | 10 |
| C30 | Orquestrar as sessões | Os eventos do Claude na hora. Os hooks avisam no instante em vez da leitura a cada poucos segundos | O3 | `EE` | `$$` | `♥♥` | amarela, o servidor local de hooks é novo | depois |
| C31 | Acompanhar a entrega | Uma worktree por cartão. "Começar história" cria a worktree e abre o Claude nela com o contexto | O4, F0 | `EE` | `$$$` | `♥♥♥` | verde | depois |
| C32 | Decidir o que construir | A reunião vira histórias. O áudio transcrito no Mac, anonimizado e rascunhado em histórias com as falas | O2 | `EEE` | `$$$` | `♥♥` | vermelha, a extração sem inventar fala ainda não foi provada | depois |
| C33 | Acompanhar a entrega | A rastreabilidade gerada. Cenário, teste, PR e estado, saídos do diário | O4 | `EE` | `$$` | `♥♥` | verde | 14 |
| C34 | Orquestrar as sessões | O motor do Ghostty no terminal. O ghostty-web, o leitor de terminal do Ghostty em WebAssembly, no lugar do xterm.js | O3, F15 | `E` | `$` | `♥♥` | amarela, o teste (branch feat/terminal-ghostty-web) ganhou só na largura dos emojis, e o ghostty-web 0.4.0 ainda não troca o tema com o terminal aberto | depois |
| C35 | Começar | O rigor do projeto. A zona e a letra (C, D, E ou L) lidas do produto, e o diagnóstico diz que verificações a letra pede | O6, F16 | `E` | `$$` | `♥♥` | verde | 11 |
| C36 | Decidir o que construir | A Definition of Ready à vista. O cartão da fila mostra o que falta à história antes de ir para um agente (Gherkin, fora do escopo, oportunidade, confiança verde) | O6, F16 | `E` | `$$` | `♥♥♥` | verde | 11 |
| C37 | Verificar | A trilha conferida no diff. A história leve cujo diff tocou um caminho crítico sobe de trilha, e o cartão diz qual caminho (RN-09) | O6, F17 | `E` | `$$$` | `♥♥` | verde | 11 |
| C38 | Verificar | O raio-x do projeto. Arquivos acima de 400 linhas, arquivos órfãos, documento com sobra de sessão, branches parados e marcadores, lidos do git e dos arquivos, só lendo | O6, F17 | `EE` | `$$` | `♥♥` | verde | 12 |
| C39 | Verificar | Os achados da revisão por história. O passo de revisão grava os achados no diário, e o inspetor mostra cada um no arquivo e na linha, com o estado (consertado, respondido ou aberto) | O6, O4, F17 | `EE` | `$$$` | `♥♥♥` | amarela, o formato do achado no diário ainda vai ser combinado com o workflow (S7) | 12 |
| C40 | Verificar | O desvio do plano. Os arquivos que a história mexeu fora das tarefas do plano aparecem no cartão, para o dono conferir antes do merge | O6, F17 | `E` | `$$` | `♥♥` | verde | 12 |
| C41 | Verificar | A segurança por história. Os achados da auditoria (classe, severidade, explorável ou teórico, arquivo e linha) e os scanners que o workflow rodou, e a história crítica sem auditoria aparece como "conferir na mão" (RN-08) | O6, F17 | `EE` | `$$$` | `♥♥` | amarela, depende do formato do C39 | 13 |
| C42 | Orquestrar as sessões | As cercas do agente valendo. O "não faz" vira um hook que confere o comando e o arquivo antes de o agente agir e nega com o motivo, e as negações aparecem na sessão | O6, F17 | `EE` | `$$$` | `♥♥♥` | amarela, o hook ainda não foi testado com o Claude aberto pelo painel | 13 |
| C43 | Orquestrar as sessões | O texto do projeto é dado. O contexto que vai para o agente avisa o trecho de documento que tenta dar ordem a ele, antes de abrir o Claude | O6, F17 | `E` | `$$` | `♥` | verde | 13 |
| C44 | Acompanhar a entrega | O limite do trabalho em andamento. O Kanban mostra as histórias em construção e em revisão contra o limite (3 e 3) e acende a coluna que passou | O4, F16 | `E` | `$$` | `♥♥` | verde | 14 |
| C45 | Acompanhar a entrega | O checkpoint gerado. O planejado contra o realizado de cada onda, saído do mapa, do diário e do git, com a evidência de cada item | O4, F16 | `EE` | `$$` | `♥♥` | verde | 14 |
| C46 | Por baixo | Os leitores por fonte. Cada fonte de estado tem um leitor que se reconhece pelo conteúdo, e não pelo nome da pasta, e o painel junta o que eles dizem num modelo só, com a fonte de cada estado (RN-17). Nesta onda, o git com os PRs, o diário da onda e o mapa; o quadro de tarefas e a UML vêm nas ondas 16 e 17 | O7, F25 | `EE` | `$$$` | `♥♥` | verde | 15 |
| C47 | Acompanhar a entrega | O Kanban pelo git e pelos PRs. Sem diário nem quadro, cada worktree vira um cartão (em construção com commits à frente da main, em revisão quando foi enviada ao remoto, feita com o PR na main), e a pasta lida por padrão passa a ser a worktree em dia com a main, e não a principal parada num branch antigo | O7, F24 | `EE` | `$$$` | `♥♥♥` | verde | 15 |
| C48 | Começar | O diagnóstico pelo que reconheceu. Diz que fontes achou (git, PRs, diário, quadro de tarefas, mapa, UML) e o que cada tela vai mostrar, e só pede ao Claude o que de fato não existe, sem reescrever o que está noutro formato | O7, O1, F12, F25 | `E` | `$$` | `♥♥♥` | verde | 15 |
| C49 | Acompanhar a entrega | O quadro de construção no Kanban. Um quadro de tarefas em Markdown (ID, tarefa, depende de), com o estado de cada tarefa em arquivos (dono, notas, feita, largada) e um diário de eventos, vira as colunas livre, esperando dependência, em andamento e feita, com o dono, a última nota, a worktree e o PR da tarefa, e o alerta de 3 h sem nota | O7, F24, F25 | `EE` | `$$$` | `♥♥♥` | amarela, o formato só foi visto num projeto, e o quadro fica fora do git, só no checkout principal (D7) | 16 |
| C50 | Orquestrar as sessões | O que espera o dono. As perguntas que os agentes deixam para o dono e os achados de um agente supervisor aparecem no sino e no cartão da tarefa, separados do que já foi respondido | O7, O3, F24 | `E` | `$$` | `♥♥♥` | amarela, saber o que já foi respondido depende do formato do arquivo de perguntas | 16 |
| C56 | Orquestrar as sessões | Responder na tela. A pergunta aberta que o agente deixou no quadro de construção se responde na janela "Esperando você", e a resposta vai para o arquivo de perguntas, na pergunta, no formato que os agentes já leem | O3, F30 | `E` | `$$` | `♥♥♥` | amarela, o painel passa a gravar num arquivo que os agentes também escrevem ao mesmo tempo | 16 |
| C51 | Por baixo | O formato apontado na tela. Quando o reconhecimento falha, a pessoa diz na tela onde está o quadro, o mapa ou o diário, e a escolha fica guardada no app, nunca no projeto (D8) | O7, F25 | `E` | `$$` | `♥♥` | verde | 16 |
| C52 | Decidir o que construir | O mapa em qualquer formato do método. Títulos numerados (`## 1. O esqueleto`), o esqueleto como story map, a tabela das ondas com a coluna de estado, a fila, histórias H-01 ou H1.2, e cenários em bloco gherkin ou em lista Dado, Quando, Então. A CSD e as falas do documento de discovery à parte ficaram com o C58 | O7, O2, F24 | `EE` | `$$$` | `♥♥♥` | verde | 17 |
| C53 | Decidir o que construir | A UML na tela pelas imagens que o projeto gera. Os documentos da UML por tipo (casos de uso, fichas, classes, objetos, sequência), a imagem de cada diagrama que o projeto já gerou, achada pelo link no documento ou pela pasta `imagens/`, o documento legível embaixo e o estado de validação de cada um | O7, O2, F23, F27, F29 | `E` | `$$$` | `♥♥♥` | verde | 17 |
| C55 | Decidir o que construir | O Mermaid desenhado no painel. O diagrama que o projeto não gerou em imagem aparece desenhado, e a versão validada ao lado da atual | O7, F23 | `EE` | `$$` | `♥♥` | amarela, o Mermaid é dependência nova, e o peso dele no app ainda não foi medido | 17 |
| C54 | Verificar | O portão da documentação. O diagnóstico e o cartão da tarefa avisam quando o código de um assunto começa antes de os casos de uso e as classes dele estarem validados | O7, O6, F23 | `E` | `$$` | `♥♥` | amarela, ligar a tarefa ao caso de uso depende de a tarefa citar o caso ou a história | 17 |
| C57 | Acompanhar a entrega | O Kanban com as sessões. Uma tela só, o Kanban, com três raias (Fila, Em andamento e Feita), a etapa no cartão em andamento, e a sessão do Claude no cartão da tarefa em que ela trabalha, com o estado, o último pedido e a árvore dos agentes. A aba Sessões deixa de existir; ela voltou na H18.3 (C59, F32) | O3, O4, F31 | `EE` | `$$` | `♥♥♥` | verde | 18 |
| C58 | Decidir o que construir | O produto no formato atual do método. O Diamante e o quadro dos requisitos leem as partes em negrito dentro das seções do produto (visão, job stories, funcionalidades, sequenciador, métricas) e a CSD e as falas do documento de discovery à parte, e cada fase do Diamante mostra quanto do que ela pede já existe, com o caminho até o documento | O7, O1, F31 | `EE` | `$$` | `♥♥♥` | amarela, o formato só foi visto num projeto | 18 |
| C59 | Acompanhar a entrega | As sessões de volta na aba delas, e o destaque do que anda agora. A aba Sessões volta como era antes da H18.1, e o Kanban, com as três raias, deixa de mostrar as sessões: o cartão da tarefa em que uma sessão trabalha agora ganha a faixa, a borda e o estado com o ponto pulsando, verdes, ou âmbar quando ela espera o dono, com o título da sessão, e o topo conta o que está sendo feito | O3, O4, F32 | `E` | `$` | `♥♥♥` | verde | 18 |

## As ondas

| Onda | Cartões | E | $ | ♥ | Confiança | Estado |
|---|---|---|---|---|---|---|
| 1 · O painel lê a onda | C01, C02, C03 | 6 | 9 | 8 | verdes | feita, na main (1db7871) |
| 2 · Testes, código e voz | C04, C05, C06 | 6 | 5 | 6 | 1 amarela | feita, na main (1db7871) |
| 3 · A visão de requisitos | C07, C08, C09 | 4 | 6 | 8 | verdes | feita, na main (858ed3e, 40317bd, 9a19149) |
| 4 · O projeto inteiro | C10, C11, C12 | 4 | 7 | 8 | verdes | feita, na main (25ca891, f4693dd, a6b03ac) |
| 5 · As sessões à vista | C13, C14, C15 | 5 | 6 | 8 | verdes | feita, na main (a371290, 4ec576e, a6ab5ac) |
| 6 · Abrir o projeto | C16, C17, C18 | 5 | 7 | 8 | 1 amarela | feita, na main (28e3536) |
| 7 · Os requisitos conectados | C19, C20, C21 | 4 | 6 | 7 | verdes | feita, na main (d46b661) |
| 8 · Tudo conectado | C22, C23, C24 | 4 | 5 | 6 | verdes | feita, na main (1f37bcc) |
| 9 · As sessões arrumadas | C25, C26, C27 | 4 | 5 | 6 | verdes | feita, na main (0f8fecf) |
| 10 · Orquestrar de dentro | C28, C29 | 4 | 5 | 5 | 1 amarela | só os cartões |
| 11 · Os contratos à vista | C35, C36, C37 | 3 | 7 | 7 | verdes | depois da 15 e na frente da 10, por decisão do dono (F19, F26) |
| 12 · A revisão à vista | C38, C39, C40 | 5 | 7 | 7 | 1 amarela | proposta de 2026-11-26, a confirmar pelo dono |
| 13 · A segurança e as cercas | C41, C42, C43 | 5 | 8 | 6 | 2 amarelas | proposta de 2026-11-26, a confirmar pelo dono |
| 14 · A gestão que mede | C44, C45, C33 | 5 | 6 | 6 | verdes | proposta de 2026-11-26, a confirmar pelo dono |
| 15 · Qualquer projeto no Kanban | C46, C47, C48 | 5 | 8 | 8 | verdes | feita, na main (b5c9da0) |
| 16 · O quadro de construção | C49, C50, C51, C56 | 5 | 9 | 11 | 3 amarelas | feita, na main (#17, #18, #19 e #20) |
| 17 · Os documentos em qualquer formato | C52, C53, C54, C55 | 6 | 10 | 10 | 2 amarelas | confirmada pelo dono em 2026-12-09; a H17.1 (C53) veio na frente da 16 (F28) |
| 18 · O que o uso pediu | C57, C58, C59 | 5 | 5 | 9 | 1 amarela | a H18.1 e a H18.2 na main (#21 e #22), na frente do resto da 17 (F31); a H18.3 (C59), pedida pelo dono em 2026-12-10 depois de usar a tela única (F32), em construção |

**A fila.** A onda 18, primeiro a H18.1 (o Kanban com as sessões), depois o C58 (o produto no formato atual) e o C59 (as sessões de volta na aba delas, F32, de 2026-12-10), e então o resto da 17, por decisão do dono em 2026-12-09 (F31), depois de usar o painel com o projeto real. Antes dela, a H17.1 (a UML na tela), depois a onda 16, a começar pela H16.1 (o quadro de construção no Kanban) e pela H16.2 (o que espera o dono), e o resto da 17, e então a 11 e a 10, por decisão do dono em 2026-12-09 (F28 e F26) e em 2026-11-26 (F19). As ondas 12 a 14 são a proposta do mesmo dia para a gestão do uso da IA (F16, F17, O6) e esperam o dono confirmar a ordem e os valores. O C31 (uma worktree por cartão) é o cartão que leva a C10 adiante, com o Dual-Track lançando o agente, e espera o dono escolher a onda dele. Os cartões C30 e C32 vêm do roteiro e ainda não têm onda, porque o dono não falou deles nestas conversas. O C34 espera o ghostty-web trocar o tema com o terminal aberto, ou o WebAssembly oficial do libghostty. As ondas 15 a 17 são a proposta de 2026-12-09 para o painel ler o formato de cada projeto (F23 a F25, O7), depois que o primeiro projeto real construído pelo método apareceu vazio nele (C13 do produto). A 15 passou na frente da 11 porque sem ela o Kanban de um projeto assim fica vazio (F26), e já está na main. A UML na tela passou na frente da 16 porque o projeto real já gera a imagem de cada diagrama, e o dono quer ver os diagramas desde a primeira conversa (F23, F28, F29). Pegar cartão fora da fila é decisão do dono, escrita aqui com o motivo.

## O story map

| | Começar | Decidir o que construir | Orquestrar as sessões | Acompanhar a entrega | Verificar | Por baixo |
|---|---|---|---|---|---|---|
| **Tarefas** | abrir a pasta · ver o que falta · aprender a usar · ajustar a tela · ver o rigor · ver o que o painel reconheceu | ver as fases · ver a oficina · ver e corrigir os cartões · ir à fonte · validar por voz · ver o que falta à história · ver a UML | ver quem espera · ver os agentes · conversar no terminal · cercar o agente · ver o que espera o dono | ver o Kanban · ver os testes · ver o código · medir o fluxo · ver o andamento de qualquer projeto | conferir a trilha · ver a saúde do projeto · ver o que a revisão e a segurança acharam · conferir o portão da documentação | ler a onda · seguir a worktree · ler cada fonte |
| **Onda 1** | | | C02 terminal | C03 Kanban da onda | | C01 onda lida |
| **Onda 2** | | C06 ligação | | C04 testes · C05 código | | |
| **Onda 3** | | C07 duas visões · C08 quadro · C09 Diamante | | | | |
| **Onda 4** | | C11 story map com valores | | C12 Kanban do projeto | | C10 seguir a onda |
| **Onda 5** | C15 tela enxuta | | C13 aviso · C14 sessões em cartões | | | |
| **Onda 6** | C16 abrir a pasta · C17 diagnóstico · C18 tutorial | | | | | |
| **Onda 7** | | C19 cartão por inteiro · C20 fontes conectadas | | | | C21 os próprios documentos |
| **Onda 8** | | C22 abrir na linha · C23 criar e apagar cartão · C24 confiança da onda | | | | |
| **Onda 9** | C27 código claro | | C25 nome e cor · C26 encerradas | | | |
| **Onda 10** | | | C28 abas de terminal · C29 mapa das sessões | | | |
| **Onda 11** | C35 rigor do projeto | C36 Definition of Ready | | | C37 trilha no diff | |
| **Onda 12** | | | | | C38 raio-x · C39 achados da revisão · C40 desvio do plano | |
| **Onda 13** | | | C42 cercas valendo · C43 texto é dado | | C41 segurança por história | |
| **Onda 14** | | | | C44 limite do andamento · C45 checkpoint · C33 rastreabilidade | | |
| **Onda 15** | C48 diagnóstico pelo que reconheceu | | | C47 Kanban pelo git e pelos PRs | | C46 leitores por fonte |
| **Onda 16** | | | C50 o que espera o dono · C56 responder na tela | C49 quadro de construção | | C51 formato apontado |
| **Onda 17** | | C52 mapa em qualquer formato · C53 UML na tela · C55 Mermaid desenhado | | | C54 portão da documentação | |
| **Onda 18** | | C58 produto no formato atual | | C57 Kanban com as sessões · C59 destaque do que anda | | |

## Onda 15 · Qualquer projeto no Kanban

O primeiro projeto real construído pelo método apareceu vazio no painel, porque o Kanban só lia o diário da onda (C13 do produto). Aqui o andamento passa a vir também do git, que todo projeto tem, cada cartão diz de onde veio, a pasta lida deixa de ser um checkout parado num branch antigo e o diagnóstico diz o que reconheceu. O quadro de tarefas e os documentos noutro formato ficam para as ondas 16 e 17.

### H15.1 · O andamento lido do git (C47) · trilha crítica

Como dono, quero ver no Kanban cada branch em trabalho e cada PR que entrou na main, mesmo sem diário de onda, para acompanhar qualquer projeto que usa uma worktree por história ou tarefa.

- Origem: O7, F24, F25 · RNF-01, RNF-02, RNF-03, RNF-04, RNF-10
- O código sai do nome do branch sem o que vem antes da primeira `/`: até 3 letras, um número e, se houver, um segundo número (`e6-1` é "E6.1", `c47` é "C47"). Arquivo sem commit é o mudado ou o novo.

```gherkin
Cenário: o branch com commits fora da main fica em construção
  Dado uma worktree sem diário de onda, no branch "feature/e6-1-cadastro-de-clientes", com 3 commits que a main não tem e 2 arquivos sem commit
  Quando o dono abre o Kanban do projeto
  Então aparece o cartão "E6.1", com o título "cadastro de clientes", na coluna Construção, com "3 commits · 2 arquivos sem commit" e a pasta da worktree

Cenário: o branch enviado ao remoto fica em revisão, sem PR inventado
  Dado uma worktree sem diário no branch "feature/e6-1-cadastro-de-clientes", com 3 commits fora da main, nenhum arquivo sem commit e o último commit também no "origin"
  Quando o dono abre o Kanban do projeto
  Então o cartão "E6.1" fica na coluna Revisão e conserto, com "enviado ao remoto" e sem número de PR

Cenário: o PR que entrou na main fica em feita
  Dado na main, nos últimos 14 dias, o commit "feat(web): o relatório do mês (E7.3) (#41)"
  Quando o dono abre o Kanban do projeto
  Então aparece o cartão "E7.3", com o título "o relatório do mês" e "#41 · na main", na coluna Feita

Cenário: o PR sem código no título se chama pelo número
  Dado na main os commits "docs: o guia de instalação (#7)" e, de antes, "chore: começar o projeto (#7)"
  Quando o dono abre o Kanban do projeto
  Então a coluna Feita tem dois cartões "#7", um para cada commit

Cenário: o branch cujo trabalho entrou por squash não aparece de novo
  Dado uma worktree no branch "feature/e7-3-relatorio", que entrou por squash no commit "(E7.3) (#41)", e depois o commit "(#42)" na main mudando as mesmas linhas
  Quando o dono abre o Kanban do projeto
  Então não aparece cartão para esse branch, e o trabalho dele aparece só pelo cartão do PR

Cenário: o git não confirma que entrou, e o cartão pede para conferir
  Dado uma worktree no branch "feature/e7-3-relatorio", com commits que o git não reconhece na main, e na main o commit "(E7.3) (#41)"
  Quando o dono abre o Kanban do projeto
  Então o cartão "E7.3" do branch avisa "pode já estar na main (#41), conferir na mão"

Cenário: a worktree da main não vira cartão
  Dado a worktree principal na main
  Quando o dono abre o Kanban do projeto
  Então ela não aparece como cartão

Cenário: a worktree destacada não vira cartão
  Dado uma worktree destacada, sem branch
  Quando o dono abre o Kanban do projeto
  Então ela não aparece como cartão

Cenário: a worktree sem trabalho não vira cartão
  Dado uma worktree num branch sem commit fora da main e sem arquivo sem commit
  Quando o dono abre o Kanban do projeto
  Então ela não aparece como cartão

Cenário: o branch sem código no nome usa o nome dele
  Dado uma worktree no branch "fix/grafia-do-titulo", com 1 commit fora da main
  Quando o dono abre o Kanban do projeto
  Então aparece o cartão "grafia-do-titulo", com o título "grafia do titulo", na coluna Construção

Cenário: a worktree com diário continua vindo do diário
  Dado uma worktree com o diário da onda 31 e o branch dela com commits fora da main
  Quando o dono abre o Kanban do projeto
  Então os cartões dessa worktree são as histórias do diário, sem um cartão do git repetido

Cenário: o PR que o diário registrou não se repete
  Dado uma worktree com o diário da onda 31, cujo fechamento registrou o PR #12, e na main o commit "feat: a onda 31 (#12)"
  Quando o dono abre o Kanban do projeto
  Então a coluna Feita tem as histórias 31.x e nenhum cartão "#12" do git
```

Fora do escopo: ler o PR aberto no GitHub (o painel não chama a rede, RNF-10), o quadro de tarefas (onda 16), branch sem worktree.

### H15.2 · A fonte de cada estado (C46) · trilha leve

Como dono, quero ver em cada cartão de onde veio o estado dele e quando duas fontes discordam, para confiar no Kanban sem abrir o terminal.

- Origem: O7, F25 · RN-17, RNF-04

```gherkin
Cenário: cada cartão diz a fonte
  Dado uma worktree com o diário da onda 31, outra sem diário no branch "feature/e6-1-cadastro-de-clientes" com commits fora da main, e o cartão C21 na fila do mapa
  Quando o dono abre o Kanban do projeto
  Então o cartão 31.1 diz "diário", o "E6.1" diz "git" e o "C21" diz "mapa"

Cenário: o diário e o git discordam e o cartão mostra os dois
  Dado o diário de uma worktree com a história 31.2 em Validação humana, sem o PR do fechamento, e o branch dela com o mesmo conteúdo da main
  Quando o dono abre o Kanban do projeto
  Então o cartão 31.2 fica na coluna que o diário diz
  E o cartão avisa "o git diz que o trabalho desta worktree já está na main"

Cenário: as fontes que concordam não avisam nada
  Dado o diário de uma worktree com a história 31.1 em Construção e o branch dela com commits fora da main
  Quando o dono abre o Kanban do projeto
  Então o cartão 31.1 não traz aviso de fontes

Cenário: o trabalho depois da onda fechada aparece pelo git
  Dado o diário de uma worktree cujo PR do fechamento da onda 31 entrou na main, e o branch dela com 2 commits depois do fechamento
  Quando o dono abre o Kanban do projeto
  Então aparece também o cartão do git dessa worktree, com "trabalho depois da onda 31 · 2 commits"

Cenário: a onda fechada sem trabalho depois não ganha cartão do git
  Dado o diário de uma worktree cujo PR do fechamento da onda 31 entrou na main, e nenhum commit depois do fechamento
  Quando o dono abre o Kanban do projeto
  Então só aparecem as histórias do diário dessa worktree
```

Fora do escopo: escolher a fonte que vale pela tela.

### H15.3 · A pasta lida em dia com a main (C47) · trilha crítica

Como dono, quero que o painel abra o projeto na worktree mais perto da main quando nenhuma tem diário, para não ler documentos velhos de um checkout parado num branch antigo.

- Origem: O7, F24 · RNF-04
- Crítica porque muda a pasta que todo comando lê quando a tela não manda nenhuma. Só a pasta que o dono escolhe na tela fica guardada para a próxima abertura.

```gherkin
Cenário: sem diário, a pasta lida é a worktree em dia com a main
  Dado nenhuma pasta escolhida pelo dono, nenhuma worktree com diário de onda, a principal num branch que não tem a ponta da main e a worktree "E7.2" na ponta da main
  Quando o projeto abre
  Então a pasta lida é a "E7.2"

Cenário: a pasta escolhida sozinha numa abertura anterior não prende o projeto
  Dado a principal, parada num branch sem a ponta da main, lida numa abertura anterior sem escolha do dono, e a "E7.2" na ponta da main
  Quando o projeto abre de novo
  Então a pasta lida é a "E7.2"

Cenário: a pasta que o dono escolheu vale na próxima abertura
  Dado o dono escolheu a principal na tela numa abertura anterior e nenhuma worktree tem diário
  Quando o projeto abre de novo
  Então a pasta lida é a principal

Cenário: entre as em dia, a mais perto da main
  Dado nenhuma pasta escolhida pelo dono, nenhuma worktree com diário de onda, a "E6.1" com a ponta da main e 4 commits a mais e a "E6.4" com a ponta da main e 1 commit a mais
  Quando o projeto abre
  Então a pasta lida é a "E6.4"

Cenário: com diário, continua a de diário mais recente
  Dado a worktree "onda-31" com diário de 2 minutos atrás e outra worktree na ponta da main sem diário
  Quando o projeto abre
  Então a pasta lida é a "onda-31"

Cenário: nenhuma na ponta, a mais perto da main
  Dado nenhuma pasta escolhida pelo dono, nenhuma worktree com diário, a principal num branch antigo e a "velha" 1 commit atrás da main
  Quando o projeto abre
  Então a pasta lida é a "velha"

Cenário: depois de um fetch, continua a mais perto
  Dado nenhuma pasta escolhida pelo dono, nenhuma worktree com diário, o "origin/main" 1 commit à frente da "E7.2" e a principal num branch antigo
  Quando o projeto abre
  Então a pasta lida é a "E7.2"

Cenário: sem main nem master, a principal
  Dado nenhuma pasta escolhida pelo dono, nenhuma worktree com diário e nem main nem master no git
  Quando o projeto abre
  Então a pasta lida é a principal
```

Fora do escopo: ler os documentos direto da main sem worktree.

### H15.4 · O diagnóstico pelo que reconheceu (C48) · trilha crítica

Como dono, quero que o diagnóstico diga o que reconheceu no projeto e só peça ao Claude o que não existe, para não reescrever documentos que estão noutro formato.

- Origem: O7, O1, F12, F25 · RNF-04
- Crítica porque a UML e o andamento pedem comandos novos no Rust. Um frame é falta quando um documento dele não existe, e é noutro formato quando o que falta está só em documentos em que o painel não acha nenhuma das seções que procura; com ao menos uma seção reconhecida no documento, a seção que não está lá continua falta. O que o painel ainda não mostra (os cenários em lista e os diagramas da UML, onda 17) aparece reconhecido com esse aviso, nunca como pronto na tela nem na conta dos prontos. O que ainda não foi lido aparece como desconhecido, e o pedido espera a leitura.

```gherkin
Cenário: o andamento pelo diário aparece reconhecido
  Dado um projeto com o diário da onda 31 numa worktree
  Quando o dono abre o diagnóstico
  Então o item "Andamento" aparece reconhecido, com "pelo diário da onda 31"

Cenário: o andamento pelo git aparece reconhecido
  Dado um projeto sem diário de onda, com 3 branches em trabalho e 12 PRs na main nos últimos 14 dias
  Quando o dono abre o diagnóstico
  Então o item "Andamento" aparece reconhecido, com "pelo git: 3 branches em trabalho, 12 PRs na main"

Cenário: sem diário, sem branch e sem PR, o andamento falta
  Dado um projeto sem diário, sem branch em trabalho e sem PR na main
  Quando o dono abre o diagnóstico
  Então o item "Andamento" aparece como falta e fica fora do pedido ao Claude

Cenário: o documento noutro formato não é falta
  Dado o docs/produto.md existe e não tem nenhuma das seções que o painel procura nele
  Quando o dono abre o diagnóstico
  Então os frames que só leem o docs/produto.md aparecem como noutro formato, e não como falta

Cenário: no documento do método, a seção que não está lá continua falta
  Dado o docs/produto.md com as seções "Visão" e "Personas", e sem a "Matriz CSD"
  Quando o dono abre o diagnóstico
  Então o frame "01 · Matriz CSD" aparece como falta

Cenário: o pedido só pede o que não existe
  Dado um projeto sem docs/mapa-de-historias.md e com o docs/produto.md noutro formato
  Quando o dono copia o pedido do diagnóstico
  Então o pedido manda escrever o mapa de histórias e não manda escrever o docs/produto.md

Cenário: o mapa noutro formato não entra no pedido
  Dado o docs/mapa-de-historias.md existe, sem nenhuma das seções que o painel procura e sem cenários
  Quando o dono copia o pedido do diagnóstico
  Então o item "Cenários das histórias" aparece noutro formato, e o pedido não manda escrever o mapa e cita o docs/mapa-de-historias.md entre os que não se reescrevem

Cenário: os cenários em lista contam
  Dado o mapa com 4 cenários escritos em lista, cada um começando por uma linha "- **Dado**", e nenhum bloco gherkin
  Quando o dono abre o diagnóstico
  Então o item "Cenários das histórias" aparece reconhecido, com "4 cenários em lista" e o aviso de que o painel ainda não os mostra nas histórias

Cenário: a UML aparece reconhecida
  Dado 30 documentos em Markdown dentro de docs/, em qualquer subpasta, com um diagrama Mermaid ou a ficha de um caso de uso
  Quando o dono abre o diagnóstico
  Então o item "UML" aparece reconhecido, com "30 documentos" e o aviso de que o painel ainda não desenha os diagramas
```

Fora do escopo: ler o quadro de tarefas (onda 16), entender o mapa noutro formato (onda 17), desenhar a UML (C53).

## Onda 16 · O quadro de construção

O projeto real construído pelo método coordena várias sessões ao mesmo tempo por um quadro de tarefas fora do git: uma tabela em Markdown com o ID, a tarefa e do que ela depende, uma pasta por tarefa pega, com quem pegou, as notas e o fim, e um diário de eventos (F24, F25). A onda põe esse quadro no Kanban (C49), o que espera o dono no sino (C50) e, quando o painel não reconhece o formato, a pessoa aponta na tela onde está cada coisa (C51). Se o quadro vira o formato que o método recomenda é a D7, que segue aberta: aqui ele é uma das variações que o painel reconhece.

### H16.1 · O quadro de construção no Kanban (C49) · trilha crítica

Como dono, quero ver no Kanban cada tarefa do quadro de construção do projeto, livre, esperando dependência, em andamento ou feita, com quem pegou, a última nota, a worktree e o PR, para acompanhar várias sessões ao mesmo tempo sem abrir o terminal.

- Origem: O7, F24, F25 · RNF-01, RNF-02, RNF-03, RNF-04, RNF-10
- Crítica porque pede uma leitura nova no Rust, fora do git: o quadro fica na pasta principal do repositório, ignorado pelo git. O quadro é o Markdown, na raiz ou numa pasta de primeiro nível, com uma tabela cujo cabeçalho tem "ID", "Tarefa" e "Depende de", ao lado de uma pasta `tarefas/`. O estado de cada tarefa sai da pasta dela (RN-19, UC26). Livre e esperando ficam na Fila, em andamento fica em Construção, ou em Revisão e conserto quando o git vê o branch da tarefa enviado ao remoto sem alteração nova, e feita fica em Feita. O branch e o PR com o código de uma tarefa em andamento ou feita entram no cartão dela; o da tarefa livre ou esperando, o segundo branch e o PR de outro número ficam à parte, com a fonte "git". O selo "quadro" do cartão diz de que arquivo veio.

```gherkin
Cenário: a tarefa feita fica em feita
  Dado um quadro com a tarefa "E1.1" e a pasta "tarefas/E1.1" com "feito.txt" de "fim: 2026-12-08 15:51" e a linha "feature/e1-1-cadastro, PR #12: o cadastro lido"
  Quando o dono abre o Kanban do projeto
  Então o cartão "E1.1" fica na coluna Feita, com a fonte "quadro", "PR #12" e "concluída em 08/12 15:51"

Cenário: a tarefa pega fica em construção, com quem pegou e a última nota
  Dado a tarefa "E1.2", com "dono.txt" de "quem: agente A" e "notas.txt" com a última linha "2026-12-09 12:29 PR #48 aberto, revisão rodando"
  Quando o dono abre o Kanban do projeto
  Então o cartão "E1.2" fica na coluna Construção, com "agente A" e a nota "PR #48 aberto, revisão rodando" de 09/12 12:29

Cenário: a tarefa sem dono com as dependências feitas fica livre
  Dado a tarefa "E1.3", que depende de "E1.1", feita, e sem pasta em "tarefas/"
  Quando o dono abre o Kanban do projeto
  Então o cartão "E1.3" fica na Fila, com "livre, pode pegar"

Cenário: a tarefa com dependência por fazer espera
  Dado a tarefa "E1.4", que depende de "E1.1, E1.2", com a "E1.2" em andamento
  Quando o dono abre o Kanban do projeto
  Então o cartão "E1.4" fica na Fila, com "espera E1.2"

Cenário: 3 horas sem nota
  Dado a tarefa "E1.2" em andamento, com a última nota às 09:00, e agora são 12:01
  Quando o dono abre o Kanban do projeto
  Então o cartão "E1.2" avisa "3 h sem nota"

Cenário: o branch da tarefa entra no cartão dela, sem cartão repetido
  Dado a tarefa "E1.2" em andamento e uma worktree no branch "feature/e1-2-lista-de-pedidos", enviado ao remoto sem alteração nova
  Quando o dono abre o Kanban do projeto
  Então aparece um cartão "E1.2" só, na coluna Revisão e conserto, com a pasta da worktree e a fonte "quadro"

Cenário: o PR da tarefa feita não aparece de novo
  Dado a tarefa "E1.1" feita e na main o commit "feat: o cadastro (E1.1) (#12)"
  Quando o dono abre o Kanban do projeto
  Então a coluna Feita tem um cartão "E1.1" só

Cenário: a tarefa feita com trabalho no git pede para conferir
  Dado a tarefa "E1.1" feita e uma worktree no branch "feature/e1-1-cadastro" com commits que a main não tem
  Quando o dono abre o Kanban do projeto
  Então o cartão "E1.1" fica em Feita, com o aviso "o git ainda vê trabalho em feature/e1-1-cadastro, conferir na mão"

Cenário: a tarefa largada volta a ser livre
  Dado a tarefa "E2.1" sem pasta em "tarefas/" e com a pasta "tarefas/.largadas/E2.1-20261208-231142"
  Quando o dono abre o Kanban do projeto
  Então o cartão "E2.1" fica na Fila, livre ou esperando como as dependências mandam, com "largada 1 vez"

Cenário: o quadro fora do git é lido da pasta principal
  Dado o quadro em "construcao/", ignorado pelo git e só na pasta principal do repositório, e o painel lendo outra worktree
  Quando o dono abre o Kanban do projeto
  Então as tarefas do quadro aparecem

Cenário: o ID que sai da pasta não é lido
  Dado uma linha do quadro com o ID "../segredo"
  Quando o dono abre o Kanban do projeto
  Então a linha não vira cartão, e nenhum arquivo fora de "tarefas/" é lido

Cenário: o branch de uma tarefa livre aparece à parte
  Dado a tarefa "E1.3" livre no quadro e uma worktree no branch "feature/e1-3-plano" com commits
  Quando o dono abre o Kanban do projeto
  Então aparecem dois cartões "E1.3": o do quadro, na Fila, e o do git, em Construção, sem o painel escolher um

Cenário: o PR já na base de uma tarefa em andamento avisa
  Dado a tarefa "E1.2" em andamento no quadro e na main o commit "feat: a lista (E1.2) (#48)"
  Quando o dono abre o Kanban do projeto
  Então o cartão "E1.2" fica em Construção, com o aviso "o PR #48 já entrou na main, e o quadro ainda dá a tarefa em andamento"

Cenário: a feita continua feita mesmo quando o fim não se deixa ler
  Dado a pasta "tarefas/E1.1" com um "feito.txt" que não é UTF-8 ou passa de 1 MB
  Quando o dono abre o Kanban do projeto
  Então o cartão "E1.1" fica em Feita, e não em Construção

Cenário: as notas sem data não contam as 3 h
  Dado a tarefa "E1.2" pega às 08:00 e o "notas.txt" só com linhas sem data
  Quando o dono abre o Kanban do projeto às 12:00
  Então o cartão "E1.2" não avisa "h sem nota"

Cenário: o guia ao lado do quadro não vira o quadro
  Dado ao lado de "construcao/QUADRO.md" o "construcao/COMO-USAR.md" com uma tabela de exemplo "ID", "Tarefa" e "Depende de"
  Quando o dono abre o Kanban do projeto
  Então as tarefas vêm do quadro, que tem as tarefas pegas em "tarefas/", e o selo "quadro" diz "construcao/QUADRO.md"

Cenário: sem quadro, o Kanban fica como era
  Dado um projeto sem nenhum Markdown com a tabela "ID", "Tarefa" e "Depende de"
  Quando o dono abre o Kanban do projeto
  Então o Kanban mostra o diário, o git e o mapa, como antes
```

### H16.2 · O que espera o dono (C50) · trilha crítica

Como dono, quero ver no sino e no cartão da tarefa as perguntas que os agentes me deixaram e os achados da supervisão, separados do que eu já respondi, para não deixar uma sessão parada esperando por mim.

- Origem: O7, O3, F24 · RNF-01, RNF-02, RNF-03, RNF-04, RNF-10
- Crítica porque muda o sino, que hoje leva direto à sessão que espera, e lê dois arquivos novos do quadro. As perguntas ficam em `perguntas.md`, ao lado do quadro, uma por seção `## <data> · <referência> · <assunto>` fora dos blocos de código, e a resposta é a linha "**Resposta ...:**" com texto; a sugestão não é resposta. A supervisão fica em `supervisao/<ID>.md`. A pergunta respondida e a aberta seguem a RN-20 (UC27).

```gherkin
Cenário: a pergunta sem resposta aparece no sino
  Dado ao lado do quadro o arquivo "perguntas.md" com a seção "## 09/12/2026 · E2.4 · O atalho na busca", sem resposta
  Quando o dono olha o topo
  Então o sino conta 1, e a janela "Esperando você" mostra a pergunta com o texto dela

Cenário: a pergunta respondida fica à parte
  Dado uma pergunta aberta e a seção "## 09/12/2026 · E6.3 · O formato da data" com a linha "**Resposta do dono (09/12/2026):** sim."
  Quando o dono abre a janela "Esperando você"
  Então a pergunta não conta no sino e aparece entre as respondidas, recolhidas

Cenário: a resposta geral responde as perguntas até a data dela
  Dado a seção "## Respostas do dono · 08/12/2026, 22h50 · ficam as sugestões das perguntas anteriores" e perguntas de 07/12/2026, de 08/12/2026 e de 09/12/2026 sem resposta própria
  Quando o dono abre a janela "Esperando você"
  Então as de 07/12/2026 aparecem respondidas "pela resposta geral de 08/12/2026", as de 08/12/2026 também, com "conferir na mão se ela veio depois", e as de 09/12/2026 ficam abertas

Cenário: a sugestão não é resposta
  Dado uma pergunta com "**Resposta sugerida.** a opção 1", "**Respostas possíveis.**" ou "**Resposta do dono:**" sem texto
  Quando o dono olha o topo
  Então a pergunta continua aberta, no sino

Cenário: o arquivo de perguntas que não se deixa ler fica a conferir
  Dado um "perguntas.md" de mais de 1 MB
  Quando o dono olha o topo
  Então o sino conta o arquivo, e a janela diz que as perguntas dele ficam a conferir na mão

Cenário: a pergunta da tarefa aparece no cartão dela
  Dado a pergunta aberta "## 09/12/2026 · E2.4 · O atalho na busca" e a tarefa "E2.4" no quadro
  Quando o dono abre o Kanban do projeto
  Então o cartão "E2.4" diz "1 pergunta esperando você"

Cenário: a supervisão da tarefa aparece no cartão e no sino
  Dado o arquivo "supervisao/E1.2.md" com achados e a tarefa "E1.2" em andamento
  Quando o dono abre o Kanban do projeto
  Então o cartão "E1.2" diz "a supervisão deixou achados", e a janela "Esperando você" mostra o texto deles

Cenário: a supervisão de uma tarefa feita não conta
  Dado o arquivo "supervisao/E1.1.md" e a tarefa "E1.1" feita
  Quando o dono olha o topo
  Então os achados dela não contam no sino nem aparecem no cartão

Cenário: as sessões que esperam continuam no sino
  Dado uma sessão esperando o dono e uma pergunta aberta
  Quando o dono clica no sino
  Então o sino conta 2, e a janela mostra a sessão, que leva a ela com um clique, e a pergunta

Cenário: sem quadro, o sino fica como era
  Dado um projeto sem quadro de construção e uma sessão esperando o dono
  Quando o dono clica no sino
  Então o painel vai direto à sessão, como antes
```

### H16.3 · O formato apontado na tela (C51)

Como dono, quero apontar no diagnóstico onde está o mapa de histórias ou o quadro de construção do projeto, quando o painel não os acha sozinho, para acompanhar um projeto que se organizou de outro jeito sem mudar nada nele.

- Origem: O7, F25, D8 · RNF-01, RNF-03, RNF-10
- A escolha fica na pasta de configuração do app, por projeto, como o caminho do arquivo relativo à pasta do projeto, e vale em toda worktree dele. O apontado vem antes do que o painel acharia sozinho (RN-21, UC28).

```gherkin
Cenário: o mapa noutro lugar é apontado na tela
  Dado um projeto com o mapa de histórias em "planejamento/historias.md", que o painel não acha sozinho
  Quando o dono clica em "Apontar" no item "Mapa de histórias" do diagnóstico e escolhe o arquivo
  Então o painel lê o mapa desse arquivo, e o item diz "apontado na tela: planejamento/historias.md"

Cenário: o quadro noutro lugar é apontado na tela
  Dado o quadro em "gestao/obra/QUADRO.md", com a pasta "tarefas/" ao lado, fundo demais para o painel achar sozinho
  Quando o dono clica em "Apontar um", na linha do quadro de construção do diagnóstico, e escolhe o arquivo
  Então o diagnóstico relê o quadro na hora e diz "apontado na tela", e as tarefas dele aparecem no Kanban

Cenário: o quadro apontado vem antes do achado na pasta principal
  Dado o quadro apontado numa worktree e outro quadro, com a pasta "tarefas/", na raiz da pasta principal
  Quando o painel lê o quadro
  Então o Kanban mostra as tarefas do apontado

Cenário: a escolha fica no app, e não no projeto
  Dado o mapa apontado na tela
  Quando o dono abre outra worktree do mesmo projeto
  Então o painel lê o mapa do mesmo caminho nela, e nenhum arquivo do projeto mudou

Cenário: o arquivo fora do projeto não vale
  Dado um Markdown fora da pasta do projeto
  Quando o dono o aponta como mapa
  Então a escolha não é guardada, e o item diz que o arquivo está fora do projeto

Cenário: o quadro sem a tabela não vale
  Dado um Markdown sem a tabela "ID", "Tarefa" e "Depende de", ou com mais de 1 MB
  Quando o dono o aponta como quadro
  Então a escolha não é guardada, e o diagnóstico diz o motivo

Cenário: o que é de outra worktree ou de outro repositório não vale
  Dado um Markdown dentro de uma worktree que fica dentro da pasta lida, ou um submódulo aberto como projeto
  Quando o dono aponta o Markdown, ou um arquivo do projeto de cima
  Então a escolha não é guardada, e o diagnóstico diz que o arquivo é de outra worktree, de outro repositório ou de fora do projeto

Cenário: esquecer a escolha
  Dado o mapa apontado na tela
  Quando o dono clica em "Esquecer"
  Então o painel volta a procurar o mapa sozinho

Cenário: o apontado que sumiu não vale
  Dado o mapa apontado e o arquivo apagado na worktree lida
  Quando o dono abre o diagnóstico
  Então o painel volta ao "docs/mapa-de-historias.md", e o item diz que o apontado não está nesta worktree

Cenário: o quadro apontado que deixou de ser quadro não vale
  Dado o quadro apontado, e a pasta "tarefas/" ao lado dele apagada
  Quando o dono abre o diagnóstico
  Então o painel procura o quadro sozinho, e o item diz que o apontado perdeu a tabela ou a pasta "tarefas/"
```

### H16.4 · Responder na tela (C56) · trilha crítica

Como dono, quero responder na janela "Esperando você" a pergunta que um agente me deixou no quadro de construção, para não abrir o arquivo de perguntas e o agente achar a resposta onde já procura.

- Origem: O3, F30 · RNF-01, RNF-03, RNF-10
- Crítica porque o painel passa a gravar no projeto observado, num arquivo que os agentes também escrevem. A resposta entra na seção da pergunta, na linha "**Resposta do dono (<data>):**" que a RN-20 já reconhece, e só se a pergunta não mudou desde a leitura (RN-22, UC29). A exceção da regra 2 do CLAUDE.md passa a incluir o arquivo de perguntas.

```gherkin
Cenário: a resposta vai para a pergunta, no formato que os agentes leem
  Dado no arquivo de perguntas a seção "## 09/12/2026 · E2.4 · O atalho na busca", sem resposta
  Quando o dono escreve "sim, com o atalho" debaixo dela, na janela "Esperando você", e clica em "Responder"
  Então a seção ganha no fim, depois de uma linha em branco, a linha "**Resposta do dono (09/12/2026):** sim, com o atalho", com a data do dia
  E a pergunta passa às respondidas, e o sino conta uma a menos

Cenário: só a linha da resposta entra no arquivo
  Dado outras perguntas antes e depois da respondida
  Quando o dono responde
  Então o resto do arquivo fica igual, byte a byte

Cenário: a pergunta nova que o agente escreve enquanto isso continua no arquivo
  Dado a janela aberta, e um agente que acrescenta uma pergunta no fim do arquivo
  Quando o dono responde a uma pergunta lida antes
  Então a resposta entra na pergunta dela, e a pergunta nova continua no arquivo

Cenário: a pergunta que mudou desde a leitura não recebe a resposta
  Dado a janela aberta, e um agente que muda o texto da pergunta
  Quando o dono responde a ela
  Então nada é gravado, a janela diz que a pergunta mudou e mostra a nova, e a resposta fica na caixa

Cenário: a resposta não abre seção nem bloco de código
  Dado uma resposta com uma linha que começa com "## " ou com "```", ou com uma quebra de linha que não é a do arquivo
  Quando o dono responde
  Então essa linha é gravada com uma barra invertida na frente, a quebra vira a do arquivo, e a tela lê a pergunta como respondida e as outras como estavam

Cenário: a pergunta com um bloco de código que não fecha se responde no arquivo
  Dado uma pergunta com um bloco de código que abre e não fecha, e que engole as perguntas seguintes
  Quando o dono abre a janela "Esperando você"
  Então no lugar da caixa a janela diz para responder no arquivo de perguntas, porque a resposta cairia noutra pergunta

Cenário: a caixa fica com a pergunta dela
  Dado duas perguntas abertas com o mesmo título, e a resposta da segunda sendo escrita
  Quando um agente acrescenta uma terceira com o mesmo título
  Então o texto continua na caixa da segunda, e é nela que a resposta é gravada

Cenário: o arquivo que o painel não regrava inteiro se responde nele mesmo
  Dado um arquivo de perguntas com quebras de linha do Windows (CRLF), ou que passaria de 1 MB com a resposta
  Quando o dono responde
  Então nada é gravado, e a janela diz para responder no arquivo

Cenário: ficar com a resposta sugerida
  Dado a pergunta com a linha "**Resposta sugerida.** a opção 1"
  Quando o dono clica em "Fica a sugerida"
  Então a caixa recebe "Fica a resposta sugerida.", e nada é gravado até ele clicar em "Responder"

Cenário: sem texto, nada é gravado
  Dado a caixa da resposta vazia ou só com espaços
  Quando o dono olha a pergunta
  Então o botão "Responder" fica desligado
```

Fora do escopo: mandar a resposta para a sessão do agente (o agente lê o arquivo de perguntas no tempo dele), mudar uma resposta já escrita e responder as perguntas que a resposta geral do mesmo dia deixou a conferir.

## Onda 17 · Os documentos em qualquer formato

O projeto real construído pelo método já gera, ao lado de cada diagrama em Mermaid, a imagem dele, e o dono acha essa imagem a forma mais legível de ler a UML (F29). A onda começa pela UML na tela com essas imagens, sem dependência nova; o Mermaid desenhado pelo próprio painel fica para o C55.

### H17.1 · A UML na tela (C53) · trilha crítica

Como dono, quero ver na visão de Requisitos cada documento da UML do projeto, com a imagem do diagrama, o documento legível e o estado de validação, para ler os casos de uso, as classes, os objetos e as sequências sem sair do painel.

- Origem: O7, O2, F23, F27, F28, F29 · RNF-01, RNF-02, RNF-03, RNF-04, RNF-10
- Crítica porque a imagem pede um comando novo no Rust, que lê arquivo do projeto. A UML é a mesma que o diagnóstico conta (UC03, 4e): os Markdown dentro de `docs/`, em qualquer subpasta, com um diagrama Mermaid ou a ficha de um caso de uso. A imagem de um documento é a que ele cita num link e existe no projeto, ou, para o documento com Mermaid, a da pasta `imagens/` mais perto dele, com o nome do arquivo (`<nome>.png`, ou `<nome>-1.png`, `<nome>-2.png` quando são vários diagramas). O estado e a versão saem da linha `**Estado:**` e `**Versão:**` do começo do documento.

```gherkin
Cenário: a UML aparece por tipo, com o estado de cada documento
  Dado a pasta docs/uml com 2 diagramas de casos de uso, 3 fichas, 1 diagrama de classes, 1 de objetos e 2 de sequência, cada um com a linha de estado e a versão no começo
  Quando o dono abre a aba UML
  Então os documentos aparecem nos grupos "Casos de uso", "Fichas", "Classes", "Objetos" e "Sequência", cada um com o estado e a versão
  E o topo diz quantos estão validados, em validação e em rascunho

Cenário: a imagem citada no documento aparece
  Dado o diagrama "docs/uml/casos-de-uso/diagrama-pedidos.md" com o link "../imagens/diagrama-pedidos.png", e o arquivo existe
  Quando o dono abre o diagrama
  Então a imagem aparece em cima, e o documento embaixo

Cenário: a imagem da pasta imagens aparece mesmo sem link
  Dado o diagrama "docs/uml/sequencia/UC01-abrir-o-pedido.md" com um bloco Mermaid, sem link de imagem, e o arquivo "docs/uml/imagens/UC01-abrir-o-pedido.png"
  Quando o dono abre o diagrama
  Então a imagem aparece

Cenário: o documento com vários diagramas mostra uma imagem por diagrama
  Dado o documento "docs/uml/classes.md" com 3 blocos Mermaid e as imagens "classes-1.png", "classes-2.png" e "classes-3.png" em "docs/uml/imagens"
  Quando o dono abre o documento
  Então as 3 imagens aparecem, na ordem

Cenário: o diagrama sem imagem mostra o Mermaid e o aviso
  Dado um diagrama com um bloco Mermaid e nenhuma imagem
  Quando o dono abre o diagrama
  Então aparece o texto do Mermaid, com o aviso de que o painel ainda não desenha o diagrama sem imagem

Cenário: a imagem é de cada diagrama, e não do documento
  Dado "classes.md" com três blocos Mermaid e só a imagem "imagens/classes-1.png"
  Quando o dono abre o documento
  Então aparece a imagem do primeiro, o aviso de que 2 dos 3 diagramas (o 2º e o 3º) não têm imagem, e o Mermaid deles aberto
  E o diagnóstico conta 2 diagramas sem imagem

Cenário: a ficha aparece legível
  Dado a ficha de um caso de uso, com o cabeçalho, a tabela da sequência típica de eventos e as sequências alternativas
  Quando o dono abre a ficha
  Então os títulos, as tabelas e as listas aparecem formatados, e "Abrir o .md" abre o arquivo na aba Código

Cenário: o documento sem linha de estado
  Dado um diagrama sem a linha "**Estado:**" no começo
  Quando o dono abre a aba UML
  Então o diagrama aparece com o estado "sem estado", e não como validado

Cenário: a versão de agora ainda em validação
  Dado um documento com a linha "**Estado:** validado na versão 0.2; a 0.4 está em validação"
  Quando o dono abre a aba UML
  Então o documento aparece "em validação", e não como validado

Cenário: a imagem fora do projeto não é lida
  Dado um documento com um link de imagem que sai do projeto, ou um link simbólico dentro do projeto que aponta para fora dele
  Quando o dono abre o documento
  Então a imagem não aparece, e o painel não lê nada fora do projeto

Cenário: o diagnóstico diz pronto quando todo diagrama tem imagem
  Dado 30 documentos de UML, e todo diagrama Mermaid tem a imagem dele
  Quando o dono abre o diagnóstico
  Então o item "UML" aparece pronto, com "30 documentos"

Cenário: o diagrama sem imagem deixa a UML reconhecida
  Dado 30 documentos de UML, com 2 diagramas Mermaid sem imagem
  Quando o dono abre o diagnóstico
  Então o item "UML" aparece reconhecido, com "30 documentos; 2 diagramas sem imagem, que o painel ainda não desenha"
```

Fora do escopo: desenhar o Mermaid no painel e a versão validada ao lado da atual (C55), gerar a imagem (quem gera é o projeto, pelo script dele) e editar o documento na tela.

## Onda 18 · O que o uso pediu

O dono usou o painel com o projeto real e pediu duas coisas (F31). A primeira é uma tela só: a aba Sessões, de que ele gosta, e o Kanban, que ficou difícil de entender, mostravam a mesma tarefa em dois lugares sem ligação, porque cada tarefa anda numa worktree e cada sessão roda numa worktree. A segunda é o Diamante e o quadro dos requisitos lerem o produto no formato que o método gera hoje (C58). Depois de usar a tela única, o dono pediu as sessões de volta na aba delas e, no Kanban, um destaque para o que está sendo feito agora (F32, C59).

### H18.1 · O Kanban com as sessões (C57) · trilha crítica

Como dono, quero ver no Kanban, no cartão de cada tarefa em andamento, a sessão do Claude que trabalha nela, para acompanhar numa tela só o que anda e quem espera por mim.

- Origem: O3, O4, F31 · RNF-02, RNF-04, RNF-08, RNF-09
- Crítica pelo número de cenários: é só tela, sem gravar no projeto e sem ponte nova com o Rust. A sessão vai para o cartão pela worktree em que ela roda (RN-23, UC12). A coluna de cada cartão continua a que o diário, o quadro e o git dão (RN-14, RN-17); o que muda é a tela, que junta as quatro etapas do meio numa raia só, com a etapa escrita no cartão.

```gherkin
Cenário: a sessão aparece no cartão da tarefa em que trabalha
  Dado a tarefa "E2.4" em construção, com o branch na worktree "/p/projeto-wt/e2-4", e uma sessão do Claude trabalhando nessa worktree
  Quando o dono abre o Kanban
  Então o cartão da "E2.4" mostra a sessão, com o estado, o último pedido e a árvore dos agentes
  E a sessão não aparece em nenhum outro lugar do Kanban

Cenário: a sessão sem cartão em andamento fica no topo
  Dado uma sessão numa worktree sem cartão, e outra numa worktree cujo único cartão está em Feita
  Quando o dono abre o Kanban
  Então as duas aparecem em "Sessões sem cartão", no topo, agrupadas pelos grupos do dono e depois pela worktree

Cenário: a worktree com mais de um cartão em andamento não escolhe um
  Dado as histórias "30.1" e "30.2" em andamento na mesma worktree, da onda do diário, e uma sessão nela
  Quando o dono abre o Kanban
  Então a sessão aparece em "Sessões sem cartão", e não no cartão de uma das duas

Cenário: as quietas e as encerradas ficam recolhidas no topo
  Dado uma sessão parada há 2 h numa worktree com um cartão em andamento, e uma sessão encerrada há 1 h
  Quando o dono abre o Kanban
  Então "Quietas há mais de 1 h (1)" e "Encerradas nas últimas 8 h (1)" aparecem recolhidas no topo, e o cartão não mostra a sessão quieta

Cenário: o cartão com a sessão que espera o dono se destaca
  Dado a sessão do cartão da "E2.4" esperando uma permissão
  Quando o dono abre o Kanban
  Então o cartão da "E2.4" tem a borda âmbar, e a sessão diz "Esperando você"
  E o topo do Kanban conta "1 esperando você"

Cenário: três raias, com a etapa no cartão em andamento
  Dado uma história em Teste, uma em Construção, uma em Revisão e conserto e uma em Validação humana, duas na fila e três feitas
  Quando o dono abre o Kanban
  Então aparecem as raias "Fila", "Em andamento" e "Feita"
  E em "Em andamento" os quatro cartões aparecem com a etapa de cada um, de Validação humana a Teste, na ordem em que vieram dentro da mesma etapa
  E "Feita" aparece recolhida, com "3"

Cenário: sem nada andando nem na fila, a Feita aparece aberta
  Dado três histórias feitas e nenhuma em andamento nem na fila
  Quando o dono abre o Kanban
  Então a raia "Feita" aparece aberta, com os três cartões
  E quando uma tarefa começa a andar, a "Feita" continua aberta

Cenário: escolher a sessão abre o detalhe no lugar da história
  Dado o cartão de uma história aberto ao lado
  Quando o dono clica na sessão do cartão da "E2.4"
  Então o detalhe da sessão aparece no painel da direita, no lugar da história, e o painel passa a ler a worktree dela
  E um arquivo aberto pela busca (⌘K) aparece no painel, com a sessão na aba dela
  E clicar no cartão de outra tarefa volta a mostrar a história ao lado

Cenário: o sino leva à sessão no Kanban
  Dado uma sessão esperando o dono, e nenhuma pergunta nem achado do quadro esperando por ele
  Quando o dono clica no sino
  Então o Kanban abre com o detalhe da sessão ao lado

Cenário: a aba Sessões deixa de existir
  Dado a visão de Desenvolvimento
  Quando o dono olha o topo
  Então as abas são Kanban, Testes e Código
```

Fora do escopo: arrastar o cartão de uma raia para outra (a coluna é a das fontes, RNF-04), lançar uma sessão a partir do cartão (C31) e ligar a sessão a uma das histórias de uma onda do diário, que não diz qual delas roda agora.

### H18.2 · O produto no formato atual do método (C58) · trilha leve

Como dono, quero que o Diamante e o quadro dos requisitos leiam o produto e o discovery no formato que o método gera hoje, e que cada fase do Diamante mostre quanto do que ela pede já está escrito, para acompanhar o discovery de um projeto feito pelo método sem reescrever os documentos dele.

- Origem: O7, O1, F31 · RNF-02, RNF-04, RNF-08
- Leve porque só lê: nenhum comando novo no Rust (a lista de `docs/` já traz o `docs/discovery.md`) e nada se grava. O que muda é onde o quadro procura cada parte (RN-24, UC07): pelo título da seção, como antes, e, sem ele, pela parte em negrito no começo de um parágrafo; a matriz CSD e as falas, primeiro no discovery. O formato só foi visto num projeto, daí a confiança amarela.

```gherkin
Cenário: a parte em negrito vale como a seção
  Dado o docs/produto.md sem a seção "## Visão", com um parágrafo que começa por "**Visão.**" dentro da seção "## Lean Inception"
  Quando o dono abre o quadro
  Então o frame 06 mostra a visão desse parágrafo
  E as job stories, as funcionalidades, o sequenciador e as métricas escritos do mesmo jeito aparecem nos frames deles

Cenário: a CSD e as falas vêm do documento de discovery
  Dado o docs/discovery.md com a "## Matriz CSD" em "### Certezas", "### Suposições" e "### Dúvidas", cada uma numa tabela com a coluna "#", e o "## Registro" com uma subseção por conversa
  Quando o dono abre o quadro
  Então o frame 01 tem um grupo por quadrante, com um cartão por linha, o código na frente e a evidência no detalhe
  E o frame 02 tem um grupo por conversa, e o texto antes da primeira, num grupo com o título da seção
  E a referência "C1" de um post-it mostra o trecho do discovery

Cenário: o discovery vem antes do produto
  Dado uma matriz CSD no docs/discovery.md e outra no docs/produto.md
  Quando o dono abre o quadro
  Então o frame 01 mostra a do discovery

Cenário: as tabelas de é, não é, faz e não faz sem seção própria
  Dado as tabelas "| É | Não é |" e "| Faz | Não faz |" logo depois da visão, sem a seção "## É, não é, faz, não faz"
  Quando o dono abre o quadro
  Então o frame 06 tem as quatro colunas, cada item na sua

Cenário: a árvore liga cada funcionalidade à oportunidade que ela atende
  Dado a tabela das oportunidades "| # | Oportunidade | Evidência |" e a das funcionalidades "| # | Funcionalidade | Oportunidade |", com a "F01" na linha da "OP1"
  Quando o dono abre o frame 04
  Então a "F01" aparece ligada à "OP1"
  E a evidência da oportunidade não vira uma solução

Cenário: cada fase do Diamante mostra quanto do que ela pede está escrito
  Dado o discovery com a CSD e as falas, e o produto com as job stories e as oportunidades, sem a persona e sem as premissas
  Quando o dono abre o Diamante
  Então "Descobrir" mostra "2 de 2" e "Definir" mostra "2 de 4"
  E cada parte escrita mostra o documento em que está, e clicar nele abre o documento na linha da parte

Cenário: o que ainda não está escrito aparece como pendente
  Dado o produto sem a persona
  Quando o dono abre o Diamante
  Então a persona aparece como pendente, com o documento em que ela deveria estar, e nunca em verde
  E o frame 03 diz o que está pendente, e não "falta nos documentos"
  E uma seção achada sem nada que o quadro leia também aparece como pendente, e não conta como escrita

Cenário: o diagnóstico conta o que está no discovery
  Dado a matriz CSD só no docs/discovery.md
  Quando o dono abre o diagnóstico do projeto
  Então o item da matriz CSD aparece pronto

Cenário: o formato de antes continua lido do mesmo lugar
  Dado o produto com as seções "## Visão", "## Matriz CSD" e "## Job stories" e o mapa com o backlog e as ondas, sem o docs/discovery.md
  Quando o dono abre o quadro
  Então cada frame lê as mesmas seções de antes
```

Fora do escopo: os títulos numerados e o esqueleto do mapa (C52), achar a persona pendente pelo texto ("a persona espera as entrevistas") e editar o discovery pela tela.

### H18.3 · As sessões de volta na aba delas, e o destaque do que anda agora (C59) · trilha crítica

Como dono, quero as sessões de volta na aba delas e, no Kanban, o cartão da tarefa que está sendo feita agora destacado, como a sessão que trabalha é destacada na aba Sessões, para ver de relance o que anda de verdade sem misturar as duas telas.

- Origem: O3, O4, F32 · RNF-02, RNF-04, RNF-08, RNF-09
- Crítica pelo número de cenários: é só tela, nada se grava e não há ponte nova com o Rust. A aba Sessões volta como era antes da H18.1, com o detalhe da sessão ao lado dela. O Kanban fica com as três raias e deixa de mostrar as sessões. O cartão em andamento ganha o destaque pela mesma regra da worktree que a H18.1 usava para pôr a sessão no cartão (RN-23).

```gherkin
Cenário: a aba Sessões volta
  Dado a visão de Desenvolvimento
  Quando o dono olha o topo
  Então as abas são Kanban, Sessões, Testes e Código
  E a aba Sessões mostra um cartão por sessão aberta no projeto, agrupado pelos grupos do dono e pela worktree, com o detalhe da escolhida ao lado e as quietas e as encerradas recolhidas no fim

Cenário: o cartão da tarefa em que uma sessão trabalha se destaca
  Dado a tarefa "E2.4" em construção, sozinha em andamento na worktree "/p/projeto-wt/e2-4", e uma sessão do Claude trabalhando nessa worktree
  Quando o dono abre o Kanban
  Então o cartão da "E2.4" tem a faixa e a borda verdes e, em cima, "Trabalhando" com o ponto verde pulsando e o título da sessão
  E o Kanban não mostra o cartão da sessão

Cenário: o cartão com a sessão que espera o dono fica âmbar
  Dado a sessão da worktree da "E2.4" esperando uma permissão
  Quando o dono abre o Kanban
  Então o cartão da "E2.4" tem a borda âmbar e o ponto âmbar pulsando, com "Esperando você"

Cenário: sem sessão trabalhando, o cartão não se destaca
  Dado a sessão da worktree da "E2.4" parada, ou quieta há mais de 1 h
  Quando o dono abre o Kanban
  Então o cartão da "E2.4" aparece sem destaque

Cenário: a worktree com mais de um cartão em andamento não destaca nenhum
  Dado as histórias "30.1" e "30.2" em andamento na mesma worktree, da onda do diário, e uma sessão trabalhando nela
  Quando o dono abre o Kanban
  Então nenhum dos dois cartões se destaca, porque o painel não sabe em qual deles a sessão trabalha
  E o topo conta "1 sessão sem cartão", em âmbar quando ela espera o dono, e a conta leva à aba Sessões

Cenário: o topo do Kanban conta o que está sendo feito agora
  Dado dois cartões com uma sessão trabalhando e um com uma sessão esperando o dono
  Quando o dono abre o Kanban
  Então o topo conta "2 sendo feitas agora" e "1 esperando você"

Cenário: do destaque para a sessão
  Dado o cartão da "E2.4" destacado
  Quando o dono clica no estado da sessão, no cartão
  Então a aba Sessões abre com o detalhe dessa sessão ao lado

Cenário: o sino leva à aba Sessões
  Dado uma sessão esperando o dono, e nenhuma pergunta nem achado do quadro esperando por ele
  Quando o dono clica no sino
  Então a aba Sessões abre com o detalhe da sessão ao lado
```

Fora do escopo: subir o cartão destacado para o alto da raia (o dono escolheu só o ponto e a borda), destacar uma das histórias de uma onda do diário que dividem a worktree e mudar as três raias.

## Onda 8 · Tudo conectado

O que o dono pediu e ficou de fora da onda 7. A fonte leva ao documento na linha certa, e o mapa ganha e perde cartões pela tela, com a conta da onda sempre refeita.

### H8.1 · Abrir o documento na linha da referência (C22) · trilha leve

Como dono, quero que a referência abra o documento na linha do trecho, para ler o contexto inteiro de onde o requisito veio.

- Origem: O2, F13 · RNF-08

```gherkin
Cenário: a referência abre o documento na linha do trecho
  Dado um cartão com a origem F19, definida na linha 133 do docs/produto.md do projeto aberto
  Quando o dono abre o trecho do F19 no documento
  Então a aba Código mostra o docs/produto.md com a linha 133 à vista e marcada

Cenário: a referência de um ADR abre o arquivo do ADR
  Dado a origem ADR-0002 de uma história
  Quando o dono abre o trecho do ADR-0002 no documento
  Então a aba Código mostra o arquivo do ADR-0002

Cenário: a referência que não se acha não abre nada
  Dado a origem X99, que nenhum documento define
  Quando o dono olha a referência
  Então ela aparece como não encontrada e não há como abrir documento por ela
```

Fora do escopo: editar o documento pela aba Código, abrir arquivo de fora da pasta lida.

### H8.2 · Criar e apagar um cartão (C23) · trilha crítica

Como dono, quero criar um cartão numa onda e apagar o que não faz mais sentido, para o mapa refletir o que eu decidi e não só o que a IA sugeriu.

- Origem: O2, F11 · RN-04, RN-05 · RNF-03

```gherkin
Cenário: o cartão novo entra na revisão, no story map e na conta da onda
  Dado o mapa com os cartões até o C33 e a onda 10 com 2 cartões
  Quando o dono cria o cartão "Atalho para abrir a pasta" na atividade Começar, na onda 10, com esforço E
  Então a revisão ganha a linha do C34
  E a célula Começar da onda 10 no story map ganha "C34"
  E a linha da onda 10 em As ondas passa a ter C34 e o esforço somado com ele

Cenário: apagar um cartão sem história tira o cartão dos três lugares
  Dado o cartão C29, que nenhuma história cita
  Quando o dono apaga o C29
  Então ele sai da revisão, da célula do story map e da linha da onda 10
  E o resto do arquivo fica igual

Cenário: o cartão citado numa história não é apagado sem aviso
  Dado o cartão C22, citado na história H8.1
  Quando o dono pede para apagar o C22
  Então a tela mostra onde ele é citado e não grava nada até o dono confirmar

Cenário: o arquivo que mudou desde a leitura não é gravado
  Dado que o Claude mudou o mapa depois que a tela o leu
  Quando o dono salva um cartão novo
  Então nada é gravado e a tela pede para reler o mapa
```

Fora do escopo: renumerar os cartões, apagar a história H, mover o cartão arrastando no story map.

Decidido na construção, e o dono pode mudar: as linhas que citam o cartão apagado aparecem na confirmação e ficam como estão, para o dono arrumar se quiser. Com isso o C23 passou de amarelo a verde.

### H8.3 · A confiança da onda refeita (C24) · trilha leve

Como dono, quero que a coluna Confiança da tabela das ondas mude quando mudo a cor de um cartão, para a onda não mostrar uma conta velha.

- Origem: O2, F11 · RN-03, RN-04

```gherkin
Cenário: um cartão amarelo muda a confiança da onda
  Dado a onda 9 com C25, C26 e C27 verdes e a confiança "verdes"
  Quando o dono muda a confiança do C26 para amarela
  Então a confiança da onda 9 fica "1 amarela"

Cenário: a onda volta a verdes quando o último cartão incerto fica verde
  Dado a onda 8 com o C23 amarelo e a confiança "1 amarela"
  Quando o dono muda a confiança do C23 para verde
  Então a confiança da onda 8 fica "verdes"
```

Fora do escopo: impedir de salvar a onda fora das regras do sequenciador, que só avisa.

Fora do escopo da onda 8: o mapa das sessões (C29) e as abas de terminal (C28).

## Onda 9 · As sessões arrumadas

Com várias sessões rodando, o dono acha cada uma pelo nome e pela cor que deu, retoma a que fechou sem querer e lê o código e o terminal no mesmo tema da tela.

### H9.1 · Nome, cor e grupo por sessão (C25) · trilha leve

Como dono, quero dar nome, cor e grupo às sessões, para achar de relance a que importa quando várias rodam juntas.

- Origem: O3, F4 · RNF-03, RNF-09
- O nome, a cor e o grupo ficam guardados no aparelho, como os ajustes, e nunca no projeto.

```gherkin
Cenário: o nome dado à sessão aparece no lugar do título
  Dado a sessão "abc" com o título "Refatorar o login"
  Quando o dono dá a ela o nome "Login"
  Então o cartão dela mostra "Login"
  E o título "Refatorar o login" fica embaixo do nome

Cenário: as sessões do mesmo grupo ficam juntas, antes das worktrees
  Dado as sessões "a" e "b" na worktree principal e a "c" noutra worktree
  Quando o dono põe a "a" e a "c" no grupo "Pagamento"
  Então a lista mostra primeiro o grupo "Pagamento", com a "a" e a "c"
  E a "b" continua no grupo da worktree dela

Cenário: o que o dono escolheu volta quando o painel abre de novo
  Dado que o dono deu à sessão "abc" o nome "Login", a cor rosa e o grupo "Pagamento"
  Quando o painel é aberto de novo
  Então a sessão "abc" volta com o nome "Login", a cor rosa e o grupo "Pagamento"

Cenário: o guardado quebrado não derruba a tela
  Dado o guardado das sessões com um texto que não é JSON
  Quando o painel lê o guardado
  Então nenhuma sessão tem nome, cor ou grupo
```

Fora do escopo: o nome na notificação do macOS, que nasce no Rust; levar o nome para outra máquina.

### H9.2 · As sessões encerradas (C26) · trilha crítica

Como dono, quero ver as sessões que terminaram há pouco e retomar uma no terminal, para não perder a conversa que fechei sem querer.

- Origem: O3, F4 · RNF-03, RNF-04
- Encerrada é a conversa do projeto aberto que mexeu nas últimas 8 horas, que nenhum processo aberto do Claude registra e cuja pasta ainda existe.

```gherkin
Cenário: a conversa recente sem processo aberto é uma sessão encerrada
  Dado a conversa "abc" na pasta do projeto aberto, mexida há 2 horas, com o título "Arrumar o login"
  E nenhuma sessão aberta com o id "abc"
  Quando o painel procura as sessões encerradas
  Então a "abc" aparece encerrada, com o título "Arrumar o login" e a pasta do projeto

Cenário: a sessão aberta e a conversa velha não entram nas encerradas
  Dado a conversa "aberta", de uma sessão com processo vivo, e a conversa "velha", mexida há 9 horas
  Quando o painel procura as sessões encerradas
  Então nenhuma das duas aparece

Cenário: a conversa da pasta vizinha não entra
  Dado o projeto aberto em "/p/app" e a conversa "vizinha", da pasta "/p/app-velho", mexida há 1 hora
  Quando o painel procura as sessões encerradas
  Então a "vizinha" não aparece

Cenário: a conversa de uma pasta que não existe mais não entra
  Dado a conversa "apagada", da worktree "/p/app/.claude/worktrees/x", que já foi apagada
  Quando o painel procura as sessões encerradas
  Então a "apagada" não aparece, porque o "Retomar aqui" não teria para onde ir

Cenário: retomar aqui deixa o comando no terminal, à espera do Enter
  Dado a sessão encerrada "abc", que rodava na pasta "/p/app"
  Quando o dono clica em "Retomar aqui"
  Então o terminal integrado recebe "cd '/p/app' && claude --resume abc" sem executar
```

Fora do escopo: apagar a conversa, retomar sozinho sem o Enter do dono, as sessões de outros projetos.

### H9.3 · O código e o terminal no tema da tela (C27) · trilha crítica

Como dono, quero o código e o terminal claros no tema claro, e o código colorido como no VS Code, para ler sem trocar de olho entre o escuro e o claro.

- Origem: O5, F8, F15 · RNF-09
- Trilha crítica porque traz uma dependência nova, o Shiki, que colore o código com as gramáticas e o tema Dracula do próprio VS Code.

```gherkin
Cenário: no tema claro, o código usa o Dracula claro
  Dado o tema claro e a variante Classic escolhida para o escuro
  Quando o dono abre um arquivo na aba Código
  Então o código aparece com as cores do Alucard, o Dracula claro

Cenário: o código é colorido pela gramática do VS Code
  Dado o arquivo "src/App.tsx" com a linha "const total = soma(1, 2)"
  Quando o painel colore o arquivo com o Dracula Classic
  Então "const" sai na cor das palavras-chave do Dracula
  E "soma" sai na cor das funções

Cenário: o arquivo de linguagem desconhecida aparece sem cor e sem erro
  Dado o arquivo "notas.xyz" com a linha "nada aqui"
  Quando o painel colore o arquivo
  Então a linha aparece inteira, na cor do texto do tema

Cenário: no tema claro, o terminal é claro
  Dado o tema claro
  Quando o terminal integrado abre ou o tema muda com ele aberto
  Então o fundo do terminal é claro, o texto é escuro e o branco do ANSI fica legível no fundo claro
```

Fora do escopo: editar o código na aba Código (quem escreve é o terminal), o Monaco, que fica para o diff por história, e trocar o xterm.js, que é o C34.

Fora do escopo da onda 9: as abas de terminal (C28) e o mapa das sessões (C29).
