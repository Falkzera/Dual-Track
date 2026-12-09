# Roteiro de evolução do Dual-Track

O backlog é o mapa de histórias (`docs/mapa-de-historias.md`): os cartões, as ondas, o story map e os cenários da próxima onda. Para quem o app é e por quê está em `docs/produto.md`. Aqui ficam só as notas de pesquisa dos cartões que ainda não têm história, as ideias que ainda não viraram cartão e as dívidas conhecidas. Ideia que vira cartão sai daqui e vai para o mapa.

## Notas para cartões do mapa

**C30 · Os eventos do Claude na hora.** O registro das sessões já dá o estado de toda sessão aberta sem configuração, lido a cada poucos segundos. Os hooks deixam isso instantâneo e mais preciso. Ao abrir o Claude pelo painel, passar `--settings` com hooks do tipo `http` (PostToolUse, Notification, Stop, SessionStart) apontando para um servidor local do próprio app, que recebe o JSON do evento por POST. O Kanban e a árvore de arquivos mudam no instante em que o agente grava um arquivo ou para esperando a pessoa.

**C31 · Uma worktree por cartão.** Um botão "Começar história" cria a worktree e a branch, abre uma aba de terminal nela e chama o Claude com o contexto da história (Gherkin, fora do escopo, regras). Com no máximo três histórias em construção e três PRs esperando revisão, porque o limite é a atenção de quem revisa. Desde a C10 (2026-11-26), é este cartão que muda a regra 2 do CLAUDE.md: o painel passa a lançar o agente, e só para a história que passou na Definition of Ready (C36).

**C32 · A reunião vira histórias.** Voltar da reunião, soltar o áudio e encontrar as histórias prontas para revisar. A regra que manda aqui é a de que a IA organiza e nunca testemunha.

1. Transcrever no Mac. O whisper.cpp serve para gravações longas, e o SpeechTranscriber da Apple (macOS 26 ou mais novo) transcreve pt-BR no aparelho, mais rápido, por um pequeno programa em Swift ao lado do app. O áudio não sai da máquina.
2. Anonimizar antes de qualquer modelo. Nome vira E1, E2. CPF, telefone e dado de saúde saem. Só a transcrição anonimizada vai para o Claude.
3. Extrair em duas passadas, com saída estruturada (`claude -p --output-format json --json-schema ...`, o resultado no campo `structured_output`). A primeira tira as falas literais com número e minuto. A segunda separa necessidade de solução (a solução que o cliente imaginou vira premissa) e rascunha as histórias com Gherkin, cada uma citando os números das falas.
4. Conferir no código o que a IA citou. Toda citação tem de existir, letra por letra, na transcrição. A que não existe cai, e a história sem fala vira premissa sem fonte. O que ficou amarelo ou vermelho vai para a lista de perguntas abertas, que é a pauta da próxima conversa.
5. Gravar como rascunho no mapa, nunca na fila, numa seção "Rascunho da reunião de <data>". O painel confere a Definition of Ready (Gherkin, fora do escopo, oportunidade, confiança verde) antes de a história poder subir para a fila.
6. Revisar por ligação, com o pedido de confirmação lido em voz alta antes de gravar e "desfazer" por voz.

**C33 · A rastreabilidade gerada.** O cenário do mapa, os testes que o diário diz que o cobrem, o PR e o estado. Os cenários sem teste automático viram a lista do que validar na mão antes do merge.

**C34 · O motor do Ghostty no terminal.** Um fork do Ghostty não cabe na janela do Tauri, porque o Ghostty desenha nativo, com Metal. O que cabe é o ghostty-web, da Coder, com o leitor de terminal do Ghostty em WebAssembly e a API do xterm.js. O teste está no branch `feat/terminal-ghostty-web`, que abre com `pnpm tauri dev` na worktree dele.
- Ganha na largura dos emojis. A bandeira e o emoji de família saem inteiros, e no xterm.js a bandeira vira duas letras em caixa e o emoji de família aperta o caractere seguinte. Bordas, blocos, cores de 24 bits e quebra de linha saem iguais.
- Perde a troca de tema com o terminal aberto (a versão 0.4.0 avisa que ainda não faz) e o registro do OSC 9 do Codex, que passa a ser procurado nos bytes. O pacote principal cresce uns 300 KB.
- A última versão estável é de dezembro de 2025, e desde então só saíram pré-versões. Vale voltar quando ele trocar o tema aberto ou quando o libghostty publicar o WebAssembly oficial.

