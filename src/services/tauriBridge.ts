import { Channel, invoke } from "@tauri-apps/api/core";
export interface TerminalExecOutput {
  command: string;
  cli_engine: string;
  cwd: string;
  blocked_by_guardrail: boolean;
  violated_rule: string | null;
  stdout: string;
  stderr: string;
  exit_code: number;
  compiled_context_xml: string;
}

export interface LiveWorktreeFileStatus {
  status_code: string;
  path: string;
}

export interface LiveModifiedFileEntry {
  path: string;
  folder: string;
  file_name: string;
  status_code: string;
  is_dirty: boolean;
  lines_count: number;
  seconds_ago: number;
}

export interface LiveFolderGroup {
  folder: string;
  dirty_count: number;
  total_count: number;
  min_seconds_ago: number;
  files: LiveModifiedFileEntry[];
}

export interface LiveParsedTask {
  id: string;
  story_id: string;
  layer: string;
  title: string;
  checked_in_markdown: boolean;
  status: "DONE" | "IN_PROGRESS" | "TODO";
  primary_file: string;
  matched_files: LiveModifiedFileEntry[];
}

export interface LiveParsedScenario {
  id: string;
  title: string;
  given: string;
  when: string;
  then: string;
  status: "PASSED" | "FAILED" | "PENDING" | "MANUAL";
  reason: string;
  tests: string[];
}

export interface LiveStoryTelemetry {
  story_id: string;
  title: string;
  card_code: string;
  kanban_column: "BACKLOG" | "TDD_RED" | "CODING_GREEN" | "QA_REVIEW" | "HUMAN_APPROVAL" | "DONE";
  active_step: string;
  active_agent_label: string;
  scenarios_passed: number;
  scenarios_total: number;
  scenarios: LiveParsedScenario[];
  tasks: LiveParsedTask[];
  touched_files: LiveModifiedFileEntry[];
}

export interface LiveWorktreeSnapshot {
  worktree_path: string;
  branch: string;
  base_ref: string;
  recent_commits: string[];
  uncommitted_files: LiveWorktreeFileStatus[];
  committed_files_vs_main: LiveWorktreeFileStatus[];
  wave_id: string;
  wave_title: string;
  diary_dir: string;
  active_workflow_step: string;
  completed_workflow_steps: string[];
  story_steps_done: number;
  story_steps_total: number;
  pr_url: string;
  pr_merged: boolean;
  active_file_path: string;
  active_file_seconds_ago: number;
  recent_modified_files: LiveModifiedFileEntry[];
  folder_groups: LiveFolderGroup[];
  stories_telemetry: LiveStoryTelemetry[];
}

export interface WorktreeEntry {
  path: string;
  name: string;
  branch: string;
  head: string;
  wave_id: string;
  diary_updated_secs_ago: number | null;
  suggested: boolean;
  repo_name: string;
}

/** Uma sessão do Claude Code aberta na máquina, achada pelo Rust sem configuração. */
export interface SessaoAoVivo {
  pid: number;
  session_id: string;
  name: string;
  kind: string;
  folder: string;
  worktree_root: string;
  worktree_name: string;
  repo_path: string;
  repo_name: string;
  branch: string;
  state: "TRABALHANDO" | "ESPERANDO_VOCE" | "PARADA" | "DESCONHECIDO";
  /** O que a sessão espera de você, em palavras ("uma permissão"); vazio quando não espera. */
  waiting_for: string;
  state_secs_ago: number | null;
  activity_secs_ago: number | null;
  title: string;
  last_prompt: string;
  last_text: string;
  recent_actions: AcaoDaSessao[];
  edited_files: ArquivoDaSessao[];
  pr_urls: string[];
  /** Os workflows em segundo plano da sessão, com os agentes rodando. */
  workflows?: WorkflowAoVivo[];
  /** Os subagentes que mexeram na última hora, do mais recente para o mais antigo. */
  subagents?: SubagenteAoVivo[];
}

/** Uma sessão do Claude Code do projeto aberto que terminou há pouco (ver `encerradas.rs`). */
export interface SessaoEncerrada {
  session_id: string;
  /** A pasta em que ela começou, de onde o `claude --resume` a acha. */
  folder: string;
  worktree_root: string;
  worktree_name: string;
  branch: string;
  title: string;
  last_prompt: string;
  /** Há quanto tempo a conversa mexeu pela última vez. */
  secs_ago: number | null;
  /** A pasta de config do Claude Code da conversa; vazia quando é a padrão. */
  config_dir: string;
}

/** Um subagente que a sessão lançou. */
export interface SubagenteAoVivo {
  id: string;
  agent_type: string;
  description: string;
  depth: number;
  background: boolean;
  running: boolean;
  activity_secs_ago: number | null;
  /** O passo atual, só de quem roda. */
  last_action: AcaoDaSessao | null;
}

export interface AcaoDaSessao {
  tool: string;
  target: string;
  secs_ago: number | null;
  /** O resultado ainda não voltou: está rodando agora. */
  running?: boolean;
}

export interface ArquivoDaSessao {
  path: string;
  inside_worktree: boolean;
  secs_ago: number | null;
}

export interface AgenteAoVivo {
  agent_id: string;
  label: string;
  phase: string;
  /** A worktree em que o agente trabalha, que pode não ser a da sessão. */
  worktree_root?: string;
  worktree_name?: string;
  activity_secs_ago: number | null;
  recent_actions: AcaoDaSessao[];
  edited_files: ArquivoDaSessao[];
  last_text: string;
}

export interface WorkflowAoVivo {
  id: string;
  phase: string;
  agents_running: AgenteAoVivo[];
  agents_done: number;
  agents_failed: number;
  activity_secs_ago: number | null;
}

export interface VaultFileEntry {
  name: string;
  relative_path: string;
  is_dir: boolean;
  git_status: string | null;
}

export type CodeViewMode = "code" | "diff" | "diary";

export function isTauriEnvironment(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export async function listWorktrees(): Promise<WorktreeEntry[]> {
  if (!isTauriEnvironment()) return [];
  try {
    return await invoke<WorktreeEntry[]>("list_worktrees_command");
  } catch {
    return [];
  }
}

/** Um arquivo que mais de uma worktree do repositório está mudando. */
export interface ArquivoEmComum {
  path: string;
  worktrees: string[];
  /** O merge dos commits já dá conflito neste arquivo. */
  certo?: boolean;
}

/** Os arquivos em comum entre as worktrees do repositório da pasta. */
export async function listConflicts(repoPath: string | null): Promise<ArquivoEmComum[]> {
  if (!isTauriEnvironment()) return [];
  try {
    return await invoke<ArquivoEmComum[]>("list_conflicts_command", { repoPath });
  } catch {
    return [];
  }
}

/** O projeto aberto (a pasta escolhida em "Abrir pasta") e os abertos por último. */
export interface Projeto {
  nome: string;
  raiz: string;
}

export interface Projetos {
  atual: Projeto | null;
  recentes: Projeto[];
}

export async function listarProjetos(): Promise<Projetos> {
  if (!isTauriEnvironment()) return { atual: null, recentes: [] };
  try {
    return await invoke<Projetos>("list_projects_command");
  } catch {
    return { atual: null, recentes: [] };
  }
}

/** Abre a janela do macOS para escolher a pasta. Volta null quando a pessoa cancela. */
export function abrirPasta(): Promise<Projeto | null> {
  return invoke<Projeto | null>("open_folder_command");
}

export function reabrirProjeto(raiz: string): Promise<Projeto> {
  return invoke<Projeto>("reopen_project_command", { raiz });
}

/** Se a pasta lida tem um markdown na raiz (o CLAUDE.md, para o diagnóstico). */
export async function temMarkdownNaRaiz(nome: string, repoPath: string | null): Promise<boolean> {
  if (!isTauriEnvironment()) return false;
  try {
    await invoke<string>("read_markdown_command", { relativePath: nome, repoPath });
    return true;
  } catch {
    return false;
  }
}

/** Liga ou desliga a notificação do sistema e o som dela. */
export async function setAvisos(avisar: boolean, som: boolean): Promise<void> {
  if (!isTauriEnvironment()) return;
  try {
    await invoke("set_avisos_command", { avisar, som });
  } catch {
    // Sem o Rust, não há aviso para ligar.
  }
}

/** As sessões do Claude Code abertas na máquina. No navegador não há como achá-las. */
export async function listSessions(): Promise<SessaoAoVivo[]> {
  if (!isTauriEnvironment()) return [];
  try {
    return await invoke<SessaoAoVivo[]>("list_sessions_command");
  } catch {
    return [];
  }
}

/** As sessões do projeto aberto que terminaram há pouco. */
export async function listarEncerradas(): Promise<SessaoEncerrada[]> {
  if (!isTauriEnvironment()) return [];
  try {
    return await invoke<SessaoEncerrada[]>("list_closed_sessions_command");
  } catch {
    return [];
  }
}

export async function listDocs(repoPath: string | null): Promise<VaultFileEntry[]> {
  if (!isTauriEnvironment()) return [];
  try {
    return await invoke<VaultFileEntry[]>("list_vault_files_command", { repoPath });
  } catch {
    return [];
  }
}

export async function inspectLiveWorktree(repoPath: string | null): Promise<LiveWorktreeSnapshot | null> {
  if (!isTauriEnvironment()) return null;
  try {
    return await invoke<LiveWorktreeSnapshot>("inspect_live_worktree_command", { repoPath });
  } catch {
    return null;
  }
}

export async function readLiveWorktreeFile(
  relativePath: string,
  viewMode: CodeViewMode,
  repoPath: string | null,
): Promise<string> {
  if (!isTauriEnvironment()) {
    return "// Modo navegador: abra a janela do Tauri para ler os arquivos da worktree.";
  }
  try {
    return await invoke<string>("read_worktree_file_command", { relativePath, viewMode, repoPath });
  } catch (erro) {
    return `// Não foi possível ler o arquivo da worktree: ${String(erro)}`;
  }
}

export function buildContextXmlLocal(
  productVision: string,
  personaName: string,
  opportunityTitle: string,
  doesNotList: string[],
  activeGherkin: string,
): string {
  const guardrails = doesNotList
    .map((r) => `    - PROIBIDO: ${r.replace(/\s*\[bloqueia:[^\]]*\]/i, "").trim()}`)
    .join("\n");
  return `<project_context>
  <product_vision>${productVision}</product_vision>
  <strict_negative_scope_guardrails>
${guardrails}
  </strict_negative_scope_guardrails>
  <traceability_lineage>
    <persona name="${personaName}" />
    <opportunity>${opportunityTitle}</opportunity>
  </traceability_lineage>
  <executable_specification_gherkin>
    ${activeGherkin}
  </executable_specification_gherkin>
</project_context>`;
}

export async function executeTerminalCommand(
  commandLine: string,
  cliEngine: string,
  productVision: string,
  personaName: string,
  opportunityTitle: string,
  doesNotList: string[],
  activeGherkin: string,
  repoPath: string | null,
): Promise<TerminalExecOutput> {
  const falha = (mensagem: string): TerminalExecOutput => ({
    command: commandLine,
    cli_engine: cliEngine,
    cwd: repoPath ?? "",
    blocked_by_guardrail: false,
    violated_rule: null,
    stdout: "",
    stderr: mensagem,
    exit_code: 1,
    compiled_context_xml: buildContextXmlLocal(productVision, personaName, opportunityTitle, doesNotList, activeGherkin),
  });
  // Antes, fora do Tauri ou com erro na chamada, a tela dizia "Executado" com código 0.
  if (!isTauriEnvironment()) return falha("Modo navegador: nada foi executado. Abra a janela do Tauri.");
  try {
    return await invoke<TerminalExecOutput>("run_terminal_command", {
      commandLine,
      cliEngine,
      productVision,
      personaName,
      opportunityTitle,
      doesNotList,
      activeGherkin,
      repoPath,
    });
  } catch (erro) {
    return falha(`Falha ao chamar o terminal: ${String(erro)}`);
  }
}

export interface OrbStackVmInfo {
  name: string;
  state: string;
  distro: string;
  arch: string;
  size: string;
  ip: string;
  active_processes: string[];
}

export interface OrbStackContainerInfo {
  id: string;
  name: string;
  image: string;
  status: string;
}

export interface TestExecutionSubItem {
  index_label: string;
  suite_or_project: string;
  file_path: string;
  title: string;
  status: "RUNNING" | "PASSED" | "FAILED" | "SKIPPED";
}

export interface TestQueueRunItem {
  id: string;
  title: string;
  command: string;
  source_step: string;
  status: "RUNNING" | "PASSED" | "FAILED" | "QUEUED" | "UNKNOWN";
  summary_badge: string;
  age_label: string;
  raw_output: string;
  sub_tests: TestExecutionSubItem[];
}

export interface OrbStackAndTestsSnapshot {
  active_step: string;
  is_running_tests_now: boolean;
  vms: OrbStackVmInfo[];
  containers: OrbStackContainerInfo[];
  live_processes: string[];
  test_queue: TestQueueRunItem[];
}

export async function inspectOrbStackAndTests(repoPath: string | null): Promise<OrbStackAndTestsSnapshot | null> {
  if (!isTauriEnvironment()) return null;
  try {
    return await invoke<OrbStackAndTestsSnapshot>("inspect_orbstack_and_tests_command", { repoPath });
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------------------
// Terminal integrado (PTY)
// ---------------------------------------------------------------------------------------

export async function abrirTerminal(
  repoPath: string | null,
  colunas: number,
  linhas: number,
  aoReceber: (bytes: Uint8Array) => void,
): Promise<number> {
  // O Rust manda bytes crus; o Tauri entrega um ArrayBuffer (bloco pequeno por eval, bloco
  // grande pelo fetch). O xterm.js decodifica o UTF-8 mesmo partido entre dois blocos.
  const canal = new Channel<unknown>();
  canal.onmessage = (dados) => {
    if (dados instanceof ArrayBuffer) aoReceber(new Uint8Array(dados));
    else if (ArrayBuffer.isView(dados)) aoReceber(new Uint8Array(dados.buffer, dados.byteOffset, dados.byteLength));
    else if (Array.isArray(dados)) aoReceber(Uint8Array.from(dados as number[]));
    else if (typeof dados === "string") aoReceber(new TextEncoder().encode(dados));
  };
  return invoke<number>("pty_spawn", { repoPath, cols: colunas, rows: linhas, onData: canal });
}

export function escreverNoTerminal(id: number, dados: string): Promise<void> {
  return invoke("pty_write", { id, data: dados });
}

export function redimensionarTerminal(id: number, colunas: number, linhas: number): Promise<void> {
  return invoke("pty_resize", { id, cols: colunas, rows: linhas });
}

export function fecharTerminal(id: number): Promise<void> {
  return invoke("pty_kill", { id });
}

export function gravarContextoDoAgente(xml: string): Promise<string> {
  return invoke<string>("pty_context_file", { xml });
}
