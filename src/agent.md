# src · a interface

React 19 com TypeScript e Tailwind 4. A regra de negócio fica em `src/lib`, em funções puras com teste no Vitest. Os componentes só desenham e chamam.

| Onde | O que tem |
|---|---|
| `App.tsx` | Junta as partes: o estado compartilhado (pasta, modo do palco, história e arquivo escolhidos) e as ações entre elas |
| `components/painel/` | As partes do layout (`BarraDoTopo`, `LateralDaPasta`, `QuadroKanban`, `AbaEscopo`, `InspetorDaHistoria`, `PainelDireito`, `PaletaDeComandos`) e os hooks delas: as partições e os atalhos (`useParticoes`), a pasta lida (`usePastaLida`), a foto da worktree e o arquivo aberto (`useLeituraDaWorktree`) e o "não faz" (`useNaoFaz`) |
| `services/tauriBridge.ts` | Todas as chamadas ao Rust e os tipos que voltam. Fora do Tauri devolve vazio ou um erro claro, nunca um sucesso de mentira |
| `lib/telemetria.ts` | A foto da worktree vira os cartões do Kanban e as seis colunas, com a largura de cada uma |
| `lib/arquivos.ts` | O ponto colorido de cada arquivo mexido (novo, editando, salvo) |
| `lib/pastas.ts` | A pasta da primeira leitura (a guardada, menos quando ela não tem onda e outra worktree tem) e o aviso da onda andando noutra worktree do mesmo repositório |
| `lib/sessoes.ts` | O estado da sessão do Claude em palavras, o tempo curto, o verbo de cada ação, o agrupamento por projeto e a sessão em foco |
| `lib/sequenciador.ts` | As regras do sequenciador iguais às do Rust, para o modo navegador |
| `lib/diff.ts` | Quando uma linha ganha fundo de diff (só no diff e no commit) |
| `lib/voz/intencao.ts` | Aprovar, ajustar, detalhar ou pedir para repetir a resposta da ligação |
| `lib/voz/locutor.ts` | Uma fala por vez; parar não chama o callback da fala interrompida |
| `lib/voz/pauta.ts` | A pauta da ligação montada a partir das histórias |
| `lib/voz/reconhecedor.ts` | O reconhecimento de voz do WebKit |
| `components/voz/` | A ligação: o hook com a lógica, a pauta e o palco |
| `components/sessoes/` | A lista lateral das sessões abertas (um clique leva o painel para a pasta da sessão), o painel da aba Sessões e a leitura a cada 3 s |
| `components/TerminalIntegrado.tsx` | O PTY com xterm.js e os botões do Claude, do Codex e do `agy` |
| `components/GavetaInferior.tsx` | Terminal, leitura rápida e a pasta lida. Fica montada mesmo escondida, para o terminal não morrer |
| `components/OrbStackTestQueueView.tsx` | A fila de testes |
| `components/DraculaCodeViewer.tsx` | O visualizador de código |
| `data/` | Dados de exemplo da Onda 30, usados só no modo navegador |

## Regras

- Leitura periódica sempre com a guarda de "já estou lendo".
- Nada de estado verde sem fonte: status desconhecido aparece como desconhecido.
- Callback de áudio, microfone ou PTY confere se ainda vale (a fala atual, a ligação de pé, a tela montada) antes de agir.

## Decisões recentes

- 2026-11-13: o Kanban passou a vir da telemetria; a ligação passou a usar `lib/voz`; o terminal virou PTY.
- 2026-11-13: entraram as sessões do Claude (lista na lateral e aba Sessões); a lista de pastas no topo passou a vir agrupada por projeto e é renovada a cada 10 s.
