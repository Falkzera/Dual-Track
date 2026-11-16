import {
  CsdItem,
  OpportunityNode,
  PersonaProfile,
  UserStoryCard,
  WaveFeature,
} from "../types";

export const INITIAL_PRODUCT_VISION =
  "Para quem estuda para concurso, ENEM ou OAB e precisa transformar horas de estudo em acertos na prova, o Falcão Questões é um app de questões no celular que mostra onde a pessoa erra e o que estudar a seguir. Resolver é grátis e sem limite; o que se paga é o histórico e a inteligência sobre o próprio desempenho (docs/00-produto.md).";

export const INITIAL_DOES_LIST: string[] = [
  "Efeitos médios como padrão (default), com som sintetizado (Web Audio) e vibração ligados.",
  "A pessoa escolhe em /conta/preferencias: Efeitos (Desligados, Sutis, Médios, Máximos), Som, Vibração, Reduzir movimento e Letra maior.",
  "Os degraus de sequência começam em 2 (Esquentando - Ouro), 3 (Em flow - Menta), 5 (Pegando fogo - Céu) e 7 (Imparável - Lilás).",
  "Movimento sossega após 8 segundos sem resposta (WCAG 2.2.2) e respeita Reduzir movimento.",
];

export const INITIAL_DOES_NOT_LIST: string[] = [
  "Não toca a API, o banco de dados nem o packages/schema na Onda 30 (preferências ficam no aparelho via lib/guardado.ts).",
  "Sem vermelho no calor ('vermelho dá uma sensação negativa de perda' — usar Ouro, Menta, Céu e Lilás).",
  "Nenhuma palavra anuncia a sequência perdida quando a pessoa erra (quem mostra é o fogo que apaga com vapor).",
  "Sem sombra dura clara em peça redonda (ícone da folha e medalha) e sem script/áudio externo (CSP intacta).",
];

export const INITIAL_CSD_ITEMS: CsdItem[] = [
  {
    id: "csd-30-1",
    category: "CERTAINTY",
    content:
      "Hoje o acerto vibra 14 ms (menos que os dois toques de 28 ms do erro) e não há som nem progressão visual de sequência na rodada.",
    evidenceRef: "docs/02-mapa-de-historias.md · Onda 30",
  },
  {
    id: "csd-30-2",
    category: "CERTAINTY",
    content:
      "Anunciar com texto que a sequência foi perdida derruba o engajamento; o resfriamento visual (fogo murchando com vapor) comunica sem punir.",
    evidenceRef: "Estudo prototipos/sessao-tatil/index.html",
  },
  {
    id: "csd-30-3",
    category: "SUPPOSITION",
    content:
      "A rodada que responde ao toque (vibração, som pentatônico e degraus de calor Ouro -> Menta -> Céu -> Lilás) faz a pessoa terminar mais rodadas e voltar no dia seguinte.",
    evidenceRef: "Oportunidade O3 · Premissa da Onda 30",
  },
  {
    id: "csd-30-4",
    category: "DOUBT",
    content:
      "No iPhone (iOS 26.5+), o WebKit só emite tique háptico em interruptor nativo (<input type='checkbox' switch>). Funciona de forma confiável no PWA instalado?",
    evidenceRef: "Isolado no cartão C91 (fora da Onda 30)",
  },
];

export const INITIAL_OUTCOME =
  "Oportunidade O3: Fazer quem estuda terminar mais rodadas e voltar nos dias seguintes (Retenção & Engajamento HEART)";