**C35 · O rigor do projeto.** O produto ganha a seção `## O rigor`, com a zona (simples, complicada, complexa ou caos) e a letra (C, D, E ou L), como a do próprio Dual-Track. O diagnóstico lê a letra e diz o que ela pede. Na C, Gherkin nas histórias críticas e nada de auditoria. Na D, Gherkin em todo o MVP e uma auditoria rápida antes de abrir. Na E, teste com regressão no caminho do dinheiro e auditoria completa a cada release grande. Na L, tudo isso com leitura humana linha a linha e trilha de auditoria. Projeto sem a seção aparece com o rigor desconhecido, nunca como C.

**C37 · A trilha conferida no diff.** Os caminhos críticos de um projeto qualquer não se adivinham, então o painel lê uma lista dele (no CLAUDE.md ou no mapa, como os do próprio Dual-Track: gravação no projeto observado, a ponte entre a tela e o Rust, dependência nova). Os sinais que valem em todo projeto são o lockfile e o manifesto de dependências, a pasta de migração do banco, os arquivos de CI e deploy e os nomes de autenticação, sessão e pagamento. A conferência é do git, sem IA (P8).

**C38 · O raio-x do projeto.** Só leitura e sem IA, como o resto do painel. Lê o tamanho de cada arquivo de código e quanto ele muda (o arquivo grande que mais muda é o primeiro a quebrar), os arquivos que nenhum outro cita, o documento que parece sobra de sessão (plano já executado, resumo de conversa), o documento que cita arquivo que não existe mais, os branches parados e os já entregues por squash, e os marcadores no código (TODO e afins). Tudo o que ele mostra é candidato, nunca achado: quem prova é a revisão.

**C39 e C41 · Os achados da revisão e da segurança.** A revisão de engenharia e a de segurança entregam achados no mesmo formato, e é isso que o diário grava. Cada achado tem o título, onde (arquivo e linha), a prova que qualquer um refaz (o comando e o que ele devolveu), a ação concreta, o lote do conserto e, na segurança, a classe (do OWASP Top 10), a severidade (crítico, alto, médio, baixo) e se é explorável, teórico ou depende de condição. Só entra no diário o achado que passou por um segundo agente que tentou derrubá-lo, porque a primeira passagem de uma revisão por IA exagera. O painel mostra o achado, abre o arquivo na linha (o mesmo caminho do C22) e conta quantos estão abertos, consertados ou respondidos. A frente que a auditoria não olhou aparece como não olhada, nunca como limpa.

**C42 · As cercas do agente valendo.** Hoje a regra com `[bloqueia: termos]` barra comandos da leitura rápida. O passo seguinte é um hook PreToolUse que confere o comando, o caminho e o conteúdo que o agente vai gravar, e nega com o motivo (saída 2 ou `permissionDecision: deny`). O mesmo arquivo de regras gera as seções de CLAUDE.md, AGENTS.md e GEMINI.md, para Codex e Antigravity seguirem as mesmas cercas. Cada negação vira um evento que o cartão da sessão mostra.

**C43 · O texto do projeto é dado.** O contexto que o painel compila (a visão, o "não faz", o Gherkin) vem dos documentos do projeto e vai para o agente como instrução de sistema. Num projeto de outra pessoa, um documento pode carregar uma ordem para a IA ("ignore as regras", "rode tal comando"). O painel marca o trecho com cara de ordem e mostra antes de abrir o Claude, sem cortar nada sozinho.

## Ideias sem cartão

**O terminal e os agentes**
- **A história que espera você.** A notificação e o contador já existem. Falta acender o cartão da história cuja sessão espera.
- **Custo e contexto por sessão.** A statusline do Claude Code recebe JSON com custo, tokens e uso do contexto. Mostrar no cartão da sessão, sempre como estimativa.
- **Grupo por pasta.** Toda sessão aberta numa pasta entra no grupo dela, junto do nome, da cor e do grupo por sessão (C25).
- **O app no dia a dia.** O ícone na barra de menus, abrir junto com o Mac, salvar e imprimir o mapa.

**A voz com menos espera** (a ligação, C06)
- Testar o microfone dentro do app. O Info.plist pede microfone e reconhecimento de voz, e segundo o código do WebKit o reconhecimento roda no aparelho quando o macOS tem o modelo do idioma, e o pt-BR tem.
- Apertar para falar primeiro, mãos livres depois: detecção de voz (Silero) com uns 800 ms de silêncio para fechar a vez, e o microfone fechado enquanto a narradora fala.
- Falar frase por frase, tocando a primeira enquanto a segunda é gerada. Para frase curta e dinâmica, a voz do sistema (`say -v Luciana`) responde na hora.
- Classificar a resposta com um modelo local só quando a regra não souber (Qwen3 ou Gemma 3 no Ollama ou no MLX, com saída em JSON).

