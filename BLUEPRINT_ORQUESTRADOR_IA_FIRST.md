# Blueprint Mestre: Orquestrador Local de Engenharia de Software IA-First (Dual-Track Agile)

> **Propósito deste Documento:** Servir como Especificação Técnica, Documento de Requisitos de Produto (PRD) e Guia de Arquitetura de Infraestrutura para construção no **Antigravity**.
>
> **Premissa Central:** *"Escrever código ficou barato. Saber o que construir, não. A IA não conserta um time; ela amplifica o que já existe nele."* (DORA / Engenharia de Requisitos Moderna).

## 1. Visão Geral e Manifesto do Produto

### 1.1. O Problema

O desenvolvimento assistido por Inteligência Artificial atingiu uma velocidade na qual agentes produzem código mais rápido do que qualquer humano consegue ler, revisar ou validar em um terminal (CLI). Porém, a indústria comete repetidamente o erro clássico da Engenharia de Software: **começar pelo segundo diamante** (receber um pedido superficial e pular direto para a geração de código).

Quando operamos apenas via CLI:

1. Perdemos a **rastreabilidade** entre a dor real do usuário e o código gerado.

2. Os agentes de IA sofrem de **alucinação de escopo**, inventando funcionalidades que não foram pedidas.

3. O desenvolvedor deixa de atuar como engenheiro e gestor para se tornar um mero observador de logs em tela preta.

4. Ignoram-se as fases onde nascem os erros mais caros do software: **Elicitação** e **Validação**.

### 1.2. A Solução (Visão do Produto)

Para engenheiros de software, líderes técnicos e gestores de produto cujo desafio é manter o controle arquitetural, de escopo e de qualidade na era da geração de código em massa, o **Orquestrador IA-First** é uma plataforma web *local-first* de Engenharia de Requisitos e Gestão Ágil Multi-Agente. (pode ser web local frist OU desktop!)

Diferente de CLIs autônomos ou quadros Kanban passivos (como Jira/Trello), nosso produto integra o **Duplo Diamante do Design Thinking**, a **Lean Inception** e a **Engenharia Extrema (XP/Kanban)** em um único fluxo executável, onde agentes autônomos trabalham em *git worktrees* isoladas sob governança visual, exibindo conversas de workflow, árvores de arquivos, schemas e diffs em tempo real.

### 1.3. Caso de Uso Âncora: Projeto "Desenvolvimento do Falcão Questões"

Ao longo desta especificação, o projeto **Falcão Questões** (plataforma inteligente de resolução de questões, classificação de provas e comentários gerados e validados para concursos, enem/vestibulares e OAB) é utilizado como exemplo concreto de fluxo de ponta a ponta.

## 2. Fundamentação Metodológica (Os Pilares do Sistema)

O software impõe boas práticas de engenharia por meio de sua arquitetura de dados. Nenhuma linha de código pode ser gerada por um agente sem atravessar os contratos abaixo:

| Pilar Metodológico | Referência Base | Aplicação Direta no Sistema | 
| ----- | ----- | ----- | 
| **Engenharia de Requisitos** | IEEE 610.12 / Sommerville / NaPiRE | Separação estrita entre **Necessidade** (linguagem do usuário), **Requisito de Usuário** e **Requisito de Sistema** (funcional e não funcional). | 
| **Duplo Diamante & Wicked Problems** | Design Council / Rittel & Webber / ISO 9241-210 | Bloqueio de arquitetura: o ambiente de Delivery (2º Diamante) só é destravado quando o espaço do problema (1º Diamante) possui evidências validadas. | 
| **Continuous Discovery** | Teresa Torres | Entrevistas focadas em episódios passados (nunca opiniões sobre o futuro) conectadas a uma **Árvore de Oportunidades** visual. Requisito sem galho na árvore é barrado como palpite. | 
| **Lean UX & Testes de Ideias** | Gothelf & Seiden / David Bland | Requisitos tratados como hipóteses e mapeados no **Mapa de Premissas** (Importância $\times$ Evidência). | 
| **Cocriação & Lean Inception** | Sanders & Stappers / Paulo Caroli | Brainwriting silencioso, limites de escopo (**É / Não é / Faz / Não faz**), Sequenciador de Ondas e Canvas MVP. | 
| **Story Mapping & BDD** | Jeff Patton / Bill Wake (INVEST) / Gherkin | O backlog nasce de um mapa bidimensional (jornada $\times$ ondas) com histórias INVEST e critérios em Gherkin (*Dado, Quando, Então*). | 
| **Agile, Kanban & XP** | Manifesto Ágil / Kent Beck | Fluxo puxado no Kanban com limites de WIP, estimativa em Story Points, **TDD obrigatório** (testes gerados a partir do Gherkin antes da implementação) e Pair Programming entre agentes. | 

## 3. Arquitetura Funcional: Os 3 Ambientes da Plataforma

Ao criar o projeto **"Desenvolvimento do Falcão Questões"** no servidor local, o gestor navega por três grandes ambientes interconectados que compõem as **18 seções do Documento de Discovery** mais o **Motor de Execução Ágil**.

### AMBIENTE 1: Primeiro Diamante — Espaço do Problema (Discovery)

*Objetivo: Entender o problema em profundidade (Descobrir) e escolher o problema certo (Definir).*

