# Dual-Track Studio

Aplicativo de desktop local (Tauri v2, Rust e React) para acompanhar o desenvolvimento feito com agentes de IA. Ele junta, numa janela, o terminal onde se conversa com o Claude Code, o Codex ou o Antigravity CLI, o Kanban da onda que está sendo construída e a vista dos arquivos que cada história mexeu. O método por trás está em `BLUEPRINT_ORQUESTRADOR_IA_FIRST.md`, e o que vem a seguir está no mapa de histórias, `docs/mapa-de-historias.md`.

O projeto está em desenvolvimento ativo, na versão 0.x, e roda no macOS. O código é aberto sob a licença MIT e recebe contribuições: o caminho está no [CONTRIBUTING.md](CONTRIBUTING.md).

## Como o painel acha o projeto

Como no VS Code, abre-se a pasta do projeto, e o painel acompanha tudo o que roda nele, só lendo.

- **Abrir pasta**, nas boas-vindas ou no menu do projeto (o canto esquerdo do topo), abre a janela do macOS para escolher a pasta. Uma subpasta ou uma worktree abre o repositório inteiro, pela worktree principal. Os abertos por último ficam guardados e voltam com um clique. Pasta fora do git também abre, mas sem Kanban, branches e sessões.
- As worktrees do projeto e a branch de cada uma vêm do git. A pasta lida é escolhida no topo; na primeira vez, a sugerida é a que tem o diário de onda mais recente.
- As sessões do Claude Code que rodam em qualquer worktree do projeto aparecem sozinhas na aba Sessões, sem configurar nada. O painel lê o registro que o próprio Claude Code grava de cada sessão (a pasta, o estado e a conversa).
- Ao abrir, o **diagnóstico** diz o que o projeto já tem para ser acompanhado (git, CLAUDE.md, o documento de produto, o mapa de histórias, os oito frames do quadro e os cenários) e o que falta. "Montar o que falta com o Claude" deixa no terminal o pedido para o Claude ler o código, os testes e o histórico e escrever os documentos no formato que o painel lê. O pedido fica lá até a pessoa apertar Enter.
- **Como usar**, no menu do projeto, é o tutorial em seis passos. Ele abre sozinho na primeira vez.
- A onda vem do diário do workflow, `coverage/onda-<N>/`, onde cada passo grava `<história>-<n>-<papel>.inicio` (o commit em que começou) e `.json` (o que devolveu). A onda fecha com `final` e `fechamento` (este com o PR).
- As histórias vêm do mapa (`docs/02-mapa-de-historias.md` ou `docs/mapa-de-historias.md`), nos cabeçalhos `### <onda>.<n> Título (Cxx)` ou `### H<onda>.<n> · Título (Cxx)`, com tarefas `- [ ]`/`- [x]` e cenários `- **Dado** ...` ou num bloco gherkin com `Cenário:`.
- Os arquivos de cada história vêm do git, entre o commit em que ela começou e o último que ela gravou.

O quadro dos requisitos lê as seções do documento de produto (`docs/produto.md` ou `docs/00-produto.md`) e do mapa pelo título, e as tabelas e listas viram post-its. A seção que falta vira frame vazio, com o aviso de onde ela deveria estar.

| Frame | De onde vem |
|---|---|
| 01 · Matriz CSD | `## Matriz CSD` (Certezas, Suposições, Dúvidas) |
| 02 · Falas e síntese | `## A primeira conversa`, `## Evidências` ou `## Falas` |
| 03 · Persona e job stories | `## Para quem` ou `## Persona` e `## Job stories` |
| 04 · Árvore de oportunidades | `## Resultado e oportunidades`: o resultado no topo, as oportunidades abaixo e o que atende cada uma pendurado nela |
| 05 · Mapa de premissas | `## Premissas`: o quadrante pela importância e pela evidência, a cor pelo tipo (desejo, factibilidade, viabilidade) |
| 06 · Lean Inception | `## Visão`, `## É, não é, faz, não faz`, a revisão das funcionalidades do mapa (esforço, valor e confiança de cada cartão) e as ondas |
| 07 · Story map | `## O story map` do mapa: as atividades em cima e uma onda por linha |
| 08 · Métricas | `## Métricas` |

## Como rodar

Precisa do macOS, do Node 26 com o pnpm 11, do Rust estável e das ferramentas de linha de comando do Xcode. O painel acompanha as sessões do Claude Code, então vale ter ele instalado.

```bash
pnpm install
pnpm tauri dev          # o app de desktop
pnpm test               # testes do frontend (Vitest)
npx tsc --noEmit        # tipos
cd src-tauri && cargo test
python3 scripts/test_tts_texto.py
pnpm build              # tsc e o build do Vite
```

No modo navegador (`pnpm dev` aberto no navegador) não há backend: o painel mostra a Onda 30 como demonstração e o terminal fica desligado.

