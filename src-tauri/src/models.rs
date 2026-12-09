use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WaveFeatureInput {
    pub id: String,
    pub title: String,
    pub effort: u32,         // 1..=3
    pub business_value: u32, // 1..=3
    pub ux_value: u32,       // 1..=3
    pub confidence: String,  // "GREEN" | "YELLOW" | "RED"
    pub opportunity_node_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WaveValidationResult {
    pub is_valid: bool,
    pub feature_count: usize,
    pub red_count: usize,
    pub total_effort: u32,
    pub total_business_value: u32,
    pub total_ux_value: u32,
    pub rule_max_3_features: bool,
    pub rule_max_1_red: bool,
    pub rule_max_effort_5: bool,
    pub rule_positive_value: bool,
    pub rule_traceability_linked: bool,
    pub violations: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InterviewBiasLintResult {
    pub has_bias: bool,
    pub detected_triggers: Vec<String>,
    pub warning_message: Option<String>,
    pub suggested_rewrite: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GuardrailCheckResult {
    pub blocked: bool,
    pub violated_rule: Option<String>,
    pub compiled_context_xml: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultFileEntry {
    pub name: String,
    pub relative_path: String,
    pub is_dir: bool,
    pub git_status: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TerminalCommandResponse {
    pub command: String,
    pub cli_engine: String,
    pub cwd: String,
    pub blocked_by_guardrail: bool,
    pub violated_rule: Option<String>,
    pub stdout: String,
    pub stderr: String,
    pub exit_code: i32,
    pub compiled_context_xml: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveWorktreeFileStatus {
    pub status_code: String,
    pub path: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveModifiedFileEntry {
    pub path: String,
    pub folder: String,
    pub file_name: String,
    pub status_code: String,
    pub is_dirty: bool,
    pub lines_count: usize,
    pub seconds_ago: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveFolderGroup {
    pub folder: String,
    pub dirty_count: usize,
    pub total_count: usize,
    pub min_seconds_ago: u64,
    pub files: Vec<LiveModifiedFileEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveParsedTask {
    pub id: String,
    pub story_id: String,
    pub layer: String,
    pub title: String,
    pub checked_in_markdown: bool,
    pub status: String, // "DONE" | "IN_PROGRESS" | "TODO"
    pub primary_file: String,
    pub matched_files: Vec<LiveModifiedFileEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveParsedScenario {
    pub id: String,
    pub title: String,
    pub given: String,
    pub when: String,
    pub then: String,
    /// "PASSED" | "FAILED" | "PENDING" | "MANUAL" (sem teste automático, conferido na mão)
    pub status: String,
    /// O porquê do estado, como o diário registrou (vazio quando o cenário só está no mapa).
    pub reason: String,
    pub tests: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveStoryTelemetry {
    pub story_id: String, // "30.1", "31.2"...
    pub title: String,
    pub card_code: String, // "C86", ou vazio
    /// "BACKLOG" | "TDD_RED" | "CODING_GREEN" | "QA_REVIEW" | "HUMAN_APPROVAL" | "DONE"
    pub kanban_column: String,
    pub active_step: String, // ex: "30.2-2-construcao"
    pub active_agent_label: String,
    pub scenarios_passed: usize,
    pub scenarios_total: usize,
    pub scenarios: Vec<LiveParsedScenario>,
    pub tasks: Vec<LiveParsedTask>,
    pub touched_files: Vec<LiveModifiedFileEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveWorktreeSnapshot {
    pub worktree_path: String,
    pub branch: String,
    pub base_ref: String,
    pub recent_commits: Vec<String>,
    pub uncommitted_files: Vec<LiveWorktreeFileStatus>,
    pub committed_files_vs_main: Vec<LiveWorktreeFileStatus>,
    pub wave_id: String,
    pub wave_title: String,
    pub diary_dir: String,
    pub active_workflow_step: String,
    pub completed_workflow_steps: Vec<String>,
    pub story_steps_done: usize,
    pub story_steps_total: usize,
    pub pr_url: String,
    pub pr_merged: bool,
    pub active_file_path: String,
    pub active_file_seconds_ago: u64,
    pub recent_modified_files: Vec<LiveModifiedFileEntry>,
    pub folder_groups: Vec<LiveFolderGroup>,
    pub stories_telemetry: Vec<LiveStoryTelemetry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WorktreeEntry {
    pub path: String,
    pub name: String,
    pub branch: String,
    pub head: String,
    pub wave_id: String,
    pub diary_updated_secs_ago: Option<u64>,
    pub suggested: bool,
    /// O nome do repositório (a pasta da worktree principal), para agrupar na tela.
    pub repo_name: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OrbStackVmInfo {
    pub name: String,
    pub state: String,
    pub distro: String,
    pub arch: String,
    pub size: String,
    pub ip: String,
    pub active_processes: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OrbStackContainerInfo {
    pub id: String,
    pub name: String,
    pub image: String,
    pub status: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TestExecutionSubItem {
    pub index_label: String,
    pub suite_or_project: String,
    pub file_path: String,
    pub title: String,
    pub status: String, // "RUNNING" | "PASSED" | "FAILED"
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TestQueueRunItem {
    pub id: String,
    pub title: String,
    pub command: String,
    pub source_step: String,
    pub status: String, // "RUNNING" | "PASSED" | "FAILED" | "QUEUED"
    pub summary_badge: String,
    pub age_label: String,
    pub raw_output: String,
    pub sub_tests: Vec<TestExecutionSubItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OrbStackAndTestsSnapshot {
    pub active_step: String,
    pub is_running_tests_now: bool,
    pub vms: Vec<OrbStackVmInfo>,
    pub containers: Vec<OrbStackContainerInfo>,
    pub live_processes: Vec<String>,
    pub test_queue: Vec<TestQueueRunItem>,
}

/// Uma sessão do Claude Code aberta nesta máquina (ver `sessoes.rs`).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SessaoAoVivo {
    pub pid: i32,
    pub session_id: String,
    pub name: String,
    pub kind: String,
    /// A pasta em que a sessão roda.
    pub folder: String,
    /// A raiz da worktree dessa pasta, que é o que o painel lê.
    pub worktree_root: String,
    pub worktree_name: String,
    pub repo_path: String,
    pub repo_name: String,
    pub branch: String,
    /// TRABALHANDO, ESPERANDO_VOCE, PARADA ou DESCONHECIDO.
    pub state: String,
    /// O que a sessão espera de você, em palavras ("uma permissão"); vazio quando não espera.
    pub waiting_for: String,
    pub state_secs_ago: Option<u64>,
    pub activity_secs_ago: Option<u64>,
    pub title: String,
    pub last_prompt: String,
    pub last_text: String,
    /// Da mais recente para a mais antiga.
    pub recent_actions: Vec<AcaoDaSessao>,
    /// Da mais recente para a mais antiga.
    pub edited_files: Vec<ArquivoDaSessao>,
    pub pr_urls: Vec<String>,
    /// Os workflows em segundo plano da sessão, com os agentes que estão rodando.
    pub workflows: Vec<WorkflowAoVivo>,
    /// Os subagentes que mexeram na última hora, do mais recente para o mais antigo.
    pub subagents: Vec<SubagenteAoVivo>,
}

/// Uma sessão do Claude Code do projeto aberto que terminou há pouco (ver `encerradas.rs`).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct SessaoEncerrada {
    pub session_id: String,
    /// A pasta em que ela começou, de onde o `claude --resume` a acha.
    pub folder: String,
    pub worktree_root: String,
    pub worktree_name: String,
    pub branch: String,
    pub title: String,
    pub last_prompt: String,
    /// Há quanto tempo a conversa mexeu pela última vez.
    pub secs_ago: Option<u64>,
    /// A pasta de config do Claude Code da conversa; vazia quando é a padrão.
    pub config_dir: String,
}

/// Um subagente que a sessão lançou (ver `subagentes.rs`).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SubagenteAoVivo {
    pub id: String,
    pub agent_type: String,
    pub description: String,
    /// 1 quando foi o agente principal que lançou.
    pub depth: u64,
    pub background: bool,
    pub running: bool,
    pub activity_secs_ago: Option<u64>,
    /// O passo atual, só de quem roda.
    pub last_action: Option<AcaoDaSessao>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WorkflowAoVivo {
    pub id: String,
    /// A fase do agente que começou por último.
    pub phase: String,
    pub agents_running: Vec<AgenteAoVivo>,
    pub agents_done: usize,
    pub agents_failed: usize,
    pub activity_secs_ago: Option<u64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AgenteAoVivo {
    pub agent_id: String,
    pub label: String,
    pub phase: String,
    /// A worktree em que o agente trabalha, que pode não ser a da sessão.
    pub worktree_root: String,
    pub worktree_name: String,
    pub activity_secs_ago: Option<u64>,
    pub recent_actions: Vec<AcaoDaSessao>,
    pub edited_files: Vec<ArquivoDaSessao>,
    pub last_text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AcaoDaSessao {
    pub tool: String,
    pub target: String,
    pub secs_ago: Option<u64>,
    /// O resultado ainda não voltou: a ação está rodando agora.
    pub running: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ArquivoDaSessao {
    /// Relativo à raiz da worktree, ou o caminho inteiro quando fica fora dela.
    pub path: String,
    pub inside_worktree: bool,
    pub secs_ago: Option<u64>,
}

/// Um arquivo que mais de uma worktree do repositório está mudando (ver `conflitos.rs`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ArquivoEmComum {
    pub path: String,
    pub worktrees: Vec<String>,
    /// O merge dos commits já dá conflito neste arquivo (testado com `git merge-tree`).
    pub certo: bool,
}

/// Um branch em trabalho numa worktree do projeto, lido do git (UC24, H15.1).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct BranchEmTrabalho {
    pub worktree_path: String,
    pub branch: String,
    /// "E6.1" de `feature/e6-1-cadastro-de-clientes`, ou o nome sem o que vem antes da `/` quando não há código.
    pub codigo: String,
    pub titulo: String,
    pub commits_fora_da_base: u32,
    pub arquivos_sem_commit: u32,
    /// O último commit do branch também está no `origin`.
    pub enviado: bool,
    /// O trabalho já entrou na base, pelo teste de merge ou por squash.
    pub na_base: bool,
    /// Os commits depois do fechamento que o diário da worktree registrou; nada sem diário fechado.
    pub commits_depois_da_onda: Option<u32>,
}

/// Um PR que entrou na base, achado pelo "(#N)" no título do commit (UC24, passo 5).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PrNaBase {
    /// O commit da base, que identifica o cartão: o mesmo "(#N)" pode aparecer duas vezes.
    pub commit: String,
    pub numero: u32,
    /// O código entre parênteses antes do "(#N)", como "E7.3", ou vazio.
    pub codigo: String,
    pub titulo: String,
    pub segundos_atras: u64,
}

/// O andamento do projeto pelo git, que todo projeto tem, com ou sem diário de onda.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct AndamentoDoGit {
    pub base: String,
    pub branches: Vec<BranchEmTrabalho>,
    pub prs: Vec<PrNaBase>,
}

/// Os documentos de UML do projeto, achados pelo conteúdo (UC03, 4e).
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct UmlDoProjeto {
    pub documentos: u32,
    /// As pastas de primeiro nível dentro de `docs/` onde a UML está, como "docs/uml".
    pub pastas: Vec<String>,
    /// A leitura parou no limite de arquivos: o número é o mínimo, e não o total.
    pub cortada: bool,
    /// Os diagramas Mermaid sem a imagem deles, contados um a um, que o painel ainda não desenha (C55).
    pub sem_imagem: u32,
}