*Agentes Ativos: `Agente UX Researcher` e `Agente Product Manager`.*

#### 1.1. Kickoff, Contexto e Briefing (Seções 1 e 2)

* Formulário estruturado para registrar a hipótese inicial do cliente:

  * **Qual é o contexto?** (Ex: Estudantes de concursos perdem tempo filtrando questões desatualizadas).

  * **Quem sofre com o problema?** (Ex: Concurseiros intermediários e professores elaboradores de simulados).

  * **O que já foi tentado?** (Ex: Planilhas de controle de erros e PDFs estáticos, ou site de outros concorrentes).

  * **Que solução imaginam?** (Ex: Plataforma de questões com comentários estruturados).

* **Justificativa Metodológica:** Registro explícito de quais métodos de discovery serão usados e por quê.

#### 1.2. Matriz CSD e Roteiro Anti-Viés (Seção 3 - Preparação)

* Quadro visual dividido em **Certezas** (com evidência comprovada), **Suposições** (hipóteses sem evidência) e **Dúvidas**.

* O `Agente UX Researcher` analisa as Suposições e Dúvidas e gera um roteiro de entrevista em 5 partes (Apresentação, Contexto, Episódios Concretos do Passado, Aprofundamento com "Por quê?", Encerramento).

* **Linter de Vieses de Entrevista:** O sistema alerta caso o usuário escreva perguntas indutivas (*"Você usaria um app que...?"*) ou voltadas ao futuro, sugerindo perguntas baseadas em fatos passados (*"Conte a última vez que você errou uma questão e não entendeu o gabarito"*).

#### 1.3. Repositório de Entrevistas e Síntese pelo Método KJ (Seção 3 e 4)

* Entrada de transcrições de entrevistas reais ou notas de observação.

* O sistema extrai citações literais em cartões (post-its digitais) classificados por força de evidência.

* **Canvas Método KJ (Jiro Kawakita):**

  1. *Separar:* 1 observação por cartão.

  2. *Agrupar:* Agrupamento por afinidade semântica (assistido por IA, validado pelo humano).

  3. *Nomear:* Frase síntese que resume o grupo.

  4. *Interpretar:* Registro do **Insight** por trás do grupo.

#### 1.4. Personas Comportamentais e Job Stories (Seções 4 e 5)

* **Escalas Comportamentais (Alan Cooper):** Réguas visuais onde os entrevistados ($E_1, E_2, \dots, E_n$) são posicionados em variáveis de comportamento (ex: *Frequência de revisão de erros: Nunca* $\leftrightarrow$ *Diariamente*). O agrupamento visual forma o padrão da Persona, proibindo dados demográficos irrelevantes (como signo ou hobbies).

* **Cartão de Persona:** Nome, Contexto, Objetivos, Comportamentos, Dores, Citação Literal e proporção de entrevistados representados.

* **Gerador de Job Stories (JTBD):** Estrutura ligada às evidências:

  > "Quando 
  >
  > $$
  > situação real observada
  > $$
  >
  > , quero 
  >
  > $$
  > motivação
  > $$
  >
  > , para 
  >
  > $$
  > resultado esperado
  > $$
  >
  > ."

#### 1.5. Árvore de Oportunidades, POV e Mapa de Premissas (Seções 6, 7 e 8)

* **Árvore de Oportunidades e Soluções (Grafo Interativo):**

  * Nó Raiz: **Resultado Esperado** (ex: *Aumentar a taxa de retenção de conteúdo na resolução de simulados em 30%*).

  * Nós Intermediários: **Oportunidades** (dores e necessidades extraídas das entrevistas).

  * Nós Folha: **Soluções Possíveis** (que alimentarão a Lean Inception).

  * *Regra de Ouro:* Solução sem vínculo com uma Oportunidade com evidência não pode avançar para o backlog.

* **Declaração de Problema (POV) e HMW:**

  * `[Persona] precisa de [Necessidade] porque [Insight].`

  * Perguntas *"Como poderíamos..."* (How Might We).

* **Mapa de Premissas (David Bland):** Matriz $2 \times 2$ cruzando o eixo vertical de **Importância** ($I$) com o eixo horizontal de **Evidência** ($E$). Tudo que cair no quadrante superior esquerdo (*Alta Importância + Pouca Evidência = "Testar Primeiro"*) gera um alerta de risco obrigatório antes da codificação.

* **Gate 1 — Playback do Problema:** Painel de revisão onde o gestor aprova o entendimento do problema antes de liberar o Segundo Diamante.

### AMBIENTE 2: Segundo Diamante — Espaço da Solução (Lean Inception & Especificação)

*Objetivo: Cocriar o escopo do MVP (Desenvolver) e especificar requisitos verificáveis (Entregar).*

*Agentes Ativos: `Agente Product Owner`, `Agente System Architect` e `Agente QA/BDD`.*

#### 2.1. Visão do Produto e Guardrails de Escopo (Seções 9 e 10)

* **Template de Visão:** *"Para \[cliente\], cujo \[problema\], o \[Falcão Questões\] é um \[categoria\] que \[benefício\]. Diferente de \[alternativa\], nosso produto \[diferencial\]."*

