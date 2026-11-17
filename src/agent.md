# src · a interface

React 19 com TypeScript e Tailwind 4. A regra de negócio fica em `src/lib`, em funções puras com teste no Vitest. Os componentes só desenham e chamam.

| Onde | O que tem |
|---|---|
| `App.tsx` | Junta as partes: o estado compartilhado (pasta, modo do palco, história e arquivo escolhidos) e as ações entre elas |
| `components/painel/` | As partes do layout (`BarraDoTopo`, com o seletor Requisitos ou Desenvolvimento, as abas de cada visão, o sino das sessões que esperam você, a busca, o terminal e a engrenagem de `Ajustes`, `LateralDaPasta`, a árvore de arquivos da aba Código, `QuadroKanban` (o Kanban do projeto, com `useKanbanDoProjeto`, que lê as outras worktrees e o mapa só com o Kanban aberto), `InspetorDaHistoria`, `PainelDireito`, `PaletaDeComandos`, `LimitesDoAgente`) e os hooks delas: as partições e os atalhos (`useParticoes`), o projeto aberto e a worktree lida nele (`usePastaLida`), o contexto que vai para o agente (`useContextoDoAgente`), o menu que fecha com um clique fora (`useFechaAoClicarFora`), a `Divisoria` arrastável, a foto da worktree e o arquivo aberto (`useLeituraDaWorktree`) os limites do agente (`useNaoFaz`) e os ajustes guardados no aparelho e aplicados no `<html>` e no Rust (`useAjustes`) |
| `components/requisitos/` | A visão de requisitos: o Diamante Duplo, o Quadro em React Flow (os frames no desenho do board da oficina, só de leitura, com o texto inteiro do post-it ao lado) e o story map em grade. O clique no cartão do story map abre o cartão inteiro (`DetalheDoCartao`), com as histórias, os cenários, o Editar (`EdicaoDoCartao`, que também cria o cartão novo) e o apagar com confirmação (`ApagarCartao`), todos gravando no mapa. As referências (F1b, O3, Briefing) viram chips que mostram o trecho de onde vieram (`Referencias`), e o arquivo:linha abre o documento na aba Código pelo contexto `AbrirNoDocumento`, que a tela de fora fornece. Os documentos são relidos a cada 5 s só enquanto a visão está aberta, e na hora depois de uma gravação (`useDocumentosDoProjeto`) |
| `services/tauriBridge.ts` | Todas as chamadas ao Rust e os tipos que voltam. Fora do Tauri devolve vazio ou um erro claro, nunca um sucesso de mentira |
| `services/documentos.ts` | O documento de produto (`docs/produto.md` ou `docs/00-produto.md`), o mapa (`docs/mapa-de-historias.md` ou `docs/02-mapa-de-historias.md`) e os ADRs (`docs/adr/*.md`) da pasta lida, e a gravação de um deles quando a pessoa salva uma edição |
| `lib/requisitos/` | O markdown dos documentos (seções, tabelas, listas) e os frames 01 a 08 montados a partir dele, com o aviso do que falta; o story map; a visão e o "para quem" do contexto do agente. `referencias.ts` acha onde cada id (F1b, O3, RN-01, H0.1, ADR-0002) e cada seção estão definidos. `cartao.ts` monta o cartão inteiro, a conta da onda pelas regras do sequenciador (com a confiança, "verdes" ou "1 amarela") e a edição, a criação e o apagar, que mudam só as linhas do cartão, do story map e das ondas afetadas; `citacoesDoCartao` acha as outras linhas que citam o cartão |
| `lib/kanbanDoProjeto.ts` | O Kanban do projeto: as histórias de todas as worktrees (a mesma em duas fica na mais adiantada) e a fila do mapa (as ondas "agora" e "em seguida" de As ondas por tema ou, sem essa seção, as ondas não feitas da tabela de As ondas), sem repetir o cartão que já virou história |
| `lib/telemetria.ts` | A foto da worktree vira os cartões do Kanban e as seis colunas, com a largura de cada uma |
| `lib/arquivos.ts` | O ponto colorido de cada arquivo mexido (novo, editando, salvo) |
| `lib/pastas.ts` | A pasta da primeira leitura (a guardada, menos quando ela não tem onda e outra worktree tem) e o aviso da onda andando noutra worktree do mesmo repositório |
| `lib/arvoreDaSessao.ts` | A árvore do cartão da sessão: o passo do agente principal e quem ele pôs para trabalhar (os que rodam primeiro, dos terminados os 3 mais recentes) |
| `lib/aparencia.ts` | Os ajustes da tela (tema claro, escuro ou como o macOS, notificação e som), com o padrão no que faltar, e as cores do terminal em cada tema |
| `lib/codigo.ts` | As cores da aba Código: as variantes do Dracula, o Alucard no tema claro, a linguagem de cada arquivo e o Shiki, que colore com as gramáticas e o tema Dracula do VS Code. O Shiki só carrega quando a aba colore o primeiro arquivo, e cada linguagem quando aparece |
| `lib/sessoesArrumadas.ts` | O nome, a cor e o grupo que o dono dá a cada sessão (guardados no aparelho, com o que não vale jogado fora), os grupos dele antes das worktrees e o comando que retoma uma sessão encerrada na pasta em que ela começou |
| `lib/sessoes.ts` | O estado da sessão do Claude em palavras (a que espera diz o que espera de você), o tempo curto, o verbo de cada ação, as sessões do projeto aberto (de qualquer worktree dele) e o agrupamento por worktree |
| `lib/diagnostico.ts` | O diagnóstico do projeto aberto (git, CLAUDE.md, produto, mapa, os oito frames do quadro e os cenários) e o pedido para o Claude ler o projeto e escrever o que falta no formato que o painel lê, sem código |
| `components/projeto/` | O projeto aberto: as boas-vindas (abrir pasta e os recentes), o menu do canto esquerdo do topo (abrir outra pasta, recentes, diagnóstico, tutorial e a worktree lida), o diagnóstico, o tutorial em seis passos (`ComoUsar`, que abre sozinho na primeira vez) e a `Janela` por cima da tela |
| `lib/diff.ts` | Quando uma linha ganha fundo de diff (só no diff e no commit) |
| `lib/voz/intencao.ts` | Aprovar, ajustar, detalhar ou pedir para repetir a resposta da ligação |
| `lib/voz/locutor.ts` | Uma fala por vez; parar não chama o callback da fala interrompida |
| `lib/voz/pauta.ts` | A pauta da ligação montada a partir das histórias |
| `lib/voz/reconhecedor.ts` | O reconhecimento de voz do WebKit |
| `components/voz/` | A ligação: o hook com a lógica, a pauta e o palco |
| `components/sessoes/` | A aba Sessões: um cartão por sessão aberta no projeto, agrupado por worktree, com a árvore dos agentes (o jeito de mostrar veio do vAgents), as quietas há mais de 1 h recolhidas no fim e o detalhe da escolhida ao lado. Um clique leva o painel para a worktree da sessão. A leitura é a cada 3 s. No detalhe, o nome, a cor e o grupo da sessão (`ArrumarSessao`), que todos os lugares leem do mesmo guardado (`useArrumacoes`), e no fim as encerradas nas últimas 8 h, lidas a cada 30 s com a aba aberta, com o "Retomar aqui" que deixa o `claude --resume` no terminal (`SessoesEncerradas`) |
| `components/TerminalIntegrado.tsx` | O PTY com xterm.js e os botões do Claude, do Codex e do `agy`. As cores seguem o tema da tela, e trocar o tema não mata o shell |
| `components/GavetaInferior.tsx` | Terminal, leitura rápida, limites do agente e a pasta lida. Fica montada mesmo escondida, para o terminal não morrer |
| `components/OrbStackTestQueueView.tsx` | A fila de testes |
| `components/DraculaCodeViewer.tsx` | O visualizador de código, com as cores de `lib/codigo.ts`. Enquanto a versão nova é colorida, a linha que não mudou fica com a cor de antes |
| `data/` | As histórias e a pauta de exemplo da Onda 30, usadas só no modo navegador |

