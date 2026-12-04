# Como se lança uma versão

Para quem mantém o Dual-Track. Quem contribui não precisa fazer nada disso, só escrever o título do PR no formato do Conventional Commits.

## A versão

O número segue o [SemVer](https://semver.org/lang/pt-BR/). Enquanto o Dual-Track estiver na 0.x, a segunda casa sobe com funcionalidade nova ou com mudança que quebra algo de quem usa, e a terceira sobe com correção. A 1.0 chega quando o formato dos documentos que o painel lê (o produto, o mapa e o diário) estiver estável.

O número mora em três arquivos, e o workflow de lançamento recusa a tag que não bate com os três.

- `package.json`
- `src-tauri/Cargo.toml` (e o `src-tauri/Cargo.lock`, que o `cargo` atualiza)
- `src-tauri/tauri.conf.json`

## O passo a passo

1. A auditoria rápida de segurança, que a letra D do rigor pede antes de cada lançamento (`docs/produto.md`, seção O rigor). O achado explorável é consertado antes, e o resto vira issue.
2. A partir da `main` atualizada, um branch `chore/lancar-vX.Y.Z`.
3. O número novo nos três arquivos, e o lockfile do Rust atualizado.

   ```bash
   cd src-tauri && cargo update --workspace && cd ..
   ```

4. No `CHANGELOG.md`, a seção "Não lançado" vira `[X.Y.Z] - AAAA-MM-DD`, e uma seção "Não lançado" vazia volta para o topo. Os PRs desde a última versão estão em `gh pr list --state merged --search "merged:>AAAA-MM-DD"`.
5. PR `chore: lançar a vX.Y.Z`, com o CI verde, e merge por squash.
6. A tag no commit do merge.

   ```bash
   git checkout main && git pull
   git tag -a vX.Y.Z -m "vX.Y.Z"
   git push origin vX.Y.Z
   ```

7. O workflow **Lançamento** compila o app universal do macOS e abre o rascunho do lançamento, com o `.dmg` e as notas geradas dos PRs, agrupadas pela etiqueta de cada um (`.github/release.yml`).
8. Conferir o rascunho (as notas, o `.dmg` abrindo num Mac) e publicar.

Para testar a compilação sem lançar nada, o workflow roda à mão em Actions → Lançamento → Run workflow, e o `.dmg` fica como artefato do job por 7 dias.

## Correção urgente

Um branch `fix/...` a partir da `main`, com o teste que reproduz o bug, PR e merge como qualquer outro. Depois, uma versão que só sobe a terceira casa, pelos mesmos passos.

## As configurações do repositório

O que os arquivos de contribuição supõem e que mora nas configurações do GitHub, e não no código. Vale conferir depois de mexer nelas, e num fork que queira o mesmo fluxo.

- A `main` protegida, com PR obrigatório, o check `verificar`, as conversas resolvidas, sem force push e valendo para quem administra. Merge só por squash, com o branch apagado depois.
- As etiquetas da tabela do `CONTRIBUTING.md`. O modelo de issue e o Dependabot só aplicam etiqueta que existe.
- As Discussões ligadas, porque o modelo de issue manda as dúvidas para lá.
- O relato privado de vulnerabilidade, os alertas e as correções do Dependabot e a varredura de segredos com o bloqueio no push.
- A aprovação do CI para todo PR de quem é de fora, em Settings, Actions, Fork pull request workflows.

## O app sem assinatura

O app não é assinado nem notarizado pela Apple, porque isso pede uma conta paga de desenvolvedor. O macOS bloqueia a primeira abertura de um app baixado assim, e o README explica o `xattr` que libera. Assinar e notarizar no workflow é o passo seguinte, quando houver a conta.