* **Matriz É / Não é / Faz / Não faz:**

  * O campo **"Não faz"** é compilado como **Restrição Negativa Global (System Prompt Guardrail)** para todos os agentes de codificação. Se o *"Não faz"* diz *"Não emite nota fiscal nem processa pagamentos nativos no MVP"*, qualquer tentativa de um agente de criar tabelas de faturamento é bloqueada automaticamente.

#### 2.2. Brainwriting, Revisão e Sequenciador de Ondas (Seção 11)

* **Brainwriting de Funcionalidades:** Geração de cartões de funcionalidades diretamente ligados aos nós da Árvore de Oportunidades.

* **Avaliação Multidisciplinar por Funcionalidade:**

  * **Esforço Técnico (**$E_{esf}$**):** Escala de $1$ a $3$ ($E, EE, EEE$), estimada pelo `Agente Arquiteto` + Humano.

  * **Valor de Negócio (**$V_{neg}$**):** Escala de $1$ a $3$, definida pelo Gestor.

  * **Valor de Usuário (**$V_{ux}$**):** Escala de $1$ a $3$ (Corações), derivada da força das evidências na Persona.

  * **Nível de Confiança (**$C$**):** Verde (Sabemos fazer), Amarelo (Dúvidas moderadas), Vermelho (Alta incerteza técnica ou de negócio).

* **Sequenciador de Ondas (Motor de Regras Matemáticas):**
  O usuário ou o `Agente PO` organiza as funcionalidades em Ondas ($O_1, O_2, \dots, O_k$), e o sistema valida automaticamente as 4 regras da Lean Inception:

  1. Número de funcionalidades por onda: $N(O_i) \le 3$.

  2. Funcionalidades vermelhas (alto risco) por onda: $N_{vermelho}(O_i) \le 1$.

  3. Soma de esforço da onda: $\sum E_{esf}(O_i) \le E_{max}$ (ex: máximo de 5 unidades de esforço por onda).

  4. Toda onda deve entregar valor combinado positivo: $\sum V_{neg}(O_i) > 0$ e $\sum V_{ux}(O_i) > 0$.

#### 2.3. Canvas MVP e Métricas HEART (Seções 12 e 15)

* Consolidação visual em uma página: Proposta do MVP, Personas atendidas, Jornadas, Funcionalidades das ondas do MVP, Custo/Prazo estimado, Resultado Esperado e **Métricas de Sucesso** (Hipótese $\rightarrow$ Métrica baseada no framework HEART $\rightarrow$ Meta numérica).

#### 2.4. Story Mapping, Épicos, Histórias INVEST e Gherkin (Seções 13 e 14)

* **Grid de Story Mapping:**

  * *Eixo Horizontal Superior:* Atividades da jornada do usuário (ex: `Filtrar Questões` $\rightarrow$ `Resolver Simulado` $\rightarrow$ `Analisar Comentários IA` $\rightarrow$ `Revisar Caderno de Erros`).

  * *Eixo Vertical (Fatias):* Onda 1 (MVP), Onda 2, Releases Futuras.

* **Decomposição Hierárquica:**

  * `Onda / Atividade` $\rightarrow$ `Épico` $\rightarrow$ `Funcionalidade (Feature)` $\rightarrow$ `História de Usuário` $\rightarrow$ `Tasks Técnicas`.

* **Validador INVEST:** Cada História de Usuário (*"Como \[Persona\], quero \[ação\], para \[benefício\]"*) é avaliada nos critérios *Independente, Negociável, Valiosa, Estimável, Pequena e Testável*, recebendo uma pontuação em **Story Points** (Fibonacci: $1, 2, 3, 5, 8, 13$).

* **Especificação Executável em Gherkin:**
  Cada história exige cenários estruturados em:

  ```
  Funcionalidade: Filtro inteligente de questões da OAB
    Cenário: Filtrar questões inéditas e erradas anteriormente
      Dado que a persona "Lucas Concurseiro" está na tela de criação de caderno
      Quando ele seleciona a banca "FGV" e marca o filtro "Apenas questões que errei"
      Então o sistema deve listar apenas questões com status de erro anterior em menos de 500ms
      E não deve exibir questões anuladas
  
  
  ```

#### 2.5. Prototipação Vigiada e Teste de Usabilidade (Seções 16, 17 e 18)

* Geração de wireframes/protótipos interativos de baixa ou alta fidelidade estritamente amarrados às Histórias do Story Map (qualquer elemento visual que não aponte para uma história do MVP é sinalizado como *Scope Creep*).

* Registro do **Teste com 5 Usuários (Jakob Nielsen)**: Tarefas derivadas das histórias, registro de onde o usuário travou ("pensar em voz alta") e iteração antes de liberar para engenharia pesada.

### AMBIENTE 3: Sala de Guerra Ágil — Gestão de Projetos, Kanban & XP Multi-Agente

*Objetivo: Orquestrar a construção do software com governança visual, TDD e isolamento de código.*

*Agentes Ativos: `Agente Tech Lead`, `Agente TDD/QA`, `Agente Developer (Coder)` e `Agente Security/Reviewer`.*

#### 3.1. O Quadro Kanban de Engenharia IA-First

Quando uma Onda do Story Map é liberada para execução, os cards entram no **Board Kanban** com controle de **WIP (Work In Progress)** por coluna:

1. **Backlog da Onda:** Histórias priorizadas e validadas com Gherkin e Story Points.

2. **Arquitetura & Decomposição (Tech Lead Agent):** O agente lê a história, analisa o repositório atual e propõe a árvore de **Tasks Técnicas**, o schema de banco e os arquivos que serão tocados.

3. **TDD — Red Phase (QA/TDD Agent):** Seguindo o Extreme Programming (XP), antes de qualquer código de negócio existir, este agente transforma os cenários **Gherkin** em testes automatizados reais (ex: Pytest, Vitest, Playwright) e roda a suíte para confirmar que estão falhando (*Red*).

4. **Implementação — Green Phase (Coder Agent):** O agente desenvolvedor escreve o código mínimo e limpo necessário para fazer todos os testes passarem (*Green*), respeitando os guardrails do *"Não faz"*.

5. **Refatoração & Code Review (Reviewer Agent):** Revisão estática de código, segurança, performance, aderência aos padrões de projeto e limpeza de código (*Refactor*).

6. **Validação Humana (Gestor do Projeto):** O card aguarda sua aprovação final com visualização completa de diffs, testes passando e preview local antes do merge na branch principal.

7. **Concluído (Done & Métricas):** Código integrado na branch principal e vinculado às métricas da Onda.

## 4. Experiência de Inspeção Profunda: Clicando na "Feature X" no Kanban

Este é o coração da experiência do usuário como Gestor de Projetos. Ao clicar sobre um card no Kanban (ex: `[US-04] Comentário automatizado por alternativa no Falcão Questões - 5 pts`), abre-se o **Painel de Inspeção de Card (Deep Dive Drawer)** dividido em 4 abas:

```
+--------------------------------------------------------------------------------------------------+
| [Onda 1 - MVP] > [Épico: Resolução de Questões] > [US-04: Comentários por Alternativa] (5 SP)    |
| Status: EM CODIFICAÇÃO (Green Phase) | Worktree: .orchestrator/wt/us-04 | Testes: 3/4 Passando   |
+--------------------------------------------------------------------------------------------------+
| [1. Rastreabilidade & Gherkin] [2. Workflow & Chat Agentes] [3. Schema & Arquivos] [4. Git Diff] |
+--------------------------------------------------------------------------------------------------+


```

### Aba 1: Linhagem de Requisitos, Tasks e Critérios Gherkin

* **Árvore de Rastreabilidade Viva:** Mostra exatamente por que esse código está sendo escrito:

  * *Evidência de Origem:* Entrevista #03 ("Perco 20 minutos procurando por que a letra C está errada").

  * *Persona:* Lucas Concurseiro.

  * *Galho da Árvore:* Oportunidade "Reduzir tempo de estudo pós-erro".

  * *Restrições Ativas ("Não faz"):* "Não permitir que a IA altere o gabarito oficial da banca".

* **Checklist de Sub-Tasks Técnicas:** Lista de tarefas geradas pelo Tech Lead com barra de progresso em tempo real.

* **Status dos Cenários Gherkin:** Lista cada bloco `Dado/Quando/Então` com badge em tempo real (`PASS` / `FAIL` / `PENDING`).

### Aba 2: Timeline de Comentários do Workflow (Agentes Conversando)

Um feed cronológico estruturado (semelhante a uma thread de Pull Request do GitHub combinada com Slack técnico), onde você acompanha o raciocínio e o debate entre os agentes:

* **`[14:02:10] @TechLead-Agent`:** *"Analisei a US-04. Para atender ao requisito não-funcional de resposta rápida, criei 4 tasks. Precisaremos adicionar a tabela `question_alternative_comments` e um endpoint de cache."*

* **`[14:03:45] @TDD-Agent`:** *"Gerei os testes de integração em `tests/integration/test_alternative_comments.py` cobrindo os 3 cenários Gherkin. Execução inicial: 3 falhas esperadas (Status 404). Liberando para o `@Coder-Agent`."*

* **`[14:05:12] @Coder-Agent`:** *"Implementei o modelo SQLAlchemy e o service. Dois cenários passaram, mas o cenário de 'banca anulada' falhou na validação de schema. Ajustando o serializer..."*

* **`[14:06:30] @Reviewer-Agent`:** *"Atenção `@Coder-Agent`: você importou uma biblioteca externa que não consta nas dependências aprovadas do projeto. Refatore usando o cliente nativo."*

* **Intervenção Humana Direta:** No rodapé dessa timeline, você tem uma caixa de comentário onde pode digitar: *"@TechLead-Agent e @Coder-Agent, usem estratégia de paginação cursor-based nessa rota"*. Os agentes pausam, leem sua diretriz, recalculam a rota e respondem no fio.

### Aba 3: Explorador de Arquitetura, Pastas e Schema Impactado

* **Árvore de Diretórios Interativa (File Tree):** Mostra a estrutura de pastas do projeto filtrada ou destacada pelas ações daquele card:

  * `[+]` Verde: Arquivos criados pela feature (`src/modules/questions/comments_service.py`).

  * `[~]` Amarelo: Arquivos modificados (`src/api/routes.py`).

  * `[-]` Vermelho: Arquivos removidos.

