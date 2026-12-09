# Como contribuir com o Dual-Track

Obrigado pelo interesse. O Dual-Track é um app de desktop que acompanha o desenvolvimento feito com agentes de IA, e ele mesmo é construído com o método que recomenda aos outros projetos. Este guia explica como uma ideia vira issue, como uma issue vira código e como o código chega à `main`.

Quem participa segue o [código de conduta](CODE_OF_CONDUCT.md). Falha de segurança não vai para issue, vai pelo relato privado do [SECURITY.md](SECURITY.md).

## Por onde começar

| Você tem | O que fazer |
|---|---|
| Uma dúvida, ou uma ideia ainda solta | Abrir uma conversa nas Discussões do repositório |
| Um bug | Abrir uma issue com o modelo **Bug** |
| Uma funcionalidade ou mudança de comportamento | Abrir uma issue com o modelo **Proposta**, antes de escrever código |
| Vontade de ajudar e nada em mente | Pegar uma issue marcada `boa primeira issue` ou `ajuda bem-vinda` e comentar nela que vai fazer |

Conserto pequeno e óbvio (um erro de digitação, um link quebrado) pode ir direto para PR.

## Como o backlog funciona

O backlog do produto é o [`docs/mapa-de-historias.md`](docs/mapa-de-historias.md), e o próprio app lê esse arquivo para mostrar o story map e o Kanban. As issues são a porta de entrada da comunidade. O caminho de uma proposta é este.

1. A issue nasce com a etiqueta `triagem`.
2. Quem mantém conversa na issue até entender o problema. Ela é aceita (`aceita`) ou fechada com o motivo.
3. A proposta aceita vira um cartão `Cxx` na revisão das funcionalidades do mapa, com o número da issue na coluna de origem, e entra numa onda.
4. Quando a onda dela é a próxima, a história ganha os cenários em Dado, Quando e Então. Cada cenário vira um teste com o nome dele.
5. O PR que constrói a história fecha a issue e marca a história como feita no mapa, com o número do PR.

Bug não precisa virar cartão. A issue do bug é o registro, e o PR do conserto fecha ela.

O porquê das decisões de produto está no [`docs/produto.md`](docs/produto.md), e as ideias que ainda não viraram cartão e as dívidas conhecidas estão no [`docs/roteiro-de-evolucao.md`](docs/roteiro-de-evolucao.md).

## Preparar o ambiente

O app roda no macOS. O código compila e os testes rodam no Linux (é onde o CI roda), mas a janela não é testada lá.

- Node 26 e pnpm 11 (`npm install -g pnpm@11.3.0`)
- Rust estável (`rustup`)
- As ferramentas de linha de comando do Xcode (`xcode-select --install`)
- O Claude Code, para ver as sessões. Sem ele o app abre, mas o Kanban fica sem as sessões
- Opcional, o OrbStack, para a fila de testes, e o servidor de voz descrito no `scripts/agent.md`

```bash
pnpm install
pnpm tauri dev          # o app de desktop
pnpm dev                # só a tela no navegador, com dados de exemplo e sem backend
```

## O fluxo

1. Faça um fork e crie um branch a partir da `main` atualizada, com o nome `tipo/descricao-curta` em minúsculas e sem acento (`fix/kanban-sem-worktree`, `feat/abrir-cartao-pelo-teclado`, `docs/guia-do-diagnostico`).
2. Faça commits no formato do [Conventional Commits](https://www.conventionalcommits.org/pt-br/), com a descrição no infinitivo e em português (`fix: achar a pasta da sessão depois de um cd`). Os tipos são `feat`, `fix`, `docs`, `refactor`, `test`, `ci`, `chore`, `perf` e `style`. O corpo do commit diz o porquê.
3. Rode os quatro comandos antes de abrir o PR.

   ```bash
   pnpm test
   npx tsc --noEmit
   (cd src-tauri && cargo test)
   python3 scripts/test_tts_texto.py
   ```

4. Abra o PR para a `main` preenchendo o modelo. O título do PR segue o mesmo formato dos commits, porque o merge é por squash e o título vira o commit na `main`.
5. O check `verificar` do CI tem de passar. No primeiro PR de quem ainda não contribuiu, o CI espera quem mantém aprovar a execução.
6. Quem mantém revisa. Responda aos comentários com novos commits no mesmo branch, sem force push depois que a revisão começou, para a conversa não perder o contexto. Toda conversa precisa estar resolvida antes do merge.
7. O merge é por squash e é feito por quem mantém.

Um PR trata de um assunto só. Quem mantém é uma pessoa, e PR pequeno é revisado bem mais rápido que PR grande.

## O que todo PR precisa

As regras do repositório estão no [`CLAUDE.md`](CLAUDE.md), na seção "Regras deste repositório", e valem para quem escreve à mão e para agente. As que mais pegam quem chega:

- **O painel só lê o projeto observado.** Nenhum código novo escreve no repositório que o app acompanha, fora a edição de cartão que a pessoa salva na tela. Git sempre com `--no-optional-locks`.
- **A tela não inventa estado.** O que não se sabe aparece como pendente ou desconhecido, nunca como verde.
- **Todo comando do Tauri que toca disco, git ou processo é `#[tauri::command(async)]`.** Sem isso ele congela a janela.
- **Bug consertado ganha um teste** que falha sem o conserto, pelo motivo do bug.
- **Nenhum arquivo passa de 400 linhas.** Os que já passam estão nas dívidas do roteiro.
- **Textos de tela em português do Brasil.**
- **Nada da sua máquina no repositório.** Caminho com o seu usuário, e-mail, nome de projeto pessoal e dado real ficam fora do código, dos testes e dos documentos. Nos testes, use `/Users/voce/...` ou `/p/projeto`.
- **O `agent.md` da pasta acompanha o código.** Arquivo novo, regra nova ou decisão entram no `agent.md` da pasta no mesmo PR.

## Contribuição feita com IA

É bem-vinda, nas mesmas condições de qualquer outra. Quem abre o PR responde por ele: leu o diff inteiro, entende o que cada parte faz e rodou os testes. O `CLAUDE.md` e os `agent.md` de cada pasta existem para dar contexto ao agente, então vale apontá-lo para eles antes de começar. Descrição de PR que só repete o diff não ajuda a revisão. Conte o que mudou, por quê e como conferir.

## Etiquetas

| Etiqueta | Quer dizer |
|---|---|
| `bug` | Algo não funciona como deveria |
| `proposta` | Funcionalidade ou mudança de comportamento |
| `documentação` | Só documento |
| `dívida` | Melhoria interna, sem mudança para quem usa (arquivo grande, código sem uso) |
| `triagem` | Ainda não foi lida por quem mantém |
| `aceita` | A proposta vai para o mapa |
| `boa primeira issue` | Pequena e bem explicada, boa para começar |
| `ajuda bem-vinda` | Quem mantém não vai pegar tão cedo |
| `dependências` | Atualização de dependência |

## Lançamentos

As versões seguem o [SemVer](https://semver.org/lang/pt-BR/), e o que muda em cada uma fica no [`CHANGELOG.md`](CHANGELOG.md). Como se lança uma versão está em [`docs/lancamentos.md`](docs/lancamentos.md).

## Licença

O Dual-Track é distribuído sob a [licença MIT](LICENSE). Ao enviar uma contribuição, você concorda que ela seja distribuída sob a mesma licença.
