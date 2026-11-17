# Roteiro de evolução do Dual-Track

Ideias para os três pilares do produto (o terminal com os agentes, a gestão do projeto e a gestão do desenvolvimento) e para os dois pedidos novos (a reunião que vira histórias e a revisão por ligação). Cada ideia diz por que existe e de onde veio. Estão em ondas, na ordem em que uma destrava a outra.

## A visão (2026-11-16)

O Dual-Track é um launcher. Abre-se o app, vincula-se a pasta de um projeto (como no VS Code) e o painel lê o repositório, sobretudo os documentos `.md`, para entender as regras do projeto e as de negócio. Um projeto que já segue o padrão de engenharia deste repositório (CLAUDE.md na raiz, agent.md por pasta, o documento de produto e o mapa de histórias com Gherkin) funciona sem configurar nada. Um que não segue recebe o padrão pelo Claude no terminal integrado, antes de qualquer outra coisa.

O painel tem duas visões do mesmo projeto:

- **Requisitos.** O Diamante Duplo, com o que já existe e o que falta em cada fase. O quadro dos artefatos, desenhado como os frames de uma oficina de discovery (matriz CSD, falas e síntese, persona e job stories, árvore de oportunidades, mapa de premissas, Lean Inception, story map e métricas). O story map. A ligação que valida as histórias por voz.
- **Desenvolvimento.** Os agentes pegando as histórias da fila e movendo o Kanban, as sessões do Claude, os testes e o código que cada história mexeu.

## Onda R · A visão de requisitos (agora)

O quadro só desenha o que está nos documentos. Para mudar um artefato, pede-se ao Claude no terminal, ele edita o `.md` e o quadro se atualiza em segundos. Assim vale a regra de que o painel só lê o repositório observado.

**R.1 · Duas visões no topo.** O topo troca entre Requisitos (Diamante, Quadro, Story map, Ligação) e Desenvolvimento (Kanban, Sessões, Testes, Código).
- Dado o painel aberto, quando escolho Requisitos, então vejo as abas Diamante, Quadro, Story map e Ligação, e quando escolho Desenvolvimento, as abas Kanban, Sessões, Testes e Código.
- Dado que a aba Escopo saiu, quando abro a gaveta de baixo, então os limites do agente (o "não faz" com `[bloqueia: termos]`) estão numa aba dela, e continuam entrando no contexto e barrando comandos.
- Dado o app no Tauri, então nenhuma tela mostra o sequenciador, a matriz CSD ou o story map de exemplo da Onda 30.

**R.2 · O quadro dos artefatos, em React Flow.** Cada frame lê uma seção do documento de produto (`docs/produto.md` ou `docs/00-produto.md`) ou do mapa (`docs/mapa-de-historias.md` ou `docs/02-mapa-de-historias.md`). As seções do produto são achadas pelo título, e as tabelas e listas viram post-its.

| Frame | De onde vem |
|---|---|
| 01 · Matriz CSD | `## Matriz CSD` (Certezas, Suposições, Dúvidas) |
| 02 · Falas e síntese | `## A primeira conversa`, `## Evidências` ou `## Falas` |
| 03 · Persona e job stories | `## Para quem` ou `## Persona` e `## Job stories` |
| 04 · Árvore de oportunidades | `## Resultado e oportunidades`: o resultado no topo, as oportunidades abaixo e o que atende cada uma pendurado nela |
| 05 · Mapa de premissas | `## Premissas`: o quadrante pela importância e pela evidência, a cor pelo tipo (desejo, factibilidade, viabilidade) |
| 06 · Lean Inception | `## Visão`, `## É, não é, faz, não faz`, o backlog do mapa (esforço, valor e confiança de cada cartão) e as ondas do mapa (o sequenciador) |
| 07 · Story map | `## O story map` do mapa: as atividades em cima e uma fatia por linha |
| 08 · Métricas | `## Métricas` |