O app lançado vem como `.dmg` nas [versões do repositório](https://github.com/Falkzera/Dual-Track/releases). Ele não é assinado com uma conta de desenvolvedor da Apple, então o macOS bloqueia a primeira abertura. Depois de arrastar o app para Aplicativos, rode `xattr -dr com.apple.quarantine "/Applications/Dual-Track Studio.app"` uma vez.

A voz da ligação de validação é opcional e, por enquanto, só funciona rodando a partir do código, com `pnpm tauri dev`. Ela precisa de um Mac com Apple Silicon, do ambiente Python `~/.venvs/mlx-audio` com o mlx-audio e de uma voz de referência gravada por você, como explica o `scripts/agent.md`. O app lançado ainda não leva o servidor de voz junto.

## O que cada parte faz

O topo troca entre duas visões do mesmo projeto.

**Requisitos**, lida do documento de produto, do de discovery e do mapa de histórias da pasta, só lendo:

- **Diamante**: o Diamante Duplo com as quatro fases (descobrir, definir, desenvolver, entregar), cada uma com quantas das partes que ela pede já estão escritas e os frames dela. Cada parte escrita mostra o documento em que está, e o clique nele abre o documento na linha da parte, na aba Código; a que não está escrita aparece pendente. Um clique no frame abre o frame no Quadro.
- **Quadro**: os frames de uma oficina de discovery, desenhados com o React Flow: matriz CSD, falas e síntese, persona e job stories, árvore de oportunidades, mapa de premissas, Lean Inception, story map e métricas. Cada parte é achada pelo título da seção (`## Visão`) ou, sem ele, pela parte em negrito no começo de um parágrafo (`**Visão.**`), e a matriz CSD e as falas, primeiro no `docs/discovery.md`, como o método gera hoje. A parte que não está nos documentos fica pendente, com o aviso de onde ela deveria estar. Cada fonte de um post-it (F1b, O3, Briefing) é clicável e mostra o trecho do documento de onde ela saiu, e o arquivo:linha do trecho abre o documento na aba Código, com a linha marcada.
- **Story map**: a tabela do story map do mapa, com as atividades em cima e uma onda por linha. O cartão que está na revisão das funcionalidades mostra o esforço (E), o valor de negócio ($) e o valor para quem usa (♥), com a cor da confiança. Um clique abre o cartão inteiro: o que ele é, de onde veio (com as fontes clicáveis), a onda, as histórias com os cenários e onde ele é citado como fora do escopo. Lá dá para editar o que ele é, a atividade, a onda, o esforço, os valores e a confiança (que é a cor), vendo a conta da onda contra as regras do sequenciador, e apagar o cartão; o apagar mostra antes as linhas do mapa que citam o cartão e só grava depois da confirmação. O botão Novo cartão cria um, com o número seguinte, na revisão, no story map e na conta da onda. Salvar regrava só as linhas que mudam (o cartão, a célula do story map e a linha da onda, com os cartões, as somas e a confiança refeitos), e só se o arquivo não mudou desde a leitura.
- **Ligação**: a ligação de validação. A narradora lê a pauta montada a partir das histórias, a pessoa aprova, ajusta ou pede detalhe falando, e as decisões podem ir para o terminal. A voz vem de um servidor local (`scripts/voxcpm_tts_server.py`, porta 5219, VoxCPM2 no MLX), que o app sobe se encontrar o ambiente `~/.venvs/mlx-audio` e a voz de referência.

**Desenvolvimento**, lida do git, do diário da onda e das sessões do Claude:

- **Kanban do projeto** em três raias: a fila, em andamento, com a etapa escrita no cartão (teste vermelho, construção, revisão e conserto ou validação humana, com o PR aberto), e feita (PR na main), recolhida com a conta dos cartões. Entram as histórias da onda de cada worktree do repositório, com o nome da worktree no cartão, e na fila os cartões das ondas que o mapa marca como "agora" ou "em seguida" (a seção As ondas por tema) ou, sem ela, os das ondas ainda não feitas da tabela de As ondas. Um clique leva o painel para a pasta do cartão. O inspetor da história mostra tarefas, cenários com o estado que o diário registrou e os commits. O cartão em andamento em que uma sessão do Claude trabalha agora ganha o destaque, como na aba Sessões: a faixa, a borda e o estado com o ponto pulsando e o título da sessão, verdes, ou âmbar quando ela espera você. Um clique no estado leva à sessão, e o topo conta as tarefas sendo feitas agora, as que esperam você e as sessões sem cartão, que levam à aba Sessões, assim como o Kanban vazio. Só se destaca o cartão que é o único em andamento na worktree da sessão: nas histórias de uma onda do diário, que dividem a worktree, o painel não sabe qual delas anda.
- **Sessões**: um cartão por sessão do Claude aberta no projeto, agrupado por worktree, com o estado (trabalhando, esperando você ou parada), do que ela trata, o seu último pedido e a árvore de quem está trabalhando: o agente principal e os subagentes e agentes de workflow que ele lançou, cada um com o passo em que está. Um clique leva o painel para a pasta da sessão e abre ao lado o detalhe dela: o seu último pedido, a última fala do Claude, as ações recentes e os arquivos que ela escreveu (um clique abre o diff). Quando duas sessões rodam na mesma pasta, os arquivos de cada uma vêm da conversa dela, porque o git não sabe quem escreveu o quê. No detalhe, a sessão ganha um nome, uma cor e um grupo, guardados no aparelho e nunca no projeto, e as do mesmo grupo ficam juntas, antes das worktrees. As sessões que terminaram nas últimas 8 horas ficam recolhidas no fim, e "Retomar aqui" deixa no terminal o `claude --resume` na pasta em que ela começou, à espera do Enter. As quietas há mais de 1 h e as encerradas nas últimas 8 h ficam recolhidas no fim.
- **Testes e OrbStack**: as VMs e os contêineres do OrbStack, os testes rodando agora na worktree, os logs que o Claude Code deixou no scratchpad dela e os comandos e cenários do diário.
- **Código**: a árvore dos arquivos da onda e dos documentos, e o arquivo, o diff ou o commit que o agente mexeu, seguindo o último arquivo gravado. As cores vêm do Shiki, com as gramáticas e o tema Dracula do VS Code, numa das variantes do Dracula no tema escuro e no Alucard, o Dracula claro, no tema claro. O terminal também segue o tema da tela.

- **Ajustes** (a engrenagem no topo): o tema claro, escuro ou como o macOS, a notificação e o som dela, e os atalhos de teclado.
- **O aviso**: com o app aberto, mesmo escondido, a sessão que passa a esperar você (uma permissão, uma resposta) ou que termina um trabalho manda uma notificação do macOS. O ícone do Dock e o título da janela contam as sessões que esperam, e o sino no topo leva à mais recente. As regras de quando avisar foram adaptadas do vAgents (ver `TERCEIROS.md`).
- **Terminal** (gaveta de baixo): um PTY com o shell de login, aberto na worktree. O botão "Claude com contexto" grava o `<project_context>` da história e abre `claude --append-system-prompt-file <arquivo>`. A aba "Leitura rápida" roda só comandos de leitura (git status, log, diff, ls, grep...).
- **Limites do agente** (gaveta de baixo): o que o agente não faz nesta máquina. Toda regra entra no contexto, e com `[bloqueia: termos]` também barra comandos da leitura rápida.

## Estrutura

- `src-tauri/src/`: o backend. Ver `src-tauri/src/agent.md`.
- `src/`: a interface. Ver `src/agent.md`.
- `scripts/`: o servidor de voz. Ver `scripts/agent.md`.
- `docs/produto.md` e `docs/mapa-de-historias.md`: o produto e o backlog do próprio Dual-Track (cartões, ondas, story map e cenários), no formato que ele lê.
- `docs/roteiro-de-evolucao.md`: as notas dos cartões ainda sem história, as ideias ainda sem cartão e as dívidas conhecidas.
- `docs/lancamentos.md`: como uma versão é lançada.

## Como contribuir

Bug e proposta entram por issue, e código entra por PR para a `main`, com o check do CI verde e merge por squash. O passo a passo, as regras que todo PR segue e como uma proposta vira cartão no mapa estão no [CONTRIBUTING.md](CONTRIBUTING.md). Quem participa segue o [código de conduta](CODE_OF_CONDUCT.md), e falha de segurança vai pelo relato privado do [SECURITY.md](SECURITY.md).

## Como ele é feito

O Dual-Track é construído com agentes de IA, principalmente o Claude Code, e segue o mesmo método que ele acompanha nos outros projetos. Eu decido o que construir, escrevo os cenários de aceite e reviso cada mudança, e os agentes escrevem a maior parte do código, com o teste antes do código e uma revisão independente antes do merge. Contribuição feita com ajuda de IA é bem-vinda nas mesmas condições, desde que quem abre o PR tenha lido, entendido e testado o que envia.

## Licença

[MIT](LICENSE). As regras de aviso adaptadas do vAgents seguem a licença dele, reproduzida em [TERCEIROS.md](TERCEIROS.md).

## In English

Dual-Track Studio is a local desktop app (Tauri v2, Rust and React) for following software built with AI coding agents such as Claude Code. Open a project folder and it shows two views of the same repository. The requirements view reads the product document and the story map from Markdown files and draws the discovery frames, the story map and the cards. The development view shows the Claude Code sessions and their subagents, a Kanban of the stories across git worktrees, the tests and the code each story touched. It only reads the observed repository, except for the story map edits you save on screen. The interface and the docs are in Brazilian Portuguese. Issues and discussions in English are welcome, and the maintainer can help a pull request follow the Portuguese commit convention described in CONTRIBUTING.md.