## Regras

- Leitura periódica sempre com a guarda de "já estou lendo", uma por montagem do efeito. Uma guarda só, presa na leitura da montagem que já saiu (o StrictMode monta duas vezes), deixa a nova sem ler até a volta seguinte.
- Nada de estado verde sem fonte: status desconhecido aparece como desconhecido.
- Callback de áudio, microfone ou PTY confere se ainda vale (a fala atual, a ligação de pé, a tela montada) antes de agir.

## Decisões recentes

- 2026-11-17: a onda 9 do mapa. O código e o terminal seguem o tema da tela (no claro, o Alucard e as cores do terminal claro do VS Code), e o código passou a ser colorido pelo Shiki, com as gramáticas do VS Code, no lugar do destacador escrito à mão. Um fork do VS Code ou do Ghostty não roda dentro da janela do Tauri; o Monaco fica para o diff por história, e o ghostty-web é o C34. As sessões ganharam nome, cor e grupo, guardados no aparelho, e as encerradas há pouco, com o "Retomar aqui" colado no terminal sem executar.
- 2026-11-17: o painel passou a acompanhar o projeto que a pessoa abre, como no VS Code, e não mais todas as pastas com sessão do Claude na máquina. Ao abrir, o diagnóstico diz o que falta e o pedido para o Claude fica no terminal, para a pessoa enviar; o painel não escreve os documentos sozinho. O tutorial abre na primeira vez.

