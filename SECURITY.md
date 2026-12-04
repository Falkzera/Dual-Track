# Segurança

## Como relatar uma vulnerabilidade

Não abra issue pública. Use o formulário privado do GitHub, em **Security → Report a vulnerability** (<https://github.com/Falkzera/Dual-Track/security/advisories/new>). Só quem mantém o projeto vê o relato, e a conversa sobre o conserto acontece ali, até a correção sair.

Ajuda muito mandar:

- o que um atacante consegue fazer e em que condição (um documento de projeto aberto no painel, uma página no navegador, outro processo na máquina);
- os passos para reproduzir, com a versão ou o commit;
- se já há uma correção em mente.

O projeto é mantido por uma pessoa. A meta é responder em até uma semana, combinar o prazo do conserto e dar o crédito no lançamento a quem relatou, se a pessoa quiser.

## Versões com suporte

Enquanto o Dual-Track estiver na versão 0.x, só a última versão lançada e a `main` recebem correção de segurança.

## O que é sensível neste app

O Dual-Track roda na máquina de quem usa e lê os arquivos de outros projetos. Os pontos que mais importam:

- **O projeto observado só é lido.** A única escrita é a edição de cartão que a pessoa salva na tela, no mapa de histórias. Hoje essa restrição mora na tela: o comando do Rust que grava (`files::escrever_markdown`) aceita qualquer `.md` dentro da pasta aberta, e restringir isso no Rust está nas dívidas do roteiro. Um caminho que leve o app a gravar outro arquivo, ou a gravar sem a pessoa salvar, é falha.
- **A leitura rápida** (`src-tauri/src/readonly_terminal.rs`) só aceita comandos de leitura. Um comando que ela deixe passar e que escreva, apague ou execute outra coisa é falha.
- **O terminal integrado** é um shell de verdade. Texto vindo de um documento de projeto nunca pode virar comando sem a pessoa apertar Enter.
- **Os arquivos do Claude Code** são lidos para mostrar as sessões. Os `*.key` da pasta `sessions/` são credenciais e nunca são abertos.
- **O servidor de voz** (`scripts/voxcpm_tts_server.py`, porta 5219) só atende o próprio app, pela origem e pelo Host.

Os dois pontos conhecidos e ainda abertos estão nas dívidas do `docs/roteiro-de-evolucao.md`: a gravação restrita só pela tela e a janela com `"csp": null` no `tauri.conf.json`.
