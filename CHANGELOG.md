# Mudanças

O que muda para quem usa o Dual-Track, da versão mais nova para a mais antiga. O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), e as versões seguem o [SemVer](https://semver.org/lang/pt-BR/). Como se lança uma versão está em `docs/lancamentos.md`.

## [Não lançado]

A primeira versão aberta, com as ondas 1 a 9 do `docs/mapa-de-historias.md`.

### Adicionado

- Abrir a pasta de um projeto como no VS Code, com os recentes, o diagnóstico do que falta para ele ser acompanhado e o pedido ao Claude Code para montar os documentos no formato que o painel lê.
- O tutorial em seis passos, que abre na primeira vez.
- A visão de Requisitos, lida do documento de produto e do mapa de histórias. O Diamante Duplo, o quadro dos frames da oficina de discovery desenhado com o React Flow e o story map com esforço, valor de negócio, valor para quem usa e a cor da confiança.
- O cartão do story map por inteiro, com as fontes clicáveis que abrem o documento na linha, a edição do cartão, a criação e o apagar, gravando só as linhas que mudam e só se o arquivo não mudou desde a leitura.
- A ligação de validação, com a narradora lendo a pauta das histórias e as decisões indo para o terminal.
- A visão de Desenvolvimento, lida do git, do diário da onda e das sessões do Claude Code. As sessões em cartões com a árvore dos subagentes e dos agentes de workflow, o Kanban do projeto inteiro com as histórias de todas as worktrees e a fila do mapa, a fila de testes com o OrbStack e o código que cada história mexeu.
- O aviso do macOS quando uma sessão espera você ou termina, o sino no topo e o número no Dock.
- Nome, cor e grupo por sessão, guardados no aparelho, e as sessões encerradas nas últimas 8 horas com o "Retomar aqui".
- O terminal integrado com o shell de login, o Claude aberto com o contexto da história e a leitura rápida que só aceita comandos de leitura.
- O tema claro e o escuro, no painel, no código colorido pelas gramáticas do VS Code e no terminal.

### Mudado

- A voz de referência do servidor de voz vem de `DUAL_TRACK_VOZ` ou de `~/.config/dual-track/voz/narradora`, e não mais de um caminho fixo.