- 2026-11-13: o Kanban passou a vir da telemetria; a ligação passou a usar `lib/voz`; o terminal virou PTY.
- 2026-11-13: entraram as sessões do Claude (lista na lateral e aba Sessões); a lista de pastas no topo passou a vir agrupada por projeto e é renovada a cada 10 s.
- 2026-11-16: o story map mostra o nome da onda numa faixa por cima de cada linha (a coluna presa à esquerda cobria os cartões ao rolar) e, em cada cartão da revisão das funcionalidades, o E, o $ e o ♥ com a cor da confiança. A revisão é achada em "## O backlog" ou em "## A revisão das funcionalidades".
- 2026-11-16: o sino no topo conta as sessões que esperam você e leva à mais recente; a notificação e o número do Dock vêm do Rust.
- 2026-11-16: a sessão sem trabalhar e sem mudar de estado há mais de 1 h fica quieta (`QUIETA_S`, a mesma conta do `vigia.rs`): sai da lista principal, do sino e do Dock.
- 2026-11-16: o Kanban deixou de ser de uma pasta e passou a ser do projeto. No desenvolvimento contínuo cada onda tem uma história e roda numa worktree própria, e o quadro de uma pasta mostrava um cartão só.
- 2026-11-17: a tela ficou enxuta. A lateral fixa saiu: as sessões viraram cartões na aba Sessões e a árvore de arquivos foi para a aba Código. O painel da história só abre no Kanban, ao clicar num cartão. O topo ficou com a pasta, as visões, o sino, a busca, o terminal e a engrenagem.
- 2026-11-17: entrou o tema claro. O fundo e a borda vêm das cores `fundo`, `painel`, `elevado`, `ativo`, `borda` e `borda-forte` (`index.css`), e nenhum componente usa cor fixa de fundo. O texto usa a escala zinc, que o tema claro inverte, e os tons claros das cores de destaque escurecem. O código e o terminal continuam escuros.
- 2026-11-17: a onda 8 do mapa do próprio Dual-Track. A fonte abre o documento na linha (o visor de código marca a linha e a põe no meio), o story map cria e apaga cartão, e a confiança da linha da onda se refaz com a dos cartões quando está no formato que o painel escreve ("verdes", "1 amarela e 1 vermelha"); escrita de outro jeito, fica como está e a tela avisa. Apagar um cartão citado em história ou fora do escopo não mexe nas citações: a confirmação mostra as linhas, e o dono arruma se quiser.
- 2026-11-17: os requisitos ficaram ligados e editáveis. Uma referência (a fonte de uma certeza, a origem de um cartão) mostra o trecho de onde veio, com o arquivo e a linha, e o que não está escrito aparece como não encontrado. O cartão do story map abre inteiro e se edita (o que é, atividade, onda, E, $, ♥ e a confiança, que é a cor); salvar regrava o mapa só se o arquivo não mudou desde a leitura. A tabela com a coluna de rótulo (`| | Certeza | Fonte |`) virou um cartão por linha no Quadro, e não uma coluna por campo.
- 2026-11-16: o topo passou a ter duas visões, Requisitos (Diamante, Quadro, Story map, Ligação) e Desenvolvimento (Kanban, Sessões, Testes, Código). A aba Escopo saiu: o sequenciador e a CSD de exemplo foram apagados, e os limites do agente foram para a gaveta. O contexto do agente passou a vir do documento de produto da pasta.
