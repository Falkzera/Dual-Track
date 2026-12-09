# CLAUDE.md · Dual-Track Studio

Aplicativo de desktop (Tauri v2: Rust em `src-tauri/`, React 19 com TypeScript e Tailwind 4 em `src/`) que acompanha o desenvolvimento feito com agentes num outro repositório. O que ele é e como roda está no README. Para quem ele é e por quê está em `docs/produto.md`, e o que vem a seguir, em cartões e ondas, está em `docs/mapa-de-historias.md`, no mesmo formato que o painel recomenda aos outros projetos (abrir este repositório no próprio app mostra o diagnóstico, o quadro e o story map dele). As ideias ainda sem cartão e as dívidas ficam em `docs/roteiro-de-evolucao.md`.

O repositório é público, sob a licença MIT. Como alguém de fora contribui (issue, branch, PR, o backlog) está no `CONTRIBUTING.md`, e como se lança uma versão, no `docs/lancamentos.md`.

## Comandos

```bash
pnpm test                          # Vitest (src/lib)
npx tsc --noEmit                   # tipos
cd src-tauri && cargo test         # Rust, inclusive um PTY de verdade
python3 scripts/test_tts_texto.py  # o texto da narradora e as origens aceitas
pnpm build
```

Antes de dizer que terminou, os quatro primeiros passam. O CI (`.github/workflows/ci.yml`) roda os cinco em todo PR, no runner do GitHub, e o check `verificar` é obrigatório para o merge na main, que só aceita PR com squash. Runner auto-hospedado não entra aqui: num repositório público, o PR de um fork rodaria código na máquina de quem mantém.

## Regras deste repositório

1. **Nada fixo de uma onda, de uma história ou de uma pasta.** A onda vem do diário (`coverage/onda-<N>/`), as histórias vêm do mapa e os arquivos vêm do git. Dado de exemplo da Onda 30 só existe no modo navegador e nos testes.
2. **O painel só lê o repositório observado, com uma exceção.** Git sempre com `--no-optional-locks`. A aba de leitura rápida passa por `readonly_terminal::validar_comando_somente_leitura`, e qualquer leitura nova que ela aceitar ganha um teste dos dois lados (o que passa e o que é barrado). A exceção são os documentos de acompanhamento que o próprio painel lê (o mapa de histórias, o produto e as perguntas ao dono do quadro de construção): ele grava neles só quando a pessoa salva uma edição na tela (mudar, criar ou apagar um cartão, ou responder uma pergunta), só as linhas que a edição muda e só se o arquivo não mudou desde a leitura. Nas perguntas, que os agentes escrevem o tempo todo, a trava é a pergunta respondida, e não o arquivo inteiro. Código, nunca. O resto se escreve só pelo terminal integrado, que é da pessoa.
3. **Todo comando do Tauri que toca disco, git ou processo é `#[tauri::command(async)]`.** Sem isso ele roda na thread principal e congela a janela.
4. **Polling nunca empilha.** Toda leitura periódica na tela tem a guarda de "já estou lendo".
5. **A tela não inventa estado.** Cenário aprovado é o que o diário diz que passou. O que não se sabe aparece como pendente, desconhecido ou "conferir na mão", nunca como verde.
6. **Todo bug consertado ganha um teste** que falha antes do conserto, pelo motivo do bug, e passa depois.
7. **Nenhum arquivo passa de 400 linhas.** Os que ainda passam estão nas dívidas do roteiro.
8. **Textos de tela em português do Brasil.**
9. **Nada da máquina de quem desenvolve.** Caminho com nome de usuário, e-mail, nome de projeto pessoal e dado real ficam fora do código, dos testes e dos documentos. O único e-mail do repositório é o contato do código de conduta. Teste usa `/Users/voce/...` ou `/p/projeto`, e o que é de cada máquina (a voz de referência, por exemplo) vem de variável de ambiente ou da pasta de configuração.

## Onde está cada coisa

- `src-tauri/src/agent.md`: os módulos do backend.
- `src/agent.md`: a interface, os módulos puros de `src/lib` e os componentes.
- `scripts/agent.md`: o servidor de voz local.
- `docs/uml/`: os casos de uso, as classes e os objetos do próprio Dual-Track, tirados do código e ainda em validação, com a lista do que o código e os documentos dizem diferente.