* **Visualizador de Impacto no Banco de Dados (ERD / Schema Diff):** Diagrama visual mostrando quais tabelas e colunas estão sendo adicionadas ou alteradas por aquela feature específica (ex: leitura automática das migrations geradas na worktree).

### Aba 4: Live Git Diff, Review Inline e Console de Testes

* **Monaco Diff Viewer (Lado a Lado ou Unificado):** Exibe o `git diff` exato da worktree daquela feature contra a branch `main`/`develop`.

* **Comentários Inline por Linha de Código:** Assim como no GitHub/GitLab, você pode clicar na linha 42 de um arquivo no Diff e escrever: *"Extrair essa validação para um decorator"*. Isso gera uma sub-task imediata para o agente naquela mesma worktree.

* Botões de Governança no Topo:

* `[Executar Suíte de Testes]`

* `[Abrir Preview Local da Feature (Porta Dinâmica)]`

* `[Solicitar Refatoração]`

* `[Aprovar e Fazer Merge (Squash & Merge)]`

## 5. Arquitetura de Infraestrutura Local (Para Construção no Antigravity)

Para que o sistema seja rápido, privado, rode 100% na máquina do desenvolvedor e orquestre CLIs ou APIs de LLMs sem travar a máquina, a arquitetura é dividida em 4 camadas.

### 5.1. Stack Tecnológica Recomendada

* **Frontend (Interface de Gestão):** Next.js (App Router) + React 19 + TypeScript + Tailwind CSS + shadcn/ui.

  * *Canvas e Grafos (Árvore de Oportunidades / CSD / Story Map):* `@xyflow/react` (React Flow).

  * *Drag-and-Drop (Kanban / Sequenciador de Ondas):* `@dnd-kit/core` e `@dnd-kit/sortable`.

  * *Visualizador de Código e Diff:* `@monaco-editor/react` + `diff2html` / `shiki`.

  * *Estado e Tempo Real:* Zustand + TanStack Query + EventSource (SSE) / WebSockets.

* **Backend & Orquestrador Local:** Python (FastAPI) ou Node.js/Bun (Fastify/NestJS) — *Recomendação principal: **FastAPI (Python 3.12+)** + **SQLAlchemy 2.0 (Async)** pela facilidade nativa de integração com LangGraph/CrewAI, manipulação de subprocessos PTY e ferramentas de AST/Git*.

* **Banco de Dados Local:** **SQLite** (com modo `WAL` ativado para alta concorrência local) ou **PostgreSQL** via Docker Compose, armazenando todo o histórico do Discovery, Kanban e logs de agentes.

* **Motor de Isolamento Git:** Biblioteca `GitPython` + scripts nativos de `git worktree`.

* **Pontes de Execução de Agentes (Adapters):** Suporte modular para invocar:

  1. **Claude Code CLI / OpenCode / Aider** em modo headless (`subprocess` assíncrono lendo `stream-json`).

  2. **LangGraph / LiteLLM** conectado diretamente a provedores de API (Anthropic Claude, Google Gemini, OpenAI) ou modelos locais (Ollama).

### 5.2. Isolamento Físico por Card usando `git worktree`

Um dos maiores problemas de usar agentes de IA em paralelo é que dois agentes editando o mesmo diretório causam corrupção de arquivos. O Orquestrador resolve isso nativamente:

1. O repositório principal do projeto (ex: `/projetos/falcao-questoes`) permanece limpo na branch `main`.

2. Quando o card `US-04` é movido para **"Arquitetura & Decomposição"** ou **"TDD"**, o motor executa:

   ```
   git worktree add -b feat/us-04-comentarios .orchestrator/worktrees/us-04 main
   
   
   ```

3. Os agentes designados ao card `US-04` têm seu diretório de trabalho (`cwd`) restrito exclusivamente a `.orchestrator/worktrees/us-04`.

4. Toda leitura da árvore de pastas e geração de `git diff` para o Modal do Kanban é feita comparando `main...feat/us-04-comentarios` em tempo real.

5. Quando o gestor clica em **"Aprovar e Fazer Merge"**, o sistema executa o merge na `main`, remove a worktree temporária e limpa a branch.

### 5.3. Compilador de Contexto: *Discovery-as-Code*

Antes de qualquer agente executar uma ação no Kanban, o **Context Compiler Service** consulta o banco de dados e monta um pacote estruturado em Markdown/XML na memória do agente:

```
<project_context>
  <product_vision>...</product_vision>
  <strict_negative_scope_guardrails>
    <!-- Extraído do "NÃO FAZ" da Lean Inception -->
    - PROIBIDO criar fluxos de pagamento no MVP.
    - PROIBIDO alterar gabarito oficial de bancas.
  </strict_negative_scope_guardrails>
  <traceability_lineage>
    <persona name="Lucas Concurseiro">...</persona>
    <opportunity>Reduzir tempo de estudo pós-erro</opportunity>
    <job_story>Quando erro uma questão da OAB, quero ver por que cada alternativa está certa ou errada...</job_story>
  </traceability_lineage>
  <executable_specification_gherkin>
    Cenário: ...
  </executable_specification_gherkin>
</project_context>


```

Isso garante que o agente nunca codifique "no escuro" e reduz drasticamente a deriva arquitetural.

### 5.4. Estrutura de Pastas do Projeto no Antigravity

