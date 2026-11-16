# scripts · o servidor de voz local

`voxcpm_tts_server.py` gera a voz da narradora no Mac (VoxCPM2 8-bit no MLX, ambiente `~/.venvs/mlx-audio`), na porta 5219. O app sobe o servidor ao abrir, se a porta estiver livre, e o encerra ao sair.

| Rota | O que faz |
|---|---|
| `GET /status` | Modelo pronto, o que está gerando e quantas falas da pauta já estão no cache |
| `GET /ref-audio` | A amostra de referência da voz |
| `POST /tts` | `{"text": "..."}` (até 1.200 caracteres), devolve o WAV, do cache se já existir |
| `POST /prewarm` | `{"texts": [...]}`, gera em segundo plano as falas que ainda não estão no cache |

`tts_texto.py` tem o que não depende do modelo e por isso é testável sem MLX: a leitura de números e códigos (história 31.2, cartão C93, RNF-30a) e as origens que podem pedir fala. Teste com `python3 scripts/test_tts_texto.py`.

## Regras

- Só o próprio app pede fala. Origem fora da lista ou Host que não seja `127.0.0.1:5219`/`localhost:5219` (proteção contra DNS rebinding) recebem 403, e POST precisa de `Content-Type: application/json`.
- O cache fica em `.cache/tts/` (fora do git e fora do pacote do app).
- A pauta muda com a onda. Nenhum texto de onda fica fixo aqui.