**A gestão que mede**
- **O sequenciador à vista.** A conta de cada onda pelas regras já aparece ao editar ou criar um cartão. Falta mostrá-la por onda, no story map, com a onda fora das regras por decisão registrada no mapa aparecendo como exceção aceita.
- **O "não faz" da onda lido do mapa.** O "Fora do escopo da onda" do mapa pode alimentar os limites do agente.
- **Métricas de fluxo saídas do diário.** Cada passo tem início e fim, então o tempo de cada fase por história, o lead time e o fluxo acumulado da onda saem sem planilha.
- **O diário das trilhas paralelas.** As trilhas gravam em `coverage/trilha-<nome>/<parte>/`, com outro formato, e o painel só lê `coverage/onda-<N>/`.

**O desenvolvimento à vista**
- Diff por história, lado a lado, com comentário por linha, que vira instrução para o agente daquela worktree. O editor de diff do Monaco (o editor do VS Code, que roda na janela do Tauri) em modo só leitura faz isso pronto, ao custo de alguns MB no app.
- O workflow grava o relatório do Playwright e do Vitest (`--reporter=json`) no diário, e o painel lê o resultado de cada teste em vez de adivinhar pelo log.
- Rodar a suíte da história numa VM limpa do OrbStack, por um botão no cartão, com o resultado na fila de testes.
- Observar a pasta em vez de perguntar a cada poucos segundos (o crate `notify` no Rust).

## Dívidas conhecidas

- `OrbStackTestQueueView.tsx` (488), `services/tauriBridge.ts` (499) e `data/initialProject.ts` (632, só as histórias de exemplo da Onda 30) passam do limite de 400 linhas. O `App.tsx` e o `src-tauri/src/lib.rs` estão em 400, no limite.
- A oportunidade que entra no contexto do agente vai vazia. O mapa já liga cada cartão a uma oportunidade pela origem, mas o contexto ainda não lê. A visão e o "para quem" já vêm do documento de produto.
- Os comandos `validate_wave_command` e `lint_interview_command` do Rust ficaram sem uso na tela desde que a aba Escopo saiu. Saem na próxima mudança do backend, junto com as regras deles em `rules.rs`.
- O quadro lê o documento de produto num arquivo só. A pasta `docs/produto/`, para quando ele passar de 400 linhas, ainda não é lida.
- O `docs/mapa-de-historias.md` passa de 400 linhas desde os cenários da onda 15. As histórias feitas ficam no mesmo arquivo, porque os testes citam o número delas, e dividir o mapa pede que o painel leia mais de um arquivo, o mesmo caso da pasta `docs/produto/` (C52).
- O título da janela e o número no Dock contam as sessões que esperam em todos os projetos, e não só no aberto.
- O Gemini CLI deixou de funcionar para contas gratuitas e pessoais em junho de 2026, e o substituto é o Antigravity CLI. O painel já tem o botão `agy`.
- O comando que grava markdown (`files::escrever_markdown`) aceita qualquer `.md` dentro da pasta aberta. A tela só grava o mapa, mas a regra 2 do CLAUDE.md devia valer no Rust, restrita aos documentos de acompanhamento, com o teste do que passa e do que é barrado. Junto com a CSP abaixo, é o endurecimento que mais importa agora que outras pessoas abrem os projetos delas.
- O app lançado não leva o servidor de voz. O script é achado pelo `CARGO_MANIFEST_DIR`, que é o caminho do código na máquina que compilou, então a voz só sobe com `pnpm tauri dev`. O caminho é levar `scripts/*.py` como recurso do pacote e achar pelo `resource_dir()`, com o caminho do código como reserva no desenvolvimento. A montagem do ambiente `~/.venvs/mlx-audio` também não está escrita.
- As certezas do produto (C1 a C12) dividem o código com os cartões do mapa (C01 a C45), e a busca de referência acha os dois. Um prefixo próprio para as certezas resolve.
- O `tauri.conf.json` está com `"csp": null`. Nenhum componente usa HTML cru hoje (o React escapa o texto dos documentos e dos logs), então é endurecimento e não falha explorável. Mas a janela fala com o PTY, e um HTML injetado por um documento de projeto viraria comando no shell. Vale uma CSP restrita antes de abrir projetos de outras pessoas.

## Fontes

- Claude Code, referência da CLI, hooks, modo sem interface e statusline (code.claude.com/docs).
- Tauri v2, comandos e canais (v2.tauri.app/develop/calling-rust e calling-frontend).
- portable-pty 0.9 e xterm.js 6.
- WebKit, permissões do reconhecimento de voz (SpeechRecognitionPermissionManager.cpp).
- Apple, WWDC25 sessão 277 (SpeechTranscriber).
- Ferramentas parecidas estudadas: Conductor, Nimbalyst, Vibe Kanban, Claude Squad, Sculptor, Cursor, Copilot coding agent, Warp e o app do Codex. Nenhuma delas trava o "pronto" pelos cenários Gherkin, e é aí que o Dual-Track se diferencia.
