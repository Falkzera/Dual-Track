// Pauta fixa da Onda 30 do Falcão Questões. Fica só como demonstração para o modo
// navegador (sem o Tauri), quando o painel não tem o mapa e o diário para montar a pauta.
import type { VoiceValidationItem } from "../lib/voz/pauta";

export const PAUTA_ONDA_30: VoiceValidationItem[] = [
  {
    id: "v-job-o3",
    category: "JOB_STORY",
    categoryLabel: "Job Story · O3",
    code: "JOB-30",
    title:
      "Sentir o ritmo dos acertos para não abandonar o estudo após poucos dias",
    spokenScript:
      "Fala Falcão! Vamos validar os requisitos da Onda 30 em formato de ligação rápida. Primeiro ponto, o Job principal e a Oportunidade O3: Quando o concurseiro estuda por questões no celular, ele quer sentir no corpo que acertou e ver a tela esquentar quando emplaca acertos seguidos, para terminar mais rodadas e voltar nos dias seguintes. Esse Job e a hipótese de negócio estão aprovados?",
    gherkinDetailScript:
      "A métrica de sucesso deste Job em docs/00-produto.md é aumentar o número de rodadas terminadas por pessoa na semana e a retenção no sétimo dia, validado qualitativamente pelas 5 entrevistas do roteiro C85.",
    summaryPoints: [
      "Quando: Estudo diário por questões no celular (PWA).",
      "Quero: Resposta tátil/sonora imediata + sequência que esquenta a tela.",
      "Para: Engajar no ritmo da rodada e manter o hábito de estudo.",
    ],
    status: "PENDING",
  },
  {
    id: "v-guardrails",
    category: "GUARDRAILS",
    categoryLabel: "É / Não É / Faz / Não Faz",
    code: "GUARDRAILS",
    title:
      "Efeitos médios por padrão, 4 cores (sem vermelho) e zero mudança em API/Banco",
    spokenScript:
      "Segundo ponto, as decisões de escopo que valem acima do protótipo: O nível de Efeitos Médios vem ligado por padrão com som e vibração. Os 4 degraus usam Ouro, Menta, Céu e Lilás, sem usar vermelho para não passar sensação negativa de perda. E a onda não toca em API, banco de dados nem schema. Você aprova essas restrições?",
    gherkinDetailScript:
      "Requisitos não funcionais atrelados: RNF-30a desliga qualquer animação com reduzir movimento e sossega após 8 segundos; RNF-30c exige pacote inicial crescendo menos de 15 kilobytes com importação dinâmica do WebGL.",
    summaryPoints: [
      "Default: Efeitos Médios + Som + Vibração ligados.",
      "Paleta de 4 degraus: Ouro (2), Menta (3), Céu (5) e Lilás (7) — sem vermelho.",
      "Escopo blindado: Zero alteração em API, banco ou schema.",
    ],
    status: "PENDING",
  },
  {
    id: "v-30-1",
    category: "STORY_MAP",
    categoryLabel: "Story Map · Passo 1",
    code: "30.1 (C86)",
    title:
      "A vibração e o som da resposta, com as preferências (/conta/preferencias)",
    spokenScript:
      "Terceiro ponto, História 30.1, cartão C86: A vibração e o som da resposta, mais a tela de preferências em conta preferências. Ao acertar, o celular dá dois toques curtos e som limpo; ao errar, um toque curto e som grave abafado. No iPhone, avisa que a vibração do navegador não funciona no iOS. Tudo certo na 30.1?",
    gherkinDetailScript:
      "Cenários principais da 30.1: Em reduzir movimento, os interruptores mudam sozinhos para Sutis e sem vibração no primeiro acesso, mas respeitam escolha manual posterior salva no aparelho.",
    summaryPoints: [
      "Acerto: 2 pulsos táteis curtos + som limpo (Web Audio API).",
      "Erro: 1 pulso curto + som grave abafado.",
      "10 cenários Gherkin • 6 tasks concluídas na worktree.",
    ],
    status: "PENDING",
  },
  {
    id: "v-30-2",
    category: "STORY_MAP",
    categoryLabel: "Story Map · Passo 2",
    code: "30.2 (C87)",
    title:
      "A sequência na rodada (Selo, Pavio, Cores Ouro/Menta/Céu/Lilás e Botão em Flow)",
    spokenScript:
      "Quarto ponto, História 30.2, cartão C87: A sequência na rodada. No primeiro acerto o selo nasce discreto. A partir de 2 seguidas, o selo acende em Ouro com pavio e o botão Responder ganha chama. Em 3 vai para Menta, em 5 Céu, em 7 Lilás. Ao errar em sequência, esfria sem vermelho. Após 8 segundos parado, sossega sozinho. Validado?",
    gherkinDetailScript:
      "Cenários principais da 30.2: Ao abrir o gabarito ou explicação, o sossego de 8 segundos pausa para o aluno ler com calma. E o pacote inicial da sessão não importa WebGL nem partículas.",
    summaryPoints: [
      "Progressão: 1 discreto → 2 Ouro → 3 Menta → 5 Céu → 7+ Lilás.",
      "Sossego automático após 8s sem toque (pausado durante leitura do gabarito).",
      "16 cenários Gherkin • 7 tasks concluídas na worktree.",
    ],
    status: "PENDING",
  },
  {
    id: "v-30-3",
    category: "STORY_MAP",
    categoryLabel: "Story Map · Passo 3",
    code: "30.3 (C88)",
    title:
      "O fogo (MuroDeChamas WebGL), o carimbo de degrau e o resfriamento com vapor",
    spokenScript:
      "Quinto ponto, História 30.3, cartão C88: O fogo no pé da tela com MuroDeChamas em WebGL puro, o carimbo do degrau e o resfriamento com vapor. Nos efeitos Sutis nada disso liga; nos Médios liga fogo, carimbo e vapor; nos Máximos adiciona raios e canhões de confete na subida de degrau. Está de acordo?",
    gherkinDetailScript:
      "Cenários principais da 30.3: Se o aparelho perder contexto WebGL ou cair abaixo de 45 quadros por segundo no começo da rodada, o MuroDeChamas desliga sozinho e a rodada segue limpa em CSS.",
    summaryPoints: [
      "Shader WebGL carregado sob demanda (importação dinâmica) a partir de 3 seguidas.",
      "Fallback automático se perder contexto WebGL ou cair FPS (< 45fps).",
      "12 cenários Gherkin • 7 tasks concluídas na worktree.",
    ],
    status: "PENDING",
  },
  {
    id: "v-30-4",
    category: "STORY_MAP",
    categoryLabel: "Story Map · Passo 4",
    code: "30.4 (C89)",
    title:
      "O fim da rodada (Medalha com contagem, Cortina Perfeita e Canhões)",
    spokenScript:
      "Sexto e último ponto, História 30.4, cartão C89: Ao terminar a rodada, o placar vem numa medalha que conta de zero até os acertos, com a chama atrás na cor do maior degrau atingido na rodada. Com 70% ou mais de acerto disparam os canhões de confete, e na rodada 100% perfeita sobe a cortina de fogo com o carimbo Perfeita. Fecha os requisitos da Onda 30?",
    gherkinDetailScript:
      "Cenários principais da 30.4: Com menos de 70% de acerto não há confete, apenas a medalha. Com reduzir movimento ligado, o resultado aparece pronto sem contagem nem cortina. E na rodada perfeita o Umami recebe o evento rodada-perfeita.",
    summaryPoints: [
      "Medalha com `useContagem` e chama do degrau máximo alcançado na sessão.",
      "Canhões de confete (>= 70% de acerto) e Cortina de Fogo na rodada perfeita (100%).",
      "10 cenários Gherkin • Em construção ativa agora na worktree.",
    ],
    status: "PENDING",
  },
];