export const INITIAL_OPPORTUNITIES: OpportunityNode[] = [
  {
    id: "O3",
    title: "Quem estuda some depois de alguns dias — a rodada precisa responder ao toque e dar ritmo",
    evidenceQuote:
      "\"Quero trazer feedback tátil para o usuário na hora de responder as questões, com a vibração do acerto e a tela que esquenta quando os acertos vêm em sequência.\" (Pedido de 2026-11-12)",
    linkedSolutions: [
      {
        id: "C86",
        title: "30.1 A vibração e o som da resposta, com as preferências (/conta/preferencias)",
        storyCode: "30.1 (C86)",
      },
      {
        id: "C87",
        title: "30.2 A sequência na rodada (Selo, Pavio, Botão no Flow e 4 Degraus)",
        storyCode: "30.2 (C87)",
      },
      {
        id: "C88",
        title: "30.3 O fogo (WebGL Shader), o carimbo e o resfriamento com vapor",
        storyCode: "30.3 (C88)",
      },
      {
        id: "C89",
        title: "30.4 O fim da rodada (Medalha com contagem, Cortina Perfeita e Canhões)",
        storyCode: "30.4 (C89)",
      },
    ],
  },
  {
    id: "O2",
    title: "Quem erra não sabe o que estudar a seguir",
    evidenceQuote:
      "No acerto em sequência a devolutiva abre minimizada para manter o flow; no erro, abre inteira direto na explicação.",
    linkedSolutions: [
      {
        id: "C57",
        title: "Devolutiva que minimiza no acerto e abre inteira no erro",
        storyCode: "30.2 (C87)",
      },
    ],
  },
];

export const INITIAL_PERSONA: PersonaProfile = {
  id: "persona-falcao-questoes",
  name: "Estudante de Concurso / OAB / ENEM no Celular",
  proportion: "4 segmentos em docs/00-produto.md (Roteiro C85 preparado)",
  summary:
    "Resolve questões em blocos rápidos pelo celular (PWA). Quando engata acertos seguidos, quer sentir ritmo sem distrações sobre o enunciado; quando estuda em biblioteca ou à noite, precisa desligar som/vibração ou reduzir movimento.",
  scales: [
    {
      label: "Sensibilidade a estímulos visuais e sonoros",
      leftPole: "Prefere tela silenciosa (Sutis/Desligados)",
      rightPole: "Gosta de festa e fogo (Médios/Máximos)",
      positionPercent: 68,
    },
    {
      label: "Ritmo na devolutiva ao acertar em sequência",
      leftPole: "Lê toda explicação",
      rightPole: "Quer seguir rápido no flow (Devolutiva minimizada)",
      positionPercent: 84,
    },
  ],
  jobStory: {
    whenSituation:
      "estou resolvendo uma rodada de questões no celular e engato uma sequência de acertos",
    wantMotivation:
      "sentir a resposta no toque, ouvir a progressão e ver a tela esquentar nos degraus sem atrapalhar a leitura do enunciado",
    soThatOutcome:
      "eu mantenha o foco (flow) até o fim da rodada e tenha controle total nas preferências para desligar o que me incomodar",
  },
};

export const INITIAL_WAVE_FEATURES: WaveFeature[] = [
  {
    id: "C86",
    title: "30.1 Vibração, som sintetizado e tela /conta/preferencias",
    waveNumber: 30,
    effort: 2,
    businessValue: 2,
    uxValue: 3,
    confidence: "GREEN",
    opportunityNodeId: "O3",
    storyCodes: ["30.1 (C86)"],
  },
  {
    id: "C87",
    title: "30.2 A sequência na rodada (Selo, Pavio, Degraus Ouro/Menta/Céu/Lilás)",
    waveNumber: 30,
    effort: 3,
    businessValue: 2,
    uxValue: 3,
    confidence: "GREEN",
    opportunityNodeId: "O3",
    storyCodes: ["30.2 (C87)"],
  },
  {
    id: "C88",
    title: "30.3 O fogo WebGL, o carimbo de degrau e o resfriamento com vapor",
    waveNumber: 30,
    effort: 3,
    businessValue: 2,
    uxValue: 3,
    confidence: "YELLOW",
    opportunityNodeId: "O3",
    storyCodes: ["30.3 (C88)"],
  },
  {
    id: "C89",
    title: "30.4 O fim da rodada (Medalha, Cortina da Perfeita e Canhões)",
    waveNumber: 30,
    effort: 2,
    businessValue: 2,
    uxValue: 3,
    confidence: "GREEN",
    opportunityNodeId: "O3",
    storyCodes: ["30.4 (C89)"],
  },
];

