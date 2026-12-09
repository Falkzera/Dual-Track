# src-tauri/src · o backend

Os comandos que a tela chama ficam em `lib.rs`, todos com `#[tauri::command(async)]`. Cada módulo tem os testes no fim do próprio arquivo.

| Arquivo | O que faz |
|---|---|
| `lib.rs` | Comandos, estado (terminais e o servidor de voz que o app subiu) e o encerramento de tudo ao sair |
| `projeto.rs` | O projeto aberto (a pasta escolhida na janela do macOS, pelo plugin de diálogo) e os abertos por último, guardados em `projetos.json` na pasta de configuração do app. Uma subpasta ou worktree abre o repositório pela worktree principal; só se reabre o que já foi aberto pela janela |
| `uml.rs` | A UML da pasta lida, contada pelo conteúdo: os Markdown de `docs/`, em qualquer subpasta, com um diagrama Mermaid ou a ficha de um caso de uso, e as pastas de primeiro nível onde estão. Só lê, sem seguir link simbólico (nem um `docs` que é link), com limite de fundura, de arquivos e de tamanho; quando o limite de arquivos corta a leitura, o número vem marcado como o mínimo. `listar` traz cada documento com o texto e as imagens, para a aba UML (UC25); testes em `uml_lista_tests.rs` |
| `uml_imagens.rs` | As imagens da UML na tela (UC25): cada bloco Mermaid tem a imagem dele ou nenhuma, a que o documento cita com o nome dele ou a da pasta `imagens/` mais perto (`<nome>.png`, ou `<nome>-1.png` e seguintes para vários diagramas, como o projeto gera do Mermaid), o PNG antes do SVG, e as outras citadas à parte. Os blocos respeitam a cerca do Markdown, os links são decodificados por inteiro, e cada imagem leva a marca da última gravação, para a tela ler de novo a imagem gerada de novo. Só se lê imagem de dentro do projeto, depois de resolvido todo link simbólico, com extensão de imagem e até 10 MB (RN-18), aberta uma vez, sem seguir link no último nome, com o tamanho conferido no que se lê. Testes em `uml_imagens_tests.rs` |
| `quadro_construcao.rs` | O quadro de construção do projeto (UC26, H16.1): o Markdown com a tabela "ID", "Tarefa" e "Depende de" ao lado de uma pasta `tarefas/`, na raiz ou numa pasta de primeiro nível, procurado na pasta principal do repositório (a primeira da lista das worktrees), porque fica fora do git, e na lida. De cada tarefa vem o que a pasta dela diz (`dono.txt`, `notas.txt`, `feito.txt`) e as vezes que foi largada (`tarefas/.largadas/`). Com mais de um Markdown com a tabela, vale o de mais tarefas pegas. O `feito.txt` que existe diz que a tarefa terminou mesmo ilegível, e as notas são lidas pelo fim. O ID que não é só letra, número, ponto, hífen e sublinhado não vira tarefa nem caminho, e o link simbólico que sai do quadro não é seguido (UC26, 4a). Só lê; testes em `quadro_construcao_tests.rs`. Ao lado do quadro, lê também o `perguntas.md` e o `supervisao/<ID>.md` não vazio de cada tarefa (UC27, H16.2), com o mesmo cuidado de não sair da pasta e o limite de 1 MB; o arquivo de perguntas que não se deixa ler volta marcado assim |
| `worktree.rs` | Qual pasta ler: a escolhida na tela, desde que seja uma worktree do projeto aberto; sem escolha, a de diário mais recente, ou, sem diário em nenhuma, a mais perto da base, com menos commits atrás dela e, no empate, menos a mais (a principal pode estar parada num branch antigo); sem base, a principal. A escolha fica guardada até a base ou uma worktree andar. Sem projeto, nenhum comando lê nada |
| `sessoes.rs` | As sessões do Claude Code abertas na máquina, em qualquer projeto, pelo registro que o próprio Claude Code grava de cada uma (`sessions/<pid>.json` na pasta de config) e pelas pastas de config dos processos `claude` abertos |
| `encerradas.rs` | As sessões do projeto aberto que terminaram nas últimas 8 horas: a conversa que mexeu nesse tempo e que nenhum processo aberto registra. A pasta para o `claude --resume` é a em que a conversa começou (a do primeiro registro dela, que dá o nome da pasta da conversa; a última resposta pode estar noutra, depois de um `cd`), e só se for do projeto e ainda existir (a pasta "/p/app-velho" começa como "/p/app", mas não é dele). As pastas de config vistas desde que o app abriu continuam lidas depois que o último processo delas fecha. Cada conversa encerrada é lida uma vez |
| `avisos.rs` | Quando avisar: a sessão que passa a esperar você e a que termina depois de 15 s ou mais de trabalho (parada sem agente em segundo plano por 8 s seguidos, para não cair no intervalo entre duas fases do workflow), sem repetir antes de 30 s e sem avisar o que já esperava ao abrir. Adaptado do vAgents (ver `TERCEIROS.md`) |
| `vigia.rs` | A linha que lê o registro das sessões a cada 2 s, com a janela à vista ou não, e manda a notificação do sistema, o número no ícone do Dock e o do título da janela. A notificação e o som obedecem aos ajustes da tela (`set_avisos_command`). Só olha os agentes em segundo plano da sessão parada que vinha trabalhando |
| `subagentes.rs` | Os subagentes de cada sessão (`<conversa>/subagents/agent-*.meta.json` e o fim do `.jsonl`): tipo, descrição, se roda e o passo atual. Só os que mexeram na última hora são abertos |
| `transcricao.rs` | A conversa de cada sessão, lida aos pedaços: título, último pedido, última fala, ações recentes, arquivos escritos e PRs |
| `workflows.rs` | Os workflows em segundo plano de cada sessão: o jornal diz que agente começou, terminou ou falhou, e a conversa de cada agente diz o que ele está fazendo |
| `conflitos.rs` | Os arquivos que mais de uma worktree do mesmo repositório está mudando, com o teste de merge que diz quando o conflito é certo. O teste roda pelo `git::merge_tree`, que grava os objetos do resultado numa pasta temporária, e não no repositório observado. Quando o resultado já existe no repositório, o git ainda atualiza a data desse objeto, sem mudar conteúdo; não há opção do git que desligue isso |
| `git.rs` | Leituras do git com `--no-optional-locks`, status e diff em `-z`, worktrees, base e merge |
| `andamento.rs` | O andamento pelo git, para o projeto sem diário (UC24): cada worktree num branch de trabalho, com os commits fora da base, os arquivos sem commit, se foi enviado ao `origin` e se o trabalho já entrou na base (primeiro só lendo, pelo conteúdo igual ou pelo `patch-id` do squash; depois pelo teste de merge, que não grava no repositório; e, sem commit fora da base, pela ponta fora da linha principal, o merge commit), e os PRs da base dos últimos 14 dias pelo "(#N)" ou pelo merge do GitHub, só na linha principal (`--first-parent`). O código sai do nome do branch sem o que vem antes da primeira `/`. A base é a `main` mais nova entre a local e a do `origin`. Guardado por 15 s, e a resposta de cada par de pontas até uma delas andar. Testes em `andamento_tests.rs` e `andamento_na_base_tests.rs` |
| `diary.rs` | O diário do workflow (`coverage/onda-<N>/`): passos, início e fim de cada história, cenários, PR do fechamento. Testes em `diary_tests.rs` |
| `story_map.rs` | O mapa de histórias de qualquer onda e a divisão do cenário em Dado, Quando e Então. A história vem em `### 31.1 Título (Cxx)` ou `### H0.3 · Título (Cxx) · trilha`, e o cenário em `- **Dado** ...` ou num bloco gherkin com `Cenário:` (o nome dele casa o cenário do diário com o Dado, Quando e Então do mapa) |
| `telemetry.rs` | A foto da worktree: histórias, coluna do Kanban, cenários com o estado real e tarefas ligadas a arquivos |
| `worktree_files.rs` | Os arquivos mexidos, com idade e linhas (com cache por data e tamanho), e os grupos por pasta |
| `test_monitor.rs` | A fila de testes: OrbStack, processos desta worktree, logs do scratchpad e itens do diário |
| `test_logs.rs` | Leitura dos logs do Playwright e do Vitest e da linha que resume a execução |
| `readonly_terminal.rs` | A aba de leitura rápida, sem shell: divide o comando, valida o que cada programa recebe e roda o pipe com tempo máximo que derruba todas as etapas. Testes em `readonly_terminal_tests.rs` |
| `files.rs` | Leitura para o visualizador (código, diff, commit, diário) e o cofre de `docs/` |
| `pty.rs` | O terminal integrado (portable-pty), com uma trava por sessão, e o arquivo de contexto do agente |
| `rules.rs` | Sequenciador de ondas, linter de viés de entrevista, contexto do agente e o "não faz" |
| `models.rs` | Os tipos que vão para a tela |

