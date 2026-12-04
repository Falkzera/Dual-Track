# scripts · o servidor de voz local

`voxcpm_tts_server.py` gera a voz da narradora no Mac (VoxCPM2 8-bit no MLX, ambiente `~/.venvs/mlx-audio`), na porta 5219. O app sobe o servidor ao abrir, se a porta estiver livre, e o encerra ao sair.

A voz é clonada de uma amostra de referência que fica fora do repositório, em dois arquivos com o mesmo nome: `<caminho>.wav` (uns 10 a 20 s de fala limpa) e `<caminho>.txt` (o que se fala no áudio). O caminho vem de `DUAL_TRACK_VOZ` (sem a extensão) ou, sem ela, é `~/.config/dual-track/voz/narradora`. Sem os dois arquivos, o servidor sai com a mensagem do que falta, e o app segue sem voz. A mensagem só aparece rodando o servidor à mão (`~/.venvs/mlx-audio/bin/python scripts/voxcpm_tts_server.py`), porque o app descarta a saída dele.

O app acha o script pelo caminho do código no momento da compilação (`CARGO_MANIFEST_DIR` em `src-tauri/src/lib.rs`), então a voz só sobe rodando a partir do código. Levar o script dentro do app lançado está nas dívidas do roteiro.

| Rota | O que faz |
|---|---|
| `GET /status` | Modelo pronto, o que está gerando e quantas falas da pauta já estão no cache |
| `GET /ref-audio` | A amostra de referência da voz |
| `POST /tts` | `{"text": "..."}` (até 1.200 caracteres), devolve o WAV, do cache se já existir |
| `POST /prewarm` | `{"texts": [...]}`, gera em segundo plano as falas que ainda não estão no cache |

`tts_texto.py` tem o que não depende do modelo e por isso é testável sem MLX: a leitura de números e códigos (história 31.2, cartão C93, RNF-30a), as origens que podem pedir fala e o caminho da voz de referência. Teste com `python3 scripts/test_tts_texto.py`.

## Regras

- Só o próprio app pede fala. Origem fora da lista ou Host que não seja `127.0.0.1:5219`/`localhost:5219` (proteção contra DNS rebinding) recebem 403, e POST precisa de `Content-Type: application/json`.
- O cache fica em `.cache/tts/` (fora do git e fora do pacote do app).
- A pauta muda com a onda. Nenhum texto de onda fica fixo aqui.
