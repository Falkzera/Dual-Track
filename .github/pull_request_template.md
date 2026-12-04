## O que muda e por quê

<!-- O título do PR vira o commit na main, no formato do Conventional Commits: "feat: abrir o cartão pelo teclado". -->

## Issue ou cartão

<!-- Fecha #N, ou o cartão Cxx e a história do docs/mapa-de-historias.md. -->

## Como conferir

<!-- Os passos para ver funcionando no app, e o que muda na tela. -->

## Checklist

- [ ] `pnpm test`, `npx tsc --noEmit`, `cargo test` (em `src-tauri`) e `python3 scripts/test_tts_texto.py` passam
- [ ] Bug consertado tem um teste que falha sem o conserto
- [ ] Nenhum arquivo passou de 400 linhas
- [ ] Textos de tela em português do Brasil
- [ ] O `agent.md` da pasta e os docs batem com o código, se mudou arquivo, regra ou decisão
- [ ] Sem segredo, caminho da minha máquina ou dado pessoal no diff
- [ ] Se usei IA, li e entendi todo o código que estou enviando