## Regras

- Leitura de outro repositório nunca escreve nele. A única escrita é `files::escrever_markdown`, que recusa enquanto um passo do workflow está rodando.
- O que vem de texto (mapa, diário, logs) é recortado com posições do próprio texto. `to_lowercase` muda o tamanho de algumas letras; para achar posição use `to_ascii_lowercase`.
- Um processo de teste pertence à worktree cujo caminho aparece na linha de comando dele, e não a uma worktree mais específica aninhada nela.
- A pasta que chega da tela só vale se for uma worktree conhecida (`worktree::escolher_pasta`), do repositório padrão ou de um repositório com sessão aberta, e um link simbólico não leva a leitura para fora dela (`files::caminho_seguro`).
- O registro das sessões e as conversas são arquivos internos do Claude Code e podem mudar de formato. Todo campo é opcional, e o que falta vira vazio, nunca erro.
- Arquivo que só cresce (a conversa, o jornal do workflow) é lido aos pedaços, do ponto em que a leitura anterior parou. Relido inteiro a cada consulta, um jornal de workflow longo (10 MB ou mais) ocupava um núcleo da máquina.
- Aviso que precisa chegar com a janela escondida nasce no Rust: a tela escondida para de rodar JavaScript.
- Da pasta `sessions/` só se abrem os `*.json`. Os `*.key` são credenciais da sessão e nunca são lidos.
- PR feito é o que entrou na main local ou na `origin/main`, por merge ou por squash (o "(#N)" no título).
- O branch cujo trabalho entrou por squash tem commits que a base não tem. Ele é dado como na base quando o merge nela não muda nada ou quando o diff dele desde a saída tem o mesmo `patch-id` de um commit da base; só o teste de merge erra quando a base mexeu nos mesmos arquivos depois.
- O workflow pode pular o conserto (revisão sem achados) e repetir uma fase (`-4-conserto-2`): vale a execução mais recente de cada fase.

## Decisões recentes

- 2026-11-17: o painel passou a acompanhar o projeto que a pessoa abre, como no VS Code. Saiu o repositório padrão fixo no código e a lista de pastas de todos os projetos com sessão aberta; a lista é das worktrees do projeto aberto, e `resolve_repo_root` dá erro quando não há projeto, em vez de cair na pasta do próprio app.

- 2026-11-13: o backend deixou de ser fixo na Onda 30 e no `sessao-tatil`; os comandos saíram da thread principal; a aba de leitura passou a recusar o que escreve; entrou o PTY.
- 2026-11-17: cada sessão passou a trazer os subagentes dela, para a árvore do cartão na aba Sessões; o `vigia.rs` usa a mesma leitura para saber se há agente em segundo plano.
- 2026-11-16: entrou o aviso das sessões (notificação, Dock e título), com o plugin de notificação do Tauri; o estado "waiting" do Claude Code passou a ser lido como esperando você, com o motivo que ele grava em `waitingFor`.
- 2026-11-13: o painel passou a achar sozinho as sessões do Claude Code abertas em qualquer projeto, e a lista de pastas ganhou as worktrees dos repositórios delas.