```
orquestrador-ia-first/
├── README.md
├── BLUEPRINT_ORQUESTRADOR_IA_FIRST.md
├── docker-compose.yml                  # Opcional (Postgres/Redis se desejado)
├── Makefile                            # Comandos rápidos de dev e setup
│
├── apps/
│   ├── web/                            # Frontend Next.js (App Router)
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── projects/[id]/
│   │   │   │   │   ├── discovery/      # Ambiente 1: CSD, KJ, Personas, Árvore, Premissas
│   │   │   │   │   ├── inception/      # Ambiente 2: Visão, É/Não É, Sequenciador, Story Map
│   │   │   │   │   ├── kanban/         # Ambiente 3: Board Ágil, XP Workflow, Métricas
│   │   │   │   │   └── document/       # Exportador das 18 seções do Documento de Discovery
│   │   │   ├── components/
│   │   │   │   ├── discovery/          # MatrizCSD, AffinityBoardKJ, OpportunityTreeCanvas
│   │   │   │   ├── inception/          # WaveSequencer, MVPBuilder, StoryMapGrid
│   │   │   │   ├── kanban/             # KanbanBoard, CardItem, DeepDiveModal
│   │   │   │   └── inspector/          # AgentChatTimeline, FileTreeExplorer, MonacoDiffView
│   │   │   ├── hooks/                  # useAgentStream (SSE), useGitDiff, useSequencerRules
│   │   │   └── store/                  # Zustand stores
│   │   └── package.json
│   │
│   └── server/                         # Backend FastAPI (Python)
│       ├── app/
│       │   ├── main.py                 # Entrypoint FastAPI + CORS + WebSockets/SSE
│       │   ├── core/
│       │   │   ├── config.py
│       │   │   └── database.py         # SQLite/Postgres Async Engine
│       │   ├── models/                 # Modelos ORM (Discovery, Inception, Kanban, Agents)
│       │   ├── schemas/                # Pydantic Schemas (Validação de Regras e Contratos)
│       │   ├── api/
│       │   │   ├── v1/
│       │   │   │   ├── projects.py
│       │   │   │   ├── discovery.py
│       │   │   │   ├── inception.py
│       │   │   │   ├── kanban.py
│       │   │   │   ├── git_inspector.py
│       │   │   │   └── agent_stream.py
│       │   ├── services/
│       │   │   ├── sequencer_validator.py  # Valida regras matemáticas das Ondas MVP
│       │   │   ├── invest_analyzer.py      # Valida qualidade das User Stories e Gherkin
│       │   │   ├── context_compiler.py     # Compila o Discovery-as-Code para os Agentes
│       │   │   ├── worktree_manager.py     # Gerencia criação, diff, tree e merge de worktrees
│       │   │   └── test_runner.py          # Executa suíte BDD/TDD dentro da worktree
│       │   └── agents/
│       │       ├── orchestrator.py         # Máquina de estados do workflow (LangGraph/Custom)
│       │       ├── prompts/                # System prompts (UX, PO, Architect, TDD, Coder, QA)
│       │       └── adapters/               # Conectores CLI (Claude Code, Aider) e APIs LLM
│       └── pyproject.toml


```

## 6. Modelo de Dados Completo (Database Schema Relacional)

Abaixo está o modelo relacional que garante a **Rastreabilidade Bidirecional** (qualquer arquivo alterado em um commit pode ser rastreado até a fala literal do cliente na entrevista):

```
erDiagram
    PROJECT ||--o| DISCOVERY_BRIEFING : possui
    PROJECT ||--o{ CSD_ITEM : mapeia
    PROJECT ||--o{ INTERVIEW_EVIDENCE : coleta
    INTERVIEW_EVIDENCE ||--o{ KJ_GROUP : agrupa_em
    PROJECT ||--o{ PERSONA : define
    PERSONA ||--o{ JOB_STORY : motiva
    PROJECT ||--o{ OPPORTUNITY_NODE : estrutura
    INTERVIEW_EVIDENCE }o--o{ OPPORTUNITY_NODE : fundamenta
    PROJECT ||--o{ ASSUMPTION_RISK : avalia
    PROJECT ||--o| LEAN_INCEPTION_CONFIG : configura
    OPPORTUNITY_NODE ||--o{ FEATURE : origina
    MVP_WAVE ||--o{ FEATURE : sequencia
    STORY_MAP_ACTIVITY ||--o{ EPIC : organiza
    EPIC ||--o{ USER_STORY : decompoe
    FEATURE ||--o{ USER_STORY : detalha
    USER_STORY ||--o{ GHERKIN_SCENARIO : especifica
    USER_STORY ||--o{ TECHNICAL_TASK : quebra_em
    USER_STORY ||--o{ AGENT_WORKFLOW_RUN : executa_em
    AGENT_WORKFLOW_RUN ||--o{ AGENT_COMMENT : registra


```