export const INITIAL_STORIES: UserStoryCard[] = [
  {
    id: "story-30-1",
    code: "30.1 (C86)",
    cardCode: "C86",
    title: "A vibração e o som da resposta, com as preferências (/conta/preferencias)",
    waveNumber: 30,
    epicTitle: "Onda 30 · A Rodada Tátil",
    storyPoints: 5,
    column: "TDD_RED",
    activeAgent: "@TDD-Agent (claude)",
    worktreePath: ".claude/worktrees/sessao-tatil",
    branchName: "worktree-sessao-tatil",
    asA: "quem resolve uma rodada",
    iWant:
      "sentir e ouvir que marquei, respondi, acertei ou errei, e desligar o que me incomoda em /conta/preferencias",
    soThat: "a resposta tenha corpo sem me atrapalhar onde estudo",
    originEvidence:
      "Protótipo aprovado em 2026-11-12 (prototipos/sessao-tatil/haptica.html e rodada.html)",
    opportunityTitle: "O3: Quem estuda some depois de alguns dias",
    gherkinScenarios: [
      {
        id: "gh-30-1-1",
        title: "Padrão inicial: Efeitos em Médios, Som e Vibração ligados",
        given: "o aparelho sem preferência guardada",
        when: "abro as preferências pela conta (/conta/preferencias)",
        then: "os efeitos estão em 'Médios' e o som e a vibração estão ligados",
        status: "PASSED",
        durationMs: 12,
      },
      {
        id: "gh-30-1-2",
        title: "Persistência local em lib/guardado sem ir ao servidor",
        given: "mudei os efeitos para 'Sutis' e desliguei o som",
        when: "recarrego a página",
        then: "a escolha continua no aparelho e nenhum pedido foi ao servidor",
        status: "PASSED",
        durationMs: 18,
      },
      {
        id: "gh-30-1-3",
        title: "Sequência de pulsos ao marcar, confirmar e acertar",
        given: "a vibração ligada num aparelho Android que vibra",
        when: "marco uma alternativa, toco em 'Responder' e acerto",
        then: "recebe o toque de marcar, o de confirmar e o padrão do acerto (leve + pausa + cheio)",
        status: "FAILED",
      },
      {
        id: "gh-30-1-4",
        title: "Acessibilidade (radiogroup + switch) e 7 tamanhos de tela",
        given: "o leitor de tela e os dois temas (claro e escuro)",
        when: "abro /conta/preferencias",
        then: "passa no axe nos dois temas e cabe nos sete tamanhos de celular (limites.spec.ts)",
        status: "FAILED",
      },
    ],
    tasks: [
      {
        id: "t-30-1-1",
        title: "Testes unitários em lib/preferencias.test.ts e lib/haptico.test.ts (Commit 4197740)",
        layer: "TEST",
        status: "DONE",
        assignedAgent: "@TDD-Agent",
        targetFile: "apps/web/src/lib/preferencias.test.ts",
      },
      {
        id: "t-30-1-2",
        title: "Testes E2E Playwright em e2e/preferencias.spec.ts e vibracao-e-som.spec.ts (Commit 1d9cccb)",
        layer: "E2E",
        status: "DONE",
        assignedAgent: "@TDD-Agent",
        targetFile: "apps/web/e2e/vibracao-e-som.spec.ts",
      },
      {
        id: "t-30-1-3",
        title: "Implementar lib/preferencias.ts puro + hook usePreferencias",
        layer: "WEB",
        status: "IN_PROGRESS",
        assignedAgent: "@Coder-Agent",
        targetFile: "apps/web/src/lib/preferencias.ts",
      },
      {
        id: "t-30-1-4",
        title: "Implementar lib/haptico.ts e lib/som.ts (Web Audio sintetizado)",
        layer: "WEB",
        status: "IN_PROGRESS",
        assignedAgent: "@Coder-Agent",
        targetFile: "apps/web/src/lib/haptico.ts",
      },
      {
        id: "t-30-1-5",
        title: "Criar PreferenciasScreen (/conta/preferencias) + linha na ContaScreen",
        layer: "WEB",
        status: "TODO",
        assignedAgent: "@Coder-Agent",
        targetFile: "apps/web/src/screens/conta/PreferenciasScreen.tsx",
      },
      {
        id: "t-30-1-6",
        title: "Conectar SessaoScreen e RespostaDaQuestao aos gatilhos de som/vibração",
        layer: "WEB",
        status: "TODO",
        assignedAgent: "@Coder-Agent",
        targetFile: "apps/web/src/screens/estudo/SessaoScreen.tsx",
      },
    ],
    files: [
      {
        path: "apps/web/src/lib/preferencias.ts",
        status: "??",
        linesAdded: 95,
        linesRemoved: 0,
        diffSnippet: [
          "+ // Módulo puro de preferências do aparelho (Onda 30.1)",
        ],
      },
      {
        path: "apps/web/src/lib/haptico.ts",
        status: "M",
        linesAdded: 78,
        linesRemoved: 12,
        diffSnippet: [
          "+ // Padrões de pulso (marcar, confirmar, acerto, erro) + paraOVibrate",
        ],
      },
      {
        path: "apps/web/src/lib/preferencias.test.ts",
        status: "A",
        linesAdded: 144,
        linesRemoved: 0,
        diffSnippet: [
          "+ describe('as preferências do aparelho (história 30.1)', () => {",
          "+   it('dado o aparelho sem preferência guardada, quando abro as preferências, então os efeitos estão em \"Médios\"', async () => {",
          "+     const { EFEITOS, lerPreferencias, PADRAO } = await carregar();",
          "+     expect(lerPreferencias()).toEqual(DE_QUEM_NUNCA_ESCOLHEU);",
          "+   });",
        ],
      },
      {
        path: "apps/web/src/lib/haptico.test.ts",
        status: "A",
        linesAdded: 162,
        linesRemoved: 0,
        diffSnippet: [
          "+ // Padrões de vibração da resposta (história 30.1):",
          "+ // marcar (1 toque), confirmar (1 toque curto), acerto (leve + pausa + cheio), erro (2 batidas que descem)",
        ],
      },
      {
        path: "apps/web/e2e/vibracao-e-som.spec.ts",
        status: "A",
        linesAdded: 228,
        linesRemoved: 0,
        diffSnippet: [
          "+ test.describe('a vibração da resposta', () => {",
          "+   test('dado a vibração ligada num aparelho que vibra, quando marco, toco em Responder e acerto...', async ({ page }) => {",
          "+     const vibrou = await comVibrate(page);",
          "+     await marcar(page, 'certa');",
        ],
      },
      {
        path: "apps/web/e2e/preferencias.spec.ts",
        status: "A",
        linesAdded: 363,
        linesRemoved: 0,
        diffSnippet: [
          "+ // Testes E2E da tela /conta/preferencias (padrão, persistência, axe nos dois temas e limites em 7 tamanhos)",
        ],
      },
    ],
    schemaImpact: [
      "Nenhuma mudança em banco/schema (Regra da Onda 30: preferências salvas em localStorage via lib/guardado.ts: questoes-efeitos, questoes-som, questoes-vibracao, questoes-reduzir-movimento, questoes-letra-grande)",
    ],
    screens: [
      {
        id: "scr-haptica",
        title: "Laboratório de Vibração & Som (haptica.html)",
        subtitle: "Padrões de pulso, vibrômetro e teste de tique háptico",
        url: "http://localhost:5210/haptica.html",
      },
      {
        id: "scr-rodada",
        title: "Rodada Jogável — Conceito Chama (rodada.html)",
        subtitle: "Réplica da SessaoScreen com painel de intensidades ao lado",
        url: "http://localhost:5210/rodada.html?conceito=chama",
      },
    ],
    comments: [
      {
        id: "c-30-1",
        timestamp: "Commit ebc9262",
        author: "@Product-Owner",
        message:
          "docs(mapa): a onda 30, a rodada tátil, com as histórias 30.1 a 30.4 e os cartões C86 a C92 registrados no mapa.",
      },
      {
        id: "c-30-2",
        timestamp: "Commit 4197740",
        author: "@TDD-Agent",
        message:
          "test(web): criei apps/web/src/lib/preferencias.test.ts (144 linhas) e haptico.test.ts (162 linhas), um teste por cenário de regra.",
      },
      {
        id: "c-30-3",
        timestamp: "Commit 1d9cccb",
        author: "@TDD-Agent",
        message:
          "test(web): concluídos e comitados os testes de ponta a ponta (preferencias.spec.ts e vibracao-e-som.spec.ts) e o preparo da suíte com efeitos desligados. Entregando para implementação (Green Phase).",
      },
    ],
  },
  {
    id: "story-30-2",
    code: "30.2 (C87)",
    cardCode: "C87",
    title: "A sequência na rodada (Selo, Pavio, Cores Ouro/Menta/Céu/Lilás e Botão no Flow)",
    waveNumber: 30,
    epicTitle: "Onda 30 · A Rodada Tátil",
    storyPoints: 5,
    column: "BACKLOG",
    activeAgent: "@Coder-Agent",
    worktreePath: ".claude/worktrees/sessao-tatil",
    branchName: "worktree-sessao-tatil",
    asA: "quem resolve uma rodada",
    iWant:
      "ver os acertos seguidos virarem uma sequência, com a chama, a cor do degrau (Ouro, Menta, Céu, Lilás) e as peças que respondem ao toque",
    soThat: "eu sinta o ritmo quando estou indo bem",
    originEvidence: "Protótipo Chama em intensidade Sutil/Média (prototipos/sessao-tatil/rodada.html)",
    opportunityTitle: "O3: Quem estuda some depois de alguns dias",
    gherkinScenarios: [
      {
        id: "gh-30-2-1",
        title: "Efeitos desligados mantêm a rodada exatamente como hoje",
        given: "os efeitos em 'Desligados'",
        when: "acerto sete questões seguidas",
        then: "a rodada é a de hoje (sem selo, sem cor de degrau, sem chama)",
        status: "PENDING",
      },
      {
        id: "gh-30-2-2",
        title: "Degraus em 2 (Ouro), 3 (Menta), 5 (Céu) e 7 (Lilás) acertos seguidos",
        given: "os efeitos ligados",
        when: "atingo 2, 3, 5 e 7 acertos seguidos",
        then: "o selo, o pavio na barra e o botão Responder trocam para Ouro, Menta, Céu e Lilás",
        status: "PENDING",
      },
      {
        id: "gh-30-2-3",
        title: "Devolutiva minimizada no acerto e inteira no erro",
        given: "os efeitos ligados",
        when: "acerto uma questão",
        then: "a devolutiva abre minimizada com a explicação a um toque; quando erro, abre inteira na explicação",
        status: "PENDING",
      },
    ],
    tasks: [
      {
        id: "t-30-2-1",
        title: "web: lib/sequencia.ts puro (cálculo de sequência, degraus e limiares 2, 3, 5, 7)",
        layer: "WEB",
        status: "TODO",
        assignedAgent: "@Coder-Agent",
        targetFile: "apps/web/src/lib/sequencia.ts",
      },
      {
        id: "t-30-2-2",
        title: "web: tokens dos 4 degraus em estilo.css (Ouro, Menta, Céu, Lilás) com contraste medido",
        layer: "WEB",
        status: "TODO",
        assignedAgent: "@Coder-Agent",
        targetFile: "apps/web/src/styles/estilo.css",
      },
      {
        id: "t-30-2-3",
        title: "web: components/Chama.tsx em vetor (3 camadas) + selo e pavio no CabecalhoDaRodada",
        layer: "WEB",
        status: "TODO",
        assignedAgent: "@Coder-Agent",
        targetFile: "apps/web/src/components/Chama.tsx",
      },
    ],
    files: [
      {
        path: "prototipos/sessao-tatil/css/chama.css",
        status: "A",
        linesAdded: 325,
        linesRemoved: 0,
        diffSnippet: [
          "+ /* A chama em vetor, a tela do fogo e a rodada no jeito do adesivo (traço e sombra dura) */",
          "+ /* Degraus: 2 (Ouro), 3 (Menta), 5 (Céu), 7 (Lilás) — sem vermelho */",
        ],
      },
      {
        path: "prototipos/sessao-tatil/css/chama-responder.css",
        status: "A",
        linesAdded: 171,
        linesRemoved: 0,
        diffSnippet: [
          "+ /* O botão de responder segue o flow: levanta de 4 a 7px conforme o degrau e acende com a chama */",
        ],
      },
    ],
    schemaImpact: ["Sem alteração de banco/API (cálculo derivado das respostas da rodada)."],
    screens: [
      {
        id: "scr-rodada-chama",
        title: "Rodada em Sequência — Conceito Chama (rodada.html)",
        subtitle: "Teste os degraus 2 (Ouro), 3 (Menta), 5 (Céu) e 7 (Lilás) ao vivo",
        url: "http://localhost:5210/rodada.html?conceito=chama",
      },
    ],
    comments: [
      {
        id: "c-30-2-1",
        timestamp: "Commit 2fbbb40",
        author: "@UX-Prototyper",
        message:
          "feat(prototipos): o botão de responder segue o flow, e o contorno do fogo sem pontilhado.",
      },
    ],
  },
  {
    id: "story-30-3",
    code: "30.3 (C88)",
    cardCode: "C88",
    title: "O fogo (MuroDeChamas WebGL), o carimbo de degrau e o resfriamento com vapor",
    waveNumber: 30,
    epicTitle: "Onda 30 · A Rodada Tátil",
    storyPoints: 8,
    column: "BACKLOG",
    activeAgent: "@Coder-Agent",
    worktreePath: ".claude/worktrees/sessao-tatil",
    branchName: "worktree-sessao-tatil",
    asA: "quem está em sequência",
    iWant:
      "ver a tela esquentar comigo com o fogo no pé da tela, o carimbo do degrau ('Em flow', 'Pegando fogo', 'Imparável') e o fogo que apaga com vapor quando erro",
    soThat: "o bom momento tenha tamanho e o erro não vire castigo",
    originEvidence: "Protótipo Chama em intensidade Média e Máxima (prototipos/sessao-tatil/js/fogo.js)",
    opportunityTitle: "O3: Quem estuda some depois de alguns dias",
    gherkinScenarios: [
      {
        id: "gh-30-3-1",
        title: "Muro de chamas atrás das peças sem cobrir enunciado ou alternativas",
        given: "os efeitos em 'Médios' e dois acertos seguidos",
        when: "o muro de chamas sobe no pé da tela",
        then: "nenhuma chama, raio ou fagulha passa por cima do enunciado, das alternativas ou do botão",
        status: "PENDING",
      },
      {
        id: "gh-30-3-2",
        title: "Resfriamento com nuvens de vapor ao errar em sequência",
        given: "a sequência em 2 ou mais",
        when: "erro uma questão",
        then: "o fogo perde a cor para cinza, murcha devagar e apaga com nuvens de vapor, sem texto de quebra",
        status: "PENDING",
      },
      {
        id: "gh-30-3-3",
        title: "Sossego automático após 8 segundos sem resposta (RNF-30a / WCAG 2.2.2)",
        given: "o fogo aceso na rodada",
        when: "passam 8 segundos sem resposta",
        then: "o fogo, as fagulhas e as chamas param onde estão até a próxima resposta",
        status: "PENDING",
      },
    ],
    tasks: [
      {
        id: "t-30-3-1",
        title: "web: shader WebGL puro e MuroDeChamas carregados via importação dinâmica (RNF-30c)",
        layer: "WEB",
        status: "TODO",
        assignedAgent: "@Coder-Agent",
        targetFile: "apps/web/src/components/MuroDeChamas.tsx",
      },
      {
        id: "t-30-3-2",
        title: "web: motor de partículas em canvas único (retalhos, fagulhas, vapor e canhões)",
        layer: "WEB",
        status: "TODO",
        assignedAgent: "@Coder-Agent",
        targetFile: "apps/web/src/lib/particulas.ts",
      },
      {
        id: "t-30-3-3",
        title: "web: carimbo de degrau, resfriamento e hook useSossego (8s)",
        layer: "WEB",
        status: "TODO",
        assignedAgent: "@Coder-Agent",
        targetFile: "apps/web/src/lib/useSossego.ts",
      },
    ],
    files: [
      {
        path: "prototipos/sessao-tatil/js/fogo.js",
        status: "A",
        linesAdded: 297,
        linesRemoved: 0,
        diffSnippet: [
          "+ // O muro de chamas: shader WebGL puro com línguas em bico, 4 faixas chapadas e contorno",
          "+ // Usa gl.scissor e derivada com teto (passo) para contorno limpo sem pontilhado",
        ],
      },
      {
        path: "prototipos/sessao-tatil/js/particulas.js",
        status: "A",
        linesAdded: 261,
        linesRemoved: 0,
        diffSnippet: [
          "+ // Motor de partículas com teto de 260, dorme sem partículas no ar ou no sossego (8s)",
        ],
      },
    ],
    schemaImpact: ["Importação dinâmica (chunk separado): zero impacto no bundle inicial (<15 kB gzip)."],
    screens: [
      {
        id: "scr-fogo",
        title: "Muro de Chamas, Carimbo e Resfriamento (rodada.html)",
        subtitle: "Use a barra de teste da direita no protótipo para testar Acerto, Subir Nível e Erro",
        url: "http://localhost:5210/rodada.html?conceito=chama",
      },
    ],
    comments: [
      {
        id: "c-30-3-1",
        timestamp: "Commit c981200",
        author: "@UX-Prototyper",
        message:
          "feat(prototipos): a intensidade em três jeitos de mostrar a sequência (Sutil, Média, Máxima).",
      },
    ],
  },
  {
    id: "story-30-4",
    code: "30.4 (C89)",
    cardCode: "C89",
    title: "O fim da rodada (Medalha com contagem, Cortina da Perfeita e Canhões)",
    waveNumber: 30,
    epicTitle: "Onda 30 · A Rodada Tátil",
    storyPoints: 5,
    column: "BACKLOG",
    activeAgent: "@Coder-Agent",
    worktreePath: ".claude/worktrees/sessao-tatil",
    branchName: "worktree-sessao-tatil",
    asA: "quem terminou uma rodada",
    iWant:
      "ver o resultado chegar do tamanho do que fiz, com a medalha e a chama do degrau mais alto a que cheguei, o placar contando e a festa quando fui bem",
    soThat: "o fim seja a recompensa da rodada",
    originEvidence: "Protótipo de fim de rodada aprovado (prototipos/sessao-tatil/js/resultado.js)",
    opportunityTitle: "O3: Quem estuda some depois de alguns dias",
    gherkinScenarios: [
      {
        id: "gh-30-4-1",
        title: "Medalha com a chama na cor do degrau mais alto da rodada",
        given: "cheguei a 2 seguidas ou mais durante a rodada",
        when: "o resultado é exibido",
        then: "a chama grande aparece atrás da medalha na cor do degrau mais alto atingido",
        status: "PENDING",
      },
      {
        id: "gh-30-4-2",
        title: "Cortina de fogo e carimbo 'Perfeita!' em 100% de acerto",
        given: "terminei uma rodada perfeita com efeitos em Médios ou Máximos",
        when: "a última questão é respondida",
        then: "o fogo sobe e toma a tela por 1,2s com o carimbo 'Perfeita!' e os canhões de confete",
        status: "PENDING",
      },
    ],
    tasks: [
      {
        id: "t-30-4-1",
        title: "web: medalha, contagem e chama do degrau máximo em ResultadoDaRodada",
        layer: "WEB",
        status: "TODO",
        assignedAgent: "@Coder-Agent",
        targetFile: "apps/web/src/screens/ResultadoDaRodada.tsx",
      },
      {
        id: "t-30-4-2",
        title: "web: cortina da rodada perfeita e canhões laterais (>=70%)",
        layer: "WEB",
        status: "TODO",
        assignedAgent: "@Coder-Agent",
        targetFile: "apps/web/src/components/CortinaPerfeita.tsx",
      },
    ],
    files: [
      {
        path: "prototipos/sessao-tatil/js/resultado.js",
        status: "A",
        linesAdded: 128,
        linesRemoved: 0,
        diffSnippet: [
          "+ // O fim da rodada em três tempos: preparar, revelar medalha contando até o placar e bater o título",
        ],
      },
      {
        path: "prototipos/sessao-tatil/js/conceitos/chama-fim.js",
        status: "A",
        linesAdded: 75,
        linesRemoved: 0,
        diffSnippet: [
          "+ // A cortina da rodada perfeita (1,2s) e os canhões dos cantos inferiores",
        ],
      },
    ],
    schemaImpact: ["Evento Umami 'rodada-perfeita' quando aplicável."],
    screens: [
      {
        id: "scr-resultado",
        title: "Resultado e Cortina Perfeita (rodada.html)",
        subtitle: "No painel lateral do protótipo, clique em 'Fim (Perfeita)' ou 'Fim (70%)'",
        url: "http://localhost:5210/rodada.html?conceito=chama",
      },
    ],
    comments: [],
  },
  {
    id: "story-prototipo-30",
    code: "PROT-30",
    cardCode: "ESTUDO",
    title: "Estudo & Protótipo Jogável da Rodada Tátil (Conceito Chama Aprovado)",
    waveNumber: 30,
    epicTitle: "Onda 30 · A Rodada Tátil",
    storyPoints: 5,
    column: "QA_REVIEW",
    activeAgent: "@Falcão (PO/QA)",
    worktreePath: ".claude/worktrees/sessao-tatil",
    branchName: "worktree-sessao-tatil",
    asA: "Product Owner (Falcão)",
    iWant:
      "jogar e validar na prática os efeitos de chama, botão no flow, resfriamento e cortina de fim de rodada antes de migrar para os componentes React",
    soThat: "as decisões visuais e táteis estejam 100% fechadas antes da codificação de produção",
    originEvidence:
      "\"As telas estão completas e belíssimas. Do jeito que está os efeitos, acho que pode ser o nível de efeitos médios, que será o nosso default também.\"",
    opportunityTitle: "O3: Quem estuda some depois de alguns dias",
    gherkinScenarios: [
      {
        id: "gh-prot-1",
        title: "Três páginas estáticas jogáveis sem tocar no build de produção",
        given: "o servidor local em prototipos/sessao-tatil (porta 5210)",
        when: "o dono joga index.html, rodada.html e haptica.html",
        then: "aprova o Conceito Chama em intensidade média como padrão da Onda 30",
        status: "PASSED",
        durationMs: 10,
      },
    ],
    tasks: [
      {
        id: "t-prot-1",
        title: "Estudo teórico e comparativo (index.html)",
        layer: "VITRINE",
        status: "DONE",
        assignedAgent: "@UX-Researcher",
        targetFile: "prototipos/sessao-tatil/index.html",
      },
      {
        id: "t-prot-2",
        title: "Protótipo jogável da Rodada Tátil (rodada.html + shaders + som)",
        layer: "VITRINE",
        status: "DONE",
        assignedAgent: "@Coder-Agent",
        targetFile: "prototipos/sessao-tatil/rodada.html",
      },
      {
        id: "t-prot-3",
        title: "Laboratório de padrões de vibração (haptica.html)",
        layer: "VITRINE",
        status: "DONE",
        assignedAgent: "@Coder-Agent",
        targetFile: "prototipos/sessao-tatil/haptica.html",
      },
    ],
    files: [
      {
        path: "prototipos/sessao-tatil/index.html",
        status: "A",
        linesAdded: 397,
        linesRemoved: 0,
        diffSnippet: ["+ <!-- O estudo completo da Rodada Tátil (Onda 30) -->"],
      },
      {
        path: "prototipos/sessao-tatil/rodada.html",
        status: "A",
        linesAdded: 84,
        linesRemoved: 0,
        diffSnippet: ["+ <!-- A rodada jogável: Conceito Chama, Concreto, Rasante e Hoje -->"],
      },
      {
        path: "prototipos/sessao-tatil/haptica.html",
        status: "A",
        linesAdded: 122,
        linesRemoved: 0,
        diffSnippet: ["+ <!-- Laboratório de vibração e vibrômetro -->"],
      },
    ],
    schemaImpact: ["Fora do build e da imagem de produção (pasta prototipos/sessao-tatil/)."],
    screens: [
      {
        id: "scr-prot-rodada",
        title: "1. Rodada Jogável — Conceito Chama (rodada.html)",
        subtitle: "Interaja ao vivo com as questões, o fogo e o painel de teste",
        url: "http://localhost:5210/rodada.html?conceito=chama",
      },
      {
        id: "scr-prot-estudo",
        title: "2. O Estudo Completo (index.html)",
        subtitle: "Fundamentação, escada de níveis, cores e decisões",
        url: "http://localhost:5210/index.html",
      },
      {
        id: "scr-prot-haptica",
        title: "3. Laboratório Háptico & Vibrômetro (haptica.html)",
        subtitle: "Teste cada pulso e compare o antes vs depois",
        url: "http://localhost:5210/haptica.html",
      },
    ],
    comments: [
      {
        id: "c-prot-1",
        timestamp: "Commit a40be63",
        author: "@Falcão",
        message:
          "Protótipo aprovado! Intensidade média será o padrão. Ideia futura anotada no backlog: levar a pegada de traço e sombra dura para o resto do app.",
      },
    ],
  },
];
