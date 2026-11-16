export type AppMode = "terminal" | "requisitos" | "ondas" | "kanban";
export type CliEngine = "claude" | "codex" | "agy" | "gemini";
export type KanbanColumnId =
  | "BACKLOG"
  | "TDD_RED"
  | "CODING_GREEN"
  | "QA_REVIEW"
  | "HUMAN_APPROVAL"
  | "DONE";

export interface CsdItem {
  id: string;
  category: "CERTAINTY" | "SUPPOSITION" | "DOUBT";
  content: string;
  evidenceRef: string;
}

export interface OpportunityNode {
  id: string;
  title: string;
  evidenceQuote: string;
  linkedSolutions: { id: string; title: string; storyCode: string }[];
}

export interface PersonaProfile {
  id: string;
  name: string;
  proportion: string;
  summary: string;
  scales: { label: string; leftPole: string; rightPole: string; positionPercent: number }[];
  jobStory: {
    whenSituation: string;
    wantMotivation: string;
    soThatOutcome: string;
  };
}

export interface WaveFeature {
  id: string;
  title: string;
  waveNumber: 30 | 7 | 9;
  effort: 1 | 2 | 3;
  businessValue: 1 | 2 | 3;
  uxValue: 1 | 2 | 3;
  confidence: "GREEN" | "YELLOW" | "RED";
  opportunityNodeId: string;
  storyCodes: string[];
}

export interface GherkinScenario {
  id: string;
  title: string;
  given: string;
  when: string;
  then: string;
  /** MANUAL: o cenário não tem teste automático e depende de conferência na mão. */
  status: "PASSED" | "FAILED" | "PENDING" | "MANUAL";
  durationMs?: number;
  reason?: string;
  tests?: string[];
}

export interface TechnicalTask {
  id: string;
  title: string;
  layer: string;
  status: "DONE" | "IN_PROGRESS" | "TODO";
  assignedAgent: string;
  targetFile: string;
}

export interface FileDiffItem {
  path: string;
  status: "A" | "M" | "D" | "??";
  linesAdded: number;
  linesRemoved: number;
  diffSnippet: string[];
}

export interface AgentCommentItem {
  id: string;
  timestamp: string;
  author: string;
  isHuman?: boolean;
  message: string;
}

export interface ScreenPreviewOption {
  id: string;
  title: string;
  subtitle: string;
  url?: string;
}

export interface UserStoryCard {
  id: string;
  code: string;
  cardCode: string;
  title: string;
  waveNumber: number;
  epicTitle: string;
  storyPoints: number;
  column: KanbanColumnId;
  activeAgent: string;
  worktreePath: string;
  branchName: string;
  asA: string;
  iWant: string;
  soThat: string;
  originEvidence: string;
  opportunityTitle: string;
  gherkinScenarios: GherkinScenario[];
  tasks: TechnicalTask[];
  files: FileDiffItem[];
  schemaImpact: string[];
  screens: ScreenPreviewOption[];
  comments: AgentCommentItem[];
}

export interface TerminalLogEntry {
  id: string;
  command: string;
  engine: CliEngine;
  outputLines: string[];
  blockedByGuardrail?: boolean;
  violatedRule?: string;
  timestamp: string;
}