### Principais Entidades e Campos Chave:

 1. **`projects`**

    * `id`, `name` (ex: "Falcão Questões"), `repo_path` (caminho local do repositório alvo), `default_branch`, `current_phase` (`DISCOVERY`, `INCEPTION`, `DELIVERY`), `created_at`.

 2. **`discovery_briefings` & `csd_items`**

    * Briefing: `context`, `who_suffers`, `already_tried`, `imagined_solution`, `methodology_justification`.

    * CSD: `category` (`CERTAINTY`, `SUPPOSITION`, `DOUBT`), `content`, `research_question`.

 3. **`interview_evidences` & `kj_groups`**

    * Evidência: `participant_code` (ex: `E1`), `literal_quote`, `past_episode_context`, `evidence_strength` (`LOW`, `MEDIUM`, `HIGH`), `kj_group_id`.

    * Grupo KJ: `cluster_title`, `extracted_insight`.

 4. **`personas` & `job_stories`**

    * Persona: `name`, `role_description`, `behavioral_variables_json`, `goals`, `behaviors`, `pains`, `representative_quote`.

    * Job Story: `persona_id`, `when_situation`, `want_motivation`, `so_that_outcome`.

 5. **`opportunity_nodes` (Árvore de Teresa Torres)**

    * `id`, `parent_id`, `node_type` (`OUTCOME`, `OPPORTUNITY`, `SOLUTION`), `title`, `description`, `evidence_ids_json`.

 6. **`assumption_risks` (Mapa de Premissas)**

    * `statement`, `importance_score` ($1$ a $10$), `evidence_score` ($1$ a $10$), `quadrant` (`TEST_FIRST`, `MONITOR`, `TEST_LATER`, `SAFE`).

 7. **`lean_inception_configs`**

    * `product_vision`, `is_list_json`, `is_not_list_json`, `does_list_json`, `does_not_list_json` (Guardrail ativo), `mvp_canvas_json`, `heart_metrics_json`.

 8. **`features` & `mvp_waves` (Sequenciador)**

    * Feature: `opportunity_node_id`, `wave_id`, `title`, `effort` ($1..3$), `business_value` ($1..3$), `ux_value` ($1..3$), `confidence` (`GREEN`, `YELLOW`, `RED`).

    * Wave: `wave_number`, `is_mvp_slice` (`boolean`), `status`.

 9. **`user_stories` (Cards do Kanban)**

    * `id`, `code` (ex: `US-04`), `feature_id`, `epic_id`, `persona_id`, `as_a`, `i_want`, `so_that`, `story_points`, `invest_score_json`, `kanban_column` (`BACKLOG`, `ARCH_TASKS`, `TDD_RED`, `CODING_GREEN`, `REVIEW_REFACTOR`, `HUMAN_APPROVAL`, `DONE`), `worktree_path`, `branch_name`.

10. **`gherkin_scenarios`**

    * `user_story_id`, `scenario_title`, `given_steps`, `when_steps`, `then_steps`, `test_file_path`, `last_run_status` (`PENDING`, `FAILED`, `PASSED`), `last_run_output`.

11. **`technical_tasks`**

    * `user_story_id`, `title`, `layer` (`DATABASE`, `BACKEND`, `FRONTEND`, `TEST`, `INFRA`), `status` (`TODO`, `IN_PROGRESS`, `DONE`), `assigned_agent_role`.

12. **`agent_comments` (Logs de Conversa no Card)**

    * `id`, `user_story_id`, `author_type` (`HUMAN_PM`, `AGENT_UX`, `AGENT_PO`, `AGENT_ARCHITECT`, `AGENT_TDD`, `AGENT_CODER`, `AGENT_REVIEWER`), `message_markdown`, `referenced_file`, `referenced_line`, `metadata_json` (tokens, comando executado), `created_at`.

## 7. Especificação dos Agentes e Protocolo de Execução

Cada agente no sistema opera com permissões de escrita estritamente limitadas à sua responsabilidade metodológica:

| Agente | Onde Atua | Permissão de Escrita | Responsabilidade Central | 
| ----- | ----- | ----- | ----- | 
| **`@UX-Researcher`** | Ambiente 1 | Banco de Discovery | Analisar entrevistas, detectar vieses de perguntas, sugerir agrupamentos KJ e apontar lacunas na Matriz CSD. | 
| **`@Product-Owner`** | Ambientes 1 e 2 | Árvore, Inception e Story Map | Validar conexão entre Oportunidade e Funcionalidade, checar regras do Sequenciador de Ondas e escrever Histórias INVEST + Gherkin. | 
| **`@Tech-Lead`** | Kanban (Coluna 2) | Tasks e Docs de Arquitetura | Ler a User Story, inspecionar a árvore de arquivos do projeto e quebrar em Tasks Técnicas granulares sem tocar no código de produção. | 
| **`@TDD-Engineer`** | Kanban (Coluna 3) | **Apenas pasta `tests/`** na Worktree | Converter os cenários Gherkin da história em testes automatizados executáveis e confirmar que falham antes da implementação. | 
| **`@Coder-Agent`** | Kanban (Coluna 4) | **Código de produção (`src/`)** na Worktree | Implementar o código das Tasks até que os testes criados pelo `@TDD-Engineer` fiquem 100% verdes, sem violar a lista *"Não faz"*. | 
| **`@QA-Reviewer`** | Kanban (Coluna 5) | Comentários de Review e Linter | Analisar o `git diff`, verificar segurança, complexidade ciclomática, aderência ao schema e aprovar ou devolver para a Coluna 4. | 

## 8. Contratos de API e Eventos em Tempo Real (SSE / WebSockets)

