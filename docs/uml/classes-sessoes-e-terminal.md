> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.3 · **Data:** 07/12/2026 · **Origem:** os casos de uso UC06 e UC12 a UC18 (em validação), `src-tauri/src/models.rs` e os tipos de `src-tauri/src/*.rs`, `src/lib/**/*.ts` e `src/services/tauriBridge.ts`, na `main` (e301239)

# Diagrama de classes · As sessões e o terminal

Os módulos 3 e 4 do domínio, que continuam o [classes.md](classes.md): as sessões do Claude Code que o painel acompanha, e o que o dono usa na gaveta de baixo e guarda no aparelho. Worktree, História e DocumentoDoProduto vêm de lá e aparecem aqui só com o nome.

## 3. As sessões

Lidas do registro e das conversas que o Claude Code grava (UC12 a UC15).

```mermaid
classDiagram
  direction LR
  class Projeto {
    +acompanharSessoes() Sessao[]
  }
  class Worktree
  class Sessao {
    -String id
    -String pasta
    -String titulo
    -String ultimoPedido
    -String ultimaFala
    -EstadoDaSessao estado
    -int segundosNoEstado
    -String esperandoPor
    -bool /quieta
    +arrumar(String nome, CorDaSessao cor, String grupo)
    +retomar() String
    +avisar() Aviso
  }
  class Arrumacao {
    -String nome
    -CorDaSessao cor
    -String grupo
  }
  class Aviso {
    -TipoDeAviso tipo
    -String motivo
  }
  class Agente {
    <<abstract>>
    -String id
    -String rotulo
    -bool rodando
    -int /segundosAtras
  }
  class Subagente {
    -String tipo
    -int profundidade
    -bool emSegundoPlano
  }
  class Workflow {
    -String id
    -String fase
    -int feitos
    -int falhos
  }
  class AgenteDeWorkflow {
    -String fase
  }
  class Acao {
    -String ferramenta
    -String alvo
    -bool rodando
  }
  class ArquivoDaSessao {
    -String caminho
    -bool dentroDaWorktree
  }
  Projeto "1" --> "0..*" Sessao : acompanha
  Sessao "0..*" --> "1" Worktree : roda em
  Sessao "1" -- "0..1" Arrumacao : arrumada como
  Sessao "1" --> "0..*" Aviso : gera
  Sessao "1" *-- "0..*" Subagente : lança
  Sessao "1" *-- "0..*" Workflow : lança
  Workflow "1" *-- "0..*" AgenteDeWorkflow : roda
  Agente <|-- Subagente
  Agente <|-- AgenteDeWorkflow
  AgenteDeWorkflow "0..*" --> "1" Worktree : trabalha em
  Sessao "0..1" *-- "0..*" Acao : fez
  AgenteDeWorkflow "0..1" *-- "0..*" Acao : fez
  Subagente "1" --> "0..1" Acao : passo atual
  Sessao "0..1" *-- "0..*" ArquivoDaSessao : escreveu
  AgenteDeWorkflow "0..1" *-- "0..*" ArquivoDaSessao : escreveu
```

As regras que o diagrama não desenha:
- **A ação e o arquivo escrito** são da sessão **ou** do agente de workflow, nunca dos dois. Do subagente só se lê o passo atual, que não pertence a nenhum dos dois.
- **A sessão quieta** (`/quieta`) não está trabalhando, não tem agente rodando e está há mais de 1 h (`segundosNoEstado`) no mesmo estado (RN-07).
- **`retomar()`** só vale para a sessão com o estado ENCERRADA (UC14).
- A tela mostra até 25 ações e 40 arquivos da sessão, e até 12 subagentes, mas o domínio não tem esse corte (UC12).

## 4. O terminal e o aparelho

O que o dono usa na gaveta de baixo e guarda no aparelho (UC06, UC16 a UC18).

```mermaid
classDiagram
  direction TB
  class Worktree
  class Historia
  class DocumentoDoProduto
  class Terminal {
    -int id
    +conversarComOAgente(AgenteDeIA agente)
    +colar(String texto)
  }
  class ContextoDoAgente {
    -String visao
    -String paraQuem
    -String oportunidade
    -String gherkin
    +gravar() String
  }
  class LimiteDoAgente {
    -String regra
    -String termosQueBloqueia
    +acrescentar(String regra)$ LimiteDoAgente
    +remover()
    +bloqueia(String comando) bool
  }
  class LeituraRapida {
    +rodar(String comando) SaidaDoComando
  }
  class SaidaDoComando {
    -String saida
    -String erro
    -int codigo
  }
  class Ajustes {
    -Tema tema
    -bool avisar
    -bool som
    +ajustar(Tema tema, bool avisar, bool som)
  }
  Terminal "0..*" --> "1" Worktree : aberto em
  Terminal ..> ContextoDoAgente : abre o agente com
  Terminal ..> Ajustes : usa o tema
  ContextoDoAgente "0..*" --> "0..1" Historia : da história
  ContextoDoAgente ..> DocumentoDoProduto : lê a visão
  ContextoDoAgente "0..*" --> "0..*" LimiteDoAgente : leva
  LeituraRapida ..> LimiteDoAgente : confere
  LeituraRapida "0..*" --> "1" Worktree : lê
  LeituraRapida ..> SaidaDoComando : devolve
```

## As enumerações

```mermaid
classDiagram
  direction TB
  class EstadoDaSessao {
    <<enumeration>>
    TRABALHANDO
    ESPERANDO_VOCE
    PARADA
    DESCONHECIDO
    ENCERRADA
  }
  class TipoDeAviso {
    <<enumeration>>
    ESPERANDO
    TERMINOU
  }
  class CorDaSessao {
    <<enumeration>>
    ANIL
    AZUL
    VIOLETA
    ROSA
    LARANJA
    CINZA
  }
  class AgenteDeIA {
    <<enumeration>>
    CLAUDE_CODE
    CODEX
    ANTIGRAVITY
  }
  class Tema {
    <<enumeration>>
    CLARO
    ESCURO
    SISTEMA
  }
```

## De onde saiu cada classe

| Classe | Casos de uso | Operações (o verbo do caso) | No código |
|---|---|---|---|
| Sessao, EstadoDaSessao | UC12 a UC15 | `arrumar`, `retomar`, `avisar` | `models.rs` (`SessaoAoVivo`, `SessaoEncerrada`), `sessoes.rs`, `encerradas.rs` |
| Arrumacao, CorDaSessao | UC13 | | `lib/sessoesArrumadas.ts` (`CORES_DA_SESSAO`), guardada no aparelho |
| Aviso, TipoDeAviso | UC15 | | `avisos.rs` (`Aviso`, `Tipo`) |
| Agente, Subagente, Workflow, AgenteDeWorkflow | UC12 | | `models.rs` (`SubagenteAoVivo`, `WorkflowAoVivo`, `AgenteAoVivo`), `lib/arvoreDaSessao.ts` (`NoDoAgente`), `lib/sessoes.ts` (`sessaoQuieta`) |
| Acao, ArquivoDaSessao | UC12 | | `models.rs` (`AcaoDaSessao`, `ArquivoDaSessao`) |
| Terminal, AgenteDeIA | UC04, UC11, UC14, UC16 | `conversarComOAgente`, `colar` | `pty.rs` (`Terminais`), `components/TerminalIntegrado.tsx` |
| ContextoDoAgente | UC16 | `gravar` | `rules.rs` (`compile_context_and_check_guardrails`), `pty.rs` (`gravar_contexto`) |
| LimiteDoAgente | UC16 a UC18 | `acrescentar`, `remover`, `bloqueia` | `rules.rs` (`termos_que_a_regra_bloqueia`), `useNaoFaz.ts`, guardado no aparelho |
| LeituraRapida, SaidaDoComando | UC17 | `rodar` | `readonly_terminal.rs` (`SaidaDoComando`), `models.rs` (`TerminalCommandResponse`) |
| Ajustes, Tema | UC06, UC15, UC16 | `ajustar` | `lib/aparencia.ts` (`Ajustes`), guardado no aparelho; o terminal usa as cores do tema |

## Pontos a validar

- **A sessão é uma classe só**, com o estado ENCERRADA, e não uma mãe com duas filhas. Uma sessão aberta vira encerrada com o tempo, e o "é um" que muda com o tempo é campo, não herança. O código tem dois tipos (`SessaoAoVivo` e `SessaoEncerrada`) porque eles vêm de duas leituras diferentes, e isso pode ficar como está.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada dos casos de uso e do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor, 4 ajustes: a ação e o arquivo escrito da sessão ou do agente de workflow, sem os limites da tela, as operações do UC18, e a base do `/quieta`, a regra do `retomar` e a cor como enumeração |
| 0.3 | 07/12/2026 | Segunda rodada do agente revisor, aprovado; a nota da ação do subagente |