- Dado o documento de produto com a tabela "É, não é" e a tabela "Faz, não faz", quando abro o Quadro, então o frame 06 mostra cada célula como um post-it na coluna certa.
- Dado a tabela de premissas com importância Alta e evidência "Nenhuma", então o post-it dela fica no quadrante "Testar primeiro".
- Dado a árvore, então há uma ligação do resultado a cada oportunidade e de cada oportunidade ao que a atende.
- Dado um frame cuja seção não existe no documento, então o frame aparece vazio com o aviso de onde ela deveria estar, nunca com dado de exemplo.
- Dado que o documento mudou no disco, então o quadro mostra a versão nova em até 5 segundos, sem empilhar leituras.

**R.3 · O Diamante.** Os dois diamantes com as quatro fases (descobrir, definir, desenvolver, entregar), e em cada fase os seus frames com o estado (tem, quantos itens, ou falta).
- Dado um frame vazio, então a fase dele mostra o que falta, em cinza.
- Dado que clico num frame do Diamante, então o Quadro abre centrado nele.

**R.4 · O story map em tela cheia.** A tabela do story map do mapa, com as atividades em cima e uma fatia por linha, rolando para o lado.

**R.5 · O contexto do agente vem do projeto.** A visão e o "para quem" que entram no `<project_context>` saem do documento de produto da pasta lida, no lugar dos da Onda 30.

**Estado em 2026-11-16:** R.1 a R.5 feitas no branch `feat/visao-de-requisitos`.

**Fora desta onda:** editar no quadro; vincular uma pasta pelo launcher e aplicar o padrão num projeto que não o segue (a próxima onda); a ligação gravar decisões no mapa.

## Onda S · As sessões à vista (agora)

Quem trabalha com várias sessões do Claude ao mesmo tempo, em projetos e worktrees diferentes, precisa saber qual delas espera uma resposta sem ficar olhando cada terminal. As ideias vêm do vAgents (github.com/viniventur/vagents, licença MIT), que lê os mesmos arquivos do Claude Code. O que se aproveita do código dele está em `TERCEIROS.md`.

**S.1 · O aviso.** Uma linha do Rust lê o registro das sessões a cada 2 s, com a janela à vista ou não, e manda uma notificação do sistema quando uma sessão passa a esperar você ou termina um trabalho. O ícone do Dock e o título da janela contam as sessões que esperam, e um sino no topo leva à mais recente.
- Dado uma sessão trabalhando, quando ela pede uma permissão, então chega uma notificação com a pasta dela e "Esperando uma permissão".
- Dado uma sessão que trabalhou 15 s ou mais, quando ela para sem agente em segundo plano rodando, então chega "Terminou em <tempo>". Com um subagente ou um workflow ainda rodando, o aviso espera.
- Dado que o app acabou de abrir, então o que já esperava não avisa, e a mesma sessão não repete o mesmo aviso antes de 30 s.
- Dado uma sessão esperando você, então a lista diz o que ela espera ("uma permissão", "uma resposta sua"), e não "esperando o modelo".
- Dado uma sessão aberta sem trabalhar e sem mudar de estado há mais de 1 h, então ela vai para o grupo recolhido "Quietas" da lista e não conta no sino nem no Dock.

**S.2 · A árvore dos agentes.** No painel da sessão, a sessão principal, os subagentes dela (pelo `subagents/agent-*.meta.json`, que diz o tipo, a descrição, a profundidade e se terminou) e os agentes dos workflows, ao vivo.

**S.3 · O mapa das sessões.** Todas as sessões de todos os projetos num canvas em React Flow, agrupadas por projeto, com a que espera pulsando, e a lista como alternativa.

**S.4 · A personalização.** Nome, cor e grupo por sessão, regra por pasta (toda sessão aberta nela entra num grupo) e tema claro, guardados na pasta do app e nunca no repositório observado.

**S.5 · As sessões encerradas.** A sessão fechada fica na lista por algumas horas, com "retomar aqui", que abre o `claude --resume` no terminal integrado, na pasta e na conta dela.