Para que a interface mostre o agente trabalhando ao vivo (sem que você fique olhando um CLI estático):

### 8.1.Principais Endpoints REST (`/api/v1`)

* `POST /projects` — Cria projeto e inicializa estrutura `.orchestrator/` no repositório local.

* `GET /projects/{id}/discovery-document` — Compila e exporta o **Documento de Discovery completo (Seções 1 a 18)** em Markdown/PDF pronto para defesa de stakeholders.

* `POST /projects/{id}/waves/validate` — Executa o motor matemático da Lean Inception sobre as ondas propostas.

* `POST /stories/{story_id}/transition` — Move o card no Kanban, cria a `git worktree` se necessário e aciona a fila de agentes daquela coluna.

* `GET /stories/{story_id}/inspector/tree` — Retorna a árvore de diretórios da worktree com status Git (`A`, `M`, `D`) e schema diff.

* `GET /stories/{story_id}/inspector/diff` — Retorna o payload estruturado do `git diff` entre a branch base e a worktree da feature.

* `POST /stories/{story_id}/comments` — Insere um comentário ou diretriz humana na timeline da feature (ou inline em uma linha do diff) e notifica o agente ativo.

* `POST /stories/{story_id}/merge` — Executa a verificação final de testes, realiza o merge na branch principal e limpa a worktree.

### 8.2. Canal de Streaming em Tempo Real (`GET /api/v1/stories/{story_id}/stream`)

Via *Server-Sent Events (SSE)*, o frontend recebe eventos tipados enquanto o card está em execução:

* `event: agent_thought` $\rightarrow$ Atualiza o indicador do que o agente está analisando no momento.

* `event: agent_comment` $\rightarrow$ Adiciona um novo balão de diálogo técnico na Aba 2 do Modal.

* `event: file_modified` $\rightarrow$ Pisca em amarelo/verde o arquivo alterado na Aba 3 (File Tree) e atualiza o Diff na Aba 4 ao vivo.

* `event: test_result` $\rightarrow$ Atualiza o status de cada cenário Gherkin (`RED` $\rightarrow$ `GREEN`) na Aba 1.

* `event: human_intervention_required` $\rightarrow$ Notifica o gestor quando há uma dúvida de requisito ou quando o card chega na coluna de Aprovação Humana.

## 9. Roadmap de Construção no Antigravity (Passo a Passo)

Para construir essa infraestrutura no **Antigravity** aplicando a própria filosofia de ondas de MVP do projeto, siga esta sequência de execução:

### Onda 1: Fundação Local, Banco de Dados e Motor de Git Worktrees (Core Engine)

1. Inicializar o monorepo (`apps/server` em FastAPI + `apps/web` em Next.js).

2. Implementar os modelos SQLite/SQLAlchemy contemplando todo o fluxo (Discovery $\rightarrow$ Inception $\rightarrow$ Kanban).

3. Construir o serviço `WorktreeManager` capaz de criar worktrees isoladas por card, listar a árvore de arquivos modificados e extrair o `git diff` unificado e lado a lado.

4. Criar o layout base da aplicação web com seletor de projetos locais (ex: cadastrando o diretório do **Falcão Questões**).

### Onda 2: Kanban Multi-Agente e Modal de Inspeção da "Feature X"

1. Construir o **Board Kanban** com as colunas de XP/Agile (`Backlog`, `Arquitetura & Tasks`, `TDD Red`, `Coding Green`, `Review`, `Aprovação Humana`, `Done`).

2. Construir o **Deep Dive Modal (As 4 Abas)**:

   * Aba de Rastreabilidade + Checklist de Tasks + Status Gherkin.

   * Aba de Timeline de Comentários com suporte a Markdown e menções (`@TechLead`, `@Coder`).

   * Aba de Árvore de Pastas e Arquivos alterados.

   * Aba de Diff Interativo com Monaco Editor e comentários por linha.

3. Conectar o adapter de execução de agentes (via subprocesso CLI headless ou API LLM) transmitindo logs via SSE para a timeline de comentários do card.

### Onda 3: Segundo Diamante — Lean Inception, Sequenciador e Story Map

1. Construir a tela de **Visão do Produto** e **É / Não é / Faz / Não faz**.

2. Implementar o **Sequenciador de Ondas** com validação visual em tempo real das 4 regras de Paulo Caroli.

3. Construir o **Story Map Interativo**, onde criar uma História na fatia do MVP e preencher seus cenários **Gherkin** já disponibiliza o card pronto para puxar no Kanban.

4. Ativar o `ContextCompiler` para injetar automaticamente a Visão, a Persona e o *"Não faz"* no prompt dos agentes do Kanban.

### Onda 4: Primeiro Diamante Completo e Exportador do Documento de Discovery

1. Construir os quadros interativos de **Matriz CSD**, **Síntese KJ**, **Construtor de Personas (Escalas de Cooper)**, **Árvore de Oportunidades (React Flow)** e **Mapa de Premissas**.

2. Implementar a trava de rastreabilidade (*nenhuma funcionalidade entra no Sequenciador sem estar pendurada em uma Oportunidade da Árvore*).

3. Criar o gerador automático das **18 seções do Documento de Discovery**, permitindo exportar toda a fundamentação teórica e prática do projeto a qualquer momento.