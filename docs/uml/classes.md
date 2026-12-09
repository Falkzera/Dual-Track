> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026; a 0.4, com o C58, revisada pelo agente revisor em 09/12/2026, a validar pelo dono · **Versão:** 0.4 · **Data:** 09/12/2026 · **Origem:** os casos de uso UC01 a UC11 e UC19 a UC23 (em validação), `src-tauri/src/models.rs` e os tipos de `src-tauri/src/*.rs`, `src/lib/**/*.ts` e `src/services/tauriBridge.ts`, na `main` (e301239)

# Diagrama de classes · Dual-Track Studio

O domínio do painel, na análise: os conceitos que o dono usa, com os atributos que o código lê e as operações que saem dos casos de uso. O Dual-Track não tem banco: cada classe é lida de um documento, do diário, do git ou dos arquivos do Claude Code, e o que fica guardado no aparelho está marcado. Passa de 12 classes, por isso vai em quatro módulos, em dois arquivos, ligados pelas classes que se repetem (Projeto, Worktree, Onda, História).

| Módulo | Classes principais | Onde |
|---|---|---|
| 1. Os requisitos | Projeto, Documento, Cartão, Onda, História, Cenário, Referência | aqui |
| 2. A entrega | Worktree, Diário, Passo, PullRequest, RegistroDoCenario, Tarefa, ArquivoMexido | aqui |
| 3. As sessões | Sessão, Agente, Workflow, Arrumação, Aviso | [classes-sessoes-e-terminal.md](classes-sessoes-e-terminal.md) |
| 4. O terminal e o aparelho | Terminal, ContextoDoAgente, LimiteDoAgente, LeituraRapida, Ajustes | [classes-sessoes-e-terminal.md](classes-sessoes-e-terminal.md) |

## 1. Os requisitos

Lidos do documento de produto, do de discovery, do mapa de histórias e dos ADRs da worktree lida (UC03, UC04, UC07 a UC11). Cada worktree tem a sua cópia dos documentos: 0 ou 1 produto, 0 ou 1 discovery, 0 ou 1 mapa e 0 ou mais ADRs. Sem git, a pasta do projeto faz o papel da worktree lida (UC01, 4a).

```mermaid
classDiagram
  direction TB
  class Projeto {
    -String nome
    -String raiz
    +abrir(String pasta)$ Projeto
    +diagnosticar() ItemDoDiagnostico[]
    +pedirOQueFalta() String
    +consultarQuadro() Frame[]
  }
  class Worktree
  class ItemDoDiagnostico {
    -String rotulo
    -bool ok
    -String detalhe
  }
  class Documento {
    <<abstract>>
    -String arquivo
    -String texto
    +acharReferencia(String id)$ Referencia[]
    +gravarSeNaoMudou(String novo) bool
  }
  class DocumentoDoProduto {
    -String visao
    -String paraQuem
  }
  class MapaDeHistorias {
    +consultarStoryMap() Cartao[]
    +criarCartao(Cartao novo) Cartao
  }
  class DocumentoDeDiscovery
  class Adr
  class Frame {
    -String titulo
    -FaseDoQuadro fase
    -String aviso
  }
  class ParteDoFrame {
    -String rotulo
    -int linha
    -boolean escrita
  }
  class Referencia {
    -String id
    -int linha
    -String trecho
    +irAFonte()
  }
  class Cartao {
    -String codigo
    -String oQueE
    -String atividade
    -String esforco
    -String valor
    -String amor
    -Confianca confianca
    +editar(Cartao novo)
    +apagar()
  }
  class Onda {
    -int numero
    -String titulo
    -String estado
    -int /esforco
    -int /valor
    -int /amor
    -String /confianca
    +validarPorLigacao() PontoDaPauta[]
  }
  class Historia {
    -String id
    -String titulo
    -Trilha trilha
    -String foraDoEscopo
  }
  class Cenario {
    -String nome
    -String dado
    -String quando
    -String entao
  }
  class PontoDaPauta {
    -EstadoDoPonto estado
    -String falaDoDono
  }
  class LimiteDoAgente
  Projeto "1" --> "0..*" Worktree : tem
  Worktree "1" --> "0..*" Documento : lê
  Projeto ..> ItemDoDiagnostico : diagnostica
  Projeto ..> Frame : desenha
  Frame "1" *-- "1..*" ParteDoFrame : procura
  ParteDoFrame "0..*" --> "0..1" Documento : está em
  Documento <|-- DocumentoDoProduto
  Documento <|-- DocumentoDeDiscovery
  Documento <|-- MapaDeHistorias
  Documento <|-- Adr
  Documento "1" *-- "0..*" Referencia : define
  MapaDeHistorias "1" *-- "0..*" Cartao : revisa
  MapaDeHistorias "1" *-- "0..*" Onda : sequencia
  Onda "0..1" o-- "0..*" Cartao : reúne
  Onda "1" -- "0..*" Historia : tem
  Historia "0..*" --> "1" Cartao : detalha
  Historia "1" *-- "0..*" Cenario : aceita por
  Cartao "0..*" --> "0..*" Referencia : origem
  PontoDaPauta "0..*" --> "0..1" Historia : valida
  PontoDaPauta "0..*" --> "0..*" LimiteDoAgente : valida
```

## 2. A entrega

Lida do git e do diário que o workflow grava (UC02, UC19 a UC23).

```mermaid
classDiagram
  direction TB
  class Projeto {
    +escolherWorktree(String caminho) Worktree
    +acompanharKanban() Historia[]
  }
  class Worktree {
    -String caminho
    -String nome
    -String branch
    -String head
    +lerOnda() Onda
    +lerCodigo(String caminho, String modo) String
    +acompanharTestes() ExecucaoDeTeste[]
  }
  class ExecucaoDeTeste {
    -String comando
    -EstadoDaExecucao estado
    -String resumo
    -String origem
  }
  class Diario {
    -String pasta
  }
  class Passo {
    -String nome
    -int fase
    -String papel
    -String inicioSha
    -bool terminado
    -String shaDepois
    -bool verde
    -bool /emAndamento
  }
  class PullRequest {
    -int numero
    -String url
    -bool naMain
  }
  class Onda
  class Historia {
    -ColunaDoKanban /coluna
    +conferir()
  }
  class Cenario {
    -EstadoDoCenario /estado
  }
  class RegistroDoCenario {
    -EstadoNoDiario estado
    -String motivo
    -String testes
  }
  class Tarefa {
    -String titulo
    -String camada
    -bool marcada
  }
  class ArquivoMexido {
    -String caminho
    -String estadoNoGit
    -int linhas
    -int /segundosAtras
  }
  class ArquivoEmComum {
    -String caminho
    -bool conflitoCerto
  }
  Projeto "1" --> "0..*" Worktree : tem
  Worktree "1" --> "0..*" ExecucaoDeTeste : roda
  Worktree "1" *-- "0..*" Diario : guarda
  Diario "0..*" --> "1" Onda : registra
  Diario "1" *-- "0..*" Passo : contém
  Diario "1" --> "0..1" PullRequest : fecha com
  Passo "0..*" --> "0..1" Historia : é de
  Passo "1" *-- "0..*" RegistroDoCenario : registra
  RegistroDoCenario "0..*" --> "0..1" Cenario : sobre
  Historia "1" *-- "0..*" Cenario : aceita por
  Historia "1" *-- "0..*" Tarefa : tem
  Tarefa "0..*" --> "0..*" ArquivoMexido : mexe
  Historia "0..*" --> "0..*" ArquivoMexido : mexeu
  Worktree "1" --> "0..*" ArquivoMexido : mudou
  Worktree "2..*" <-- "0..*" ArquivoEmComum : mudado em
```

O passo de onda (`final` e `fechamento`) não é de nenhuma história e não tem fase nem papel, e é o `fechamento` que traz o PR. Só o passo de teste (fase 1) registra cenários. O estado do cenário se deriva assim: na história sem nenhum registro, os cenários do mapa ficam pendentes, e o cenário sem registro numa história que já tem registros não aparece (R12); `sem-teste`, conferir na mão; com a suíte verde no último passo de construção ou de conserto, passou; `vermelho`, falhou; `verde` ou `ja-passa`, passou; e o estado que o painel não conhece, pendente (`telemetry.rs`).

## As enumerações

```mermaid
classDiagram
  direction TB
  class Confianca {
    <<enumeration>>
    VERDE
    AMARELA
    VERMELHA
    SEM_CONFIANCA
  }
  class Trilha {
    <<enumeration>>
    LEVE
    CRITICA
  }
  class FaseDoQuadro {
    <<enumeration>>
    DESCOBRIR
    DEFINIR
    DESENVOLVER
    ENTREGAR
  }
  class EstadoDoPonto {
    <<enumeration>>
    PENDENTE
    VALIDADO
    PRECISA_MUDAR
  }
  class ColunaDoKanban {
    <<enumeration>>
    FILA
    TESTE
    CONSTRUCAO
    REVISAO_E_CONSERTO
    VALIDACAO_HUMANA
    FEITA
  }
  class EstadoDoCenario {
    <<enumeration>>
    PASSOU
    FALHOU
    PENDENTE
    CONFERIR_NA_MAO
  }
  class EstadoNoDiario {
    <<enumeration>>
    VERMELHO
    VERDE
    JA_PASSA
    SEM_TESTE
  }
  class EstadoDaExecucao {
    <<enumeration>>
    NA_FILA
    RODANDO
    PASSOU
    FALHOU
    DESCONHECIDO
  }
```

## De onde saiu cada classe

| Classe | Casos de uso | Operações (o verbo do caso) | No código |
|---|---|---|---|
| Projeto | UC01 a UC04, UC07, UC12, UC19 | `abrir`, `escolherWorktree`, `diagnosticar`, `pedirOQueFalta`, `consultarQuadro`, `acompanharSessoes`, `acompanharKanban` | `projeto.rs` (`Projeto`, guardado em `projetos.json` no app) |
| ItemDoDiagnostico | UC03 | | `lib/diagnostico.ts` |
| Documento, DocumentoDoProduto, DocumentoDeDiscovery, MapaDeHistorias, Adr | UC07 a UC10, UC16 | `acharReferencia` (sobre todos os documentos), `gravarSeNaoMudou`, `consultarStoryMap`, `criarCartao` | `lib/requisitos/markdown.ts` (`Doc`), `services/documentos.ts`, `lib/requisitos/referencias.ts` |
| Frame, FaseDoQuadro, ParteDoFrame | UC03, UC07 | | `lib/requisitos/quadro.ts` (`Frame`, `PostIt`, `Fase`, `ParteDoFrame`, em que `escrita` é a parte achada com algo lido), `gruposDoQuadro.ts` (os post-its), `diamante.ts` (`andamentoDasFases`); a parte segue a RN-24 |
| Referencia | UC07, UC09, UC10 | `irAFonte` | `lib/requisitos/referencias.ts` (`Definicao`) |
| Cartao, Confianca | UC08, UC09 | `editar`, `apagar` | `lib/requisitos/quadro.ts` (`CartaoRevisado`), `gruposDoQuadro.ts` (`corDaConfianca`), `cartao.ts` |
| Onda | UC09, UC11, UC19, UC23 | `validarPorLigacao`; os derivados vêm de `contaDaOnda` | `cartao.ts` (`ContaDaOnda`), `story_map.rs` (`OndaDoMapa`) |
| Historia, Trilha | UC09, UC19, UC20 | `conferir` | `story_map.rs` (`HistoriaDoMapa`), `models.rs` (`LiveStoryTelemetry`), `cartao.ts` (`HistoriaDoCartao`) |
| Cenario | UC09, UC20 | | `story_map.rs` (`CenarioDoMapa`), `models.rs` (`LiveParsedScenario`) |
| PontoDaPauta, EstadoDoPonto | UC11 | | `lib/voz/pauta.ts` (`VoiceValidationItem`; o primeiro ponto é o dos limites do agente) |
| Worktree | UC02, UC21 a UC23 | `lerOnda`, `lerCodigo`, `acompanharTestes` | `git.rs` (`WorktreeGit`), `models.rs` (`WorktreeEntry`, `LiveWorktreeSnapshot`) |
| Diario, Passo | UC19, UC23 | | `diary.rs` (`Diario`, `Passo`, `partes_do_passo`, `historia_verde`, `fim_da_historia`) |
| PullRequest | UC19, UC23 | | `diary.rs` (o PR do fechamento), `models.rs` (`pr_url`, `pr_merged`) |
| RegistroDoCenario, EstadoNoDiario, EstadoDoCenario | UC20, UC23 | | `diary.rs` (`CenarioDoDiario`), `telemetry.rs` (a tradução para a tela) |
| Tarefa | UC20 | | `models.rs` (`LiveParsedTask`) |
| ArquivoMexido | UC20, UC22 | | `models.rs` (`LiveModifiedFileEntry`), `worktree_files.rs` |
| ArquivoEmComum | UC12, UC19 | | `models.rs` (`ArquivoEmComum`), `conflitos.rs` |
| ExecucaoDeTeste, EstadoDaExecucao | UC21 | | `models.rs` (`TestQueueRunItem`, `TestExecutionSubItem`); a origem é um passo do diário ou o scratchpad, por isso é texto |
| ColunaDoKanban | UC19, UC23 | | `models.rs` (`kanban_column`), `lib/telemetria.ts` |

**Fora do domínio**, porque são infraestrutura ou tela: o estado guardado dos projetos (`projetos.json`), a trava de cada terminal, o estado da vigia (`Vista`, `Avisos`), o jornal do workflow com o ponto em que a leitura parou (`Jornal`), o registro cru das sessões (`Registro`), os caches dos arquivos, as partições e a variante do Dracula guardadas na tela, a marca do tutorial visto, o processo do servidor de voz, as máquinas e os contêineres do OrbStack (dado do ator OrbStack) e os tipos sem uso desde que a aba Escopo saiu (`WaveFeatureInput`, `WaveValidationResult`, `InterviewBiasLintResult`).

## Pontos a validar

- **A história aponta para exatamente 1 cartão** no método, e o código diverge: o Rust (`story_map.rs`) aceita a história sem o `(Cxx)` e não reconhece `(C07, C08)`, e o TypeScript (`cartao.ts`) aceita os dois cartões. Está no R7 da [lista de reavaliação](README.md).
- **A história tem 0 ou mais cenários** no código. A Definition of Ready (C36, da onda 11) vai exigir pelo menos 1 para a história ir a um agente.
- **O cartão sem onda** (os "depois" do mapa) é o motivo da agregação `0..1` entre Onda e Cartão: o cartão vive sem a onda e muda de onda.
- **Os nomes do código** estão metade em inglês (`LiveStoryTelemetry`, `LiveParsedScenario`, `TestQueueRunItem`, `WorktreeEntry`) e metade em português (`SessaoAoVivo`, `CenarioDoDiario`). O método pede os nomes do domínio, na língua de quem usa. Está na lista de reavaliação do [README](README.md).
- **O ponto da pauta** valida uma história **ou** os limites do agente (`lib/voz/pauta.ts`), mas a tela ainda não passa os limites à pauta (R18).
- **O cenário tem três tipos no código** (`CenarioDoMapa`, `CenarioDoDiario` e `LiveParsedScenario`). No domínio é um Cenário, com o RegistroDoCenario que o diário grava.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada dos casos de uso e do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor, 9 ajustes: os documentos lidos da worktree, o passo de onda sem história, o registro do cenário com o valor do diário e a regra da derivação, o ponto da pauta dos limites, o ADR, as enumerações que eram texto, os atributos que repetiam uma ligação e os diagramas redesenhados para nenhuma linha passar por cima de outra caixa |
| 0.3 | 07/12/2026 | Segunda rodada do agente revisor, 1 ajuste: a derivação do cenário sem registro, e a nota do ponto da pauta |
| 0.4 | 09/12/2026 | Onda 18 (H18.2, C58): a ParteDoFrame, que o frame procura num documento (RN-24), e o DocumentoDeDiscovery; pela revisão do agente revisor, o discovery na seção 1, o bloco da classe, o UC03 e o `escrita` na tabela |