**S.6 · Várias abas de terminal.** Uma por sessão ou worktree, para orquestrar as sessões dentro do app (é a A.3).

**Estado em 2026-11-17, à tarde:** o painel passou a acompanhar o projeto aberto, como no VS Code (abrir pasta, recentes e as worktrees, branches e sessões dele), com o diagnóstico do que falta e o pedido para o Claude montar no terminal, o tutorial e o cartão do story map detalhado e editável, com as fontes clicáveis. Abrir o arquivo na linha da fonte, criar e apagar cartão e refazer a confiança na tabela das ondas entraram em seguida, como a onda 8 do mapa.

**Estado em 2026-11-17:** a S.2 entrou como cartões na aba Sessões, com a árvore dos subagentes e dos agentes de workflow (o pai de um subagente lançado por outro ainda não é procurado, e ele fica pendurado no principal). Da S.3 entrou o agrupamento por projeto em grade com rolagem, sem o canvas. Da S.4 entrou o tema claro, na engrenagem de ajustes. Nome, cor e grupo por sessão continuam abertos.

**Estado em 2026-11-16:** S.1 feita no branch `feat/aviso-das-sessoes`. No modo de desenvolvimento, o macOS mostra a notificação como se viesse do Terminal, e no app empacotado ela vem do Dual-Track. O clique na notificação ainda não leva à sessão, e quem leva é o sino do topo.

**Fora desta onda:** salvar e imprimir o mapa, o ícone na barra de menus e abrir junto com o Mac, que ficam para o launcher.

## O estado em 2026-11-13

O que já funciona depois da revisão desta data.

- O painel não depende mais da Onda 30. A onda vem da pasta do diário (`coverage/onda-<N>/`), as histórias vêm do mapa (`### <onda>.<n> Título (Cxx)`) e os arquivos de cada história vêm do git, entre o commit em que ela começou e o último que ela gravou. A worktree lida é escolhida no topo da tela, e a sugerida é a de diário mais recente.
- O Kanban tem seis colunas: fila, teste (vermelho), construção, revisão e conserto, validação humana (PR aberto) e feita (PR na main).
- Os cenários mostram o estado que o diário registrou. Os que não têm teste automático aparecem como "conferir na mão", porque dependem de um aparelho ou de um ouvido.
- O terminal integrado é um PTY de verdade com o shell de login, e abre o Claude Code com o contexto da história (`--append-system-prompt-file`), o Codex ou o Antigravity CLI (`agy`). A aba de leitura rápida roda sem shell e só aceita leituras.
- O Kanban percebe o PR que entrou na main por squash, e o workflow que pula ou repete o conserto.
- O painel acha sozinho as sessões do Claude Code abertas em qualquer projeto, pelo registro que o próprio Claude Code grava de cada sessão. Para cada uma mostra o estado (trabalhando, esperando ou parada), o último pedido, a última fala, as ações recentes e os arquivos que ela escreveu. Um clique leva o painel para a pasta da sessão, e duas sessões na mesma pasta ficam separadas pela conversa de cada uma.
- A ligação de validação monta a pauta a partir das histórias da onda, entende "não precisa mudar nada" como aprovação, pede para repetir o que não entendeu e cola as decisões no terminal sem executar nada (colagem segura).

## Onda A · O terminal no centro

O pilar que o produto promete primeiro, e a base das outras ondas.

1. **Eventos do Claude Code em vez de leitura a cada poucos segundos.** O registro das sessões já dá o estado de toda sessão aberta sem configuração, lido a cada 3 segundos. Os hooks deixam isso instantâneo e mais preciso. Ao abrir o Claude pelo painel, passar `--settings` com hooks do tipo `http` (PostToolUse, Notification, Stop, SessionStart) apontando para um servidor local do próprio app. O Kanban e a árvore de arquivos mudam no instante em que o agente grava um arquivo ou para esperando a pessoa. A referência de hooks lista o tipo `http`, que faz POST do JSON do evento.
2. **O "não faz" vira trava de verdade.** Hoje a regra com `[bloqueia: termos]` barra comandos do terminal de leitura. O passo seguinte é um hook PreToolUse que confere o comando, o caminho e o conteúdo que o agente vai gravar, e nega com o motivo (saída 2 ou `permissionDecision: deny`). O mesmo arquivo de regras gera as seções de CLAUDE.md, AGENTS.md e GEMINI.md, para Codex e Antigravity seguirem as mesmas cercas.
3. **Uma worktree por cartão.** Um botão "Começar história" cria a worktree e a branch, abre uma aba de terminal nela e chama o Claude com o contexto da história (Gherkin, fora do escopo, regras). Com no máximo três histórias em construção e três PRs esperando revisão, porque o limite é a atenção de quem revisa.
4. **A caixa "precisa de você".** A notificação do macOS e o contador já existem (Onda S.1). Falta acender o cartão da história cuja sessão espera.
5. **Custo e contexto por sessão.** A statusline do Claude Code recebe JSON com custo, tokens e uso do contexto. Mostrar no cartão, sempre como estimativa.

## Onda B · A reunião vira histórias

O pedido de voltar da reunião, soltar o áudio e encontrar as histórias prontas para revisar. A regra que manda aqui é a de que a IA organiza e nunca testemunha.

1. **Transcrever no Mac.** O whisper.cpp que já está instalado serve para gravações longas. O SpeechTranscriber da Apple (macOS 26 ou mais novo) também transcreve pt-BR no aparelho, mais rápido, por um pequeno programa em Swift ao lado do app. O áudio não sai da máquina.
2. **Anonimizar antes de qualquer modelo.** Nome vira E1, E2. CPF, telefone e dado de saúde saem. Só a transcrição anonimizada vai para o Claude.
3. **Extrair em duas passadas, com saída estruturada.** `claude -p --output-format json --json-schema ...` devolve o resultado no campo `structured_output`. A primeira passada tira as falas literais com número e minuto. A segunda separa necessidade de solução (a solução que o cliente imaginou vira premissa) e rascunha as histórias INVEST com Gherkin, cada uma citando os números das falas.
4. **Conferir no código o que a IA citou.** Toda citação tem de existir, letra por letra, na transcrição. A que não existe cai, e a história sem fala vira premissa sem fonte. O que ficou amarelo ou vermelho vai para uma lista de perguntas abertas, que é a pauta da próxima conversa com o cliente.
5. **Gravar como rascunho no mapa, nunca na fila.** No formato que o mapa já usa (`### N.M Título (Cxx)`, os cenários em `- **Dado** ..., **quando** ..., **então** ...`, as tarefas e o fora do escopo), numa seção "Rascunho da reunião de <data>". O painel confere a Definition of Ready (Gherkin, fora do escopo, oportunidade, confiança verde) antes de a história poder subir para a fila.
6. **Revisar por ligação.** A pauta já sai das histórias. Falta a pauta do rascunho, o pedido de confirmação lido em voz alta antes de gravar qualquer mudança, e "desfazer" por voz.

## Onda C · A voz com menos espera

1. **Testar o microfone dentro do app.** O Info.plist agora pede microfone e reconhecimento de voz. Sem essas chaves o WebKit negava os dois, e a ligação nunca ouvia. Segundo o código do WebKit, o reconhecimento roda no aparelho quando o macOS tem o modelo do idioma, e o pt-BR tem.
2. **Apertar para falar primeiro, mãos livres depois.** Detecção de voz (Silero) com uns 800 ms de silêncio para fechar a vez, e o microfone fechado enquanto a narradora fala, porque interromper a narradora exige cancelar eco.
3. **Falar frase por frase.** Tocar a primeira frase enquanto a segunda é gerada. As respostas fixas e a pauta já são geradas antes (`/prewarm`). Para frase curta e dinâmica, a voz do sistema (`say -v Luciana`) responde na hora.
4. **Classificar a resposta com um modelo local só quando a regra não souber.** A regra atual entende negação e pede para repetir o que não entendeu. Um modelo pequeno (Qwen3 ou Gemma 3 no Ollama ou no MLX, com saída em JSON) entra só para o caso incerto.

## Onda D · A gestão que mede

1. **O sequenciador com a onda de verdade.** Ler a tabela "As ondas" e "A fila" do mapa, e mostrar as regras do Caroli por onda real (hoje são dados de exemplo da Onda 30). Onda fora das regras por decisão registrada no mapa aparece como exceção aceita.
2. **O "não faz" da onda lido do mapa.** O parágrafo "Fora do escopo da onda" já existe no mapa e pode alimentar a lista, no lugar da lista inicial da Onda 30.
3. **Métricas de fluxo saídas do diário.** Cada passo tem início e fim, então o tempo de cada fase por história, o lead time e o fluxo acumulado da onda saem sem planilha.
4. **Matriz de rastreabilidade gerada.** Cenário do mapa, os testes que o diário diz que o cobrem, o PR e o estado. Os cenários sem teste automático viram a lista do que validar na mão antes do merge.
5. **Aviso de conflito antes do merge.** Duas worktrees mexendo no mesmo arquivo acendem um alerta no painel.
6. **O diário das trilhas paralelas.** As trilhas gravam em `coverage/trilha-<nome>/<parte>/`, com outro formato, e o painel só lê `coverage/onda-<N>/`.

## Onda E · O desenvolvimento à vista

1. **Diff por história, lado a lado, com comentário por linha.** O comentário vira instrução para o agente daquela worktree.
2. **Teste com relatório em JSON.** O workflow grava o relatório do Playwright e do Vitest (`--reporter=json`) no diário, e o painel lê o resultado de cada teste, em vez de adivinhar pelo log.
3. **Rodar a suíte da história numa VM limpa do OrbStack**, por um botão no cartão, com o resultado na fila de testes.
4. **Observar a pasta em vez de perguntar a cada 2 segundos** (o crate `notify` no Rust).

## Dívidas conhecidas

- `DraculaCodeViewer.tsx` (586), `OrbStackTestQueueView.tsx` (488), `services/tauriBridge.ts` (406) e `data/initialProject.ts` (632, só as histórias de exemplo da Onda 30) passam do limite de 400 linhas. O `App.tsx` já foi quebrado em `components/painel/`.
- A oportunidade que entra no contexto do agente vai vazia, porque o mapa ainda não liga cada história a uma oportunidade da árvore. A visão e o "para quem" já vêm do documento de produto.
- Os comandos `validate_wave_command` e `lint_interview_command` do Rust ficaram sem uso na tela desde que a aba Escopo saiu. Saem na próxima mudança do backend, junto com as regras deles em `rules.rs`.
- O quadro lê o documento de produto num arquivo só. A pasta `docs/produto/`, para quando ele passar de 400 linhas, ainda não é lida.
- O Gemini CLI deixou de funcionar para contas gratuitas e pessoais em junho de 2026, e o substituto é o Antigravity CLI. O painel já tem o botão `agy`.
- O repositório ainda não tem remoto. Os branches estão empilhados no local, à espera do primeiro push.

## Fontes

- Claude Code, referência da CLI, hooks, modo sem interface e statusline (code.claude.com/docs).
- Tauri v2, comandos e canais (v2.tauri.app/develop/calling-rust e calling-frontend).
- portable-pty 0.9 e xterm.js 6.
- WebKit, permissões do reconhecimento de voz (SpeechRecognitionPermissionManager.cpp).
- Apple, WWDC25 sessão 277 (SpeechTranscriber).
- Ferramentas parecidas estudadas para as ideias da onda A: Conductor, Nimbalyst, Vibe Kanban, Claude Squad, Sculptor, Cursor, Copilot coding agent, Warp e o app do Codex. Nenhuma delas trava o "pronto" pelos cenários Gherkin, e é aí que o Dual-Track se diferencia.
