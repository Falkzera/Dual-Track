import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  PanelLeft,
  PanelRight,
  PanelBottom,
  Check,
  X,
  ChevronRight,
  ChevronDown,
  Folder,
  FileText,
  FileCode2,
  Plus,
  Monitor,
  RefreshCw,
  PhoneCall,
  Search,
  Layers,
  Kanban,
  ExternalLink,
  CheckCircle2,
  Clock,
  FlaskConical,
  GitBranch,
  Lock,
  Bot,
} from "lucide-react";
import {
  CliEngine,
  CsdItem,
  UserStoryCard,
  WaveFeature,
} from "./types";
import {
  INITIAL_CSD_ITEMS,
  INITIAL_DOES_LIST,
  INITIAL_DOES_NOT_LIST,
  INITIAL_OPPORTUNITIES,
  INITIAL_PERSONA,
  INITIAL_PRODUCT_VISION,
  INITIAL_STORIES,
  INITIAL_WAVE_FEATURES,
} from "./data/initialProject";
import {
  BiasLintOutput,
  buildContextXmlLocal,
  CodeViewMode,
  executeTerminalCommand,
  inspectLiveWorktree,
  isTauriEnvironment,
  lintInterviewQuestion,
  listDocs,
  listWorktrees,
  LiveModifiedFileEntry,
  LiveWorktreeSnapshot,
  readLiveWorktreeFile,
  validateWaveFeatures,
  VaultFileEntry,
  WaveValidationOutput,
  WorktreeEntry,
} from "./services/tauriBridge";
import { cartoesDaFoto, COLUNAS_DO_KANBAN, historiaDoPasso, rotuloDaOnda, rotuloDoPasso, trilhasDoQuadro } from "./lib/telemetria";
import { montarPautaDaOnda } from "./lib/voz/pauta";
import { GavetaInferior, type AbaDaGaveta } from "./components/GavetaInferior";
import { useSessoes } from "./components/sessoes/useSessoes";
import { useConflitos } from "./components/sessoes/useConflitos";
import { AvisoDeConflito } from "./components/sessoes/AvisoDeConflito";
import { ListaDeSessoes } from "./components/sessoes/ListaDeSessoes";
import { PainelDaSessao } from "./components/sessoes/PainelDaSessao";
import { sessaoEmFoco, sessoesDaPasta } from "./lib/sessoes";
import { ondaNoutraPasta, pastaInicial } from "./lib/pastas";
import type { SessaoAoVivo } from "./services/tauriBridge";
import type { TerminalIntegradoHandle } from "./components/TerminalIntegrado";
import { DraculaCodeViewer } from "./components/DraculaCodeViewer";
import { VoiceRequirementsCall } from "./components/VoiceRequirementsCall";
import { OrbStackTestQueueView } from "./components/OrbStackTestQueueView";
import { PAUTA_ONDA_30 } from "./data/pautaOnda30";

type CenterStageMode =
  | "kanban"
  | "sessoes"
  | "testes"
  | "codigo"
  | "voz"
  | "escopo"
  | "prototipo";

type RightPaneMode = "historia" | "codigo_split";
const MODO_DEMONSTRACAO = !isTauriEnvironment();

const HISTORIA_VAZIA: UserStoryCard = {
  id: "vazia",
  code: "-",
  cardCode: "",
  title: "Nenhuma história desta worktree para inspecionar.",
  waveNumber: 0,
  epicTitle: "",
  storyPoints: 0,
  column: "BACKLOG",
  activeAgent: "",
  worktreePath: "",
  branchName: "",
  asA: "",
  iWant: "",
  soThat: "",
  originEvidence: "",
  opportunityTitle: "",
  gherkinScenarios: [],
  tasks: [],
  files: [],
  schemaImpact: [],
  screens: [],
  comments: [],
};

function lerLista(chave: string): string[] | null {
  try {
    const valor = JSON.parse(localStorage.getItem(chave) ?? "null");
    return Array.isArray(valor) ? valor.filter((v) => typeof v === "string") : null;
  } catch {
    return null;
  }
}

function getFileDotStyle(statusCode: string, isDirty: boolean) {
  if (statusCode.includes("?")) {
    return {
      dotClass: "bg-emerald-400",
      label: "Novo",
    };
  }
  if (isDirty) {
    return {
      dotClass: "bg-amber-400",
      label: "Editando",
    };
  }
  return {
    dotClass: "bg-zinc-600",
    label: "Salvo",
  };
}

export function App() {
  // Navegação única e minimalista (sem duplicar botões)
  const [centerMode, setCenterMode] = useState<CenterStageMode>("kanban");
  const [rightMode, setRightMode] = useState<RightPaneMode>("historia");
  const [bottomMode, setBottomMode] = useState<AbaDaGaveta>("terminal");
  const terminalRef = useRef<TerminalIntegradoHandle | null>(null);

  // A worktree lida: a escolhida na tela (guardada no aparelho) ou a sugerida pelo Rust,
  // que é a de diário de onda mais recente.
  const [worktrees, setWorktrees] = useState<WorktreeEntry[]>([]);
  // As sessões do Claude abertas na máquina (em qualquer projeto) e a escolhida na lista.
  const { sessoes, carregando: carregandoSessoes } = useSessoes();
  const [sessaoEscolhida, setSessaoEscolhida] = useState<string | null>(null);
  const [repoPath, setRepoPath] = useState<string | null>(() => {
    try {
      return localStorage.getItem("dt-worktree");
    } catch {
      return null;
    }
  });
  const conflitos = useConflitos(repoPath);
  const [docs, setDocs] = useState<VaultFileEntry[]>([]);

  // Visibilidade das 3 partições moldáveis
  const [leftOpen, setLeftOpen] = useState<boolean>(true);
  const [rightOpen, setRightOpen] = useState<boolean>(true);
  const [bottomOpen, setBottomOpen] = useState<boolean>(false);

  // Tamanhos moldáveis (Drag-to-Resize) persistidos
  const [leftWidth, setLeftWidth] = useState<number>(() => {
    const saved = Number(localStorage.getItem("dt-left-width"));
    return saved >= 180 && saved <= 420 ? saved : 232;
  });
  const [rightWidth, setRightWidth] = useState<number>(() => {
    const saved = Number(localStorage.getItem("dt-right-width"));
    return saved >= 300 && saved <= 800 ? saved : 430;
  });
  const [bottomHeight, setBottomHeight] = useState<number>(() => {
    const saved = Number(localStorage.getItem("dt-bottom-height"));
    return saved >= 140 && saved <= 480 ? saved : 220;
  });

  // Estado de arraste ativo
  const [draggingDivider, setDraggingDivider] = useState<
    "left" | "right" | "bottom" | null
  >(null);

  const [commandPaletteOpen, setCommandPaletteOpen] = useState<boolean>(false);
  const [commandQuery, setCommandQuery] = useState<string>("");
  const [collapsedFolders, setCollapsedFolders] = useState<
    Record<string, boolean>
  >({});
  const [cliEngine] = useState<CliEngine>("claude");

  // Sub-abas de Escopo & Mapa
  const [escopoSubTab, setEscopoSubTab] = useState<
    "sequenciador" | "guardrails" | "storymap" | "csd"
  >("sequenciador");

  // Estado Metodológico da Onda 30
  const [csdItems] = useState<CsdItem[]>(INITIAL_CSD_ITEMS);
  const [interviewQuestion, setInterviewQuestion] = useState<string>("");
  const [biasResult, setBiasResult] = useState<BiasLintOutput | null>(null);

  const [doesList] = useState<string[]>(INITIAL_DOES_LIST);
  const [doesNotList, setDoesNotList] = useState<string[]>(
    () => lerLista("dt-nao-faz") ?? INITIAL_DOES_NOT_LIST
  );
  const [newDoesNotRule, setNewDoesNotRule] = useState<string>("");

  const [waveFeatures] = useState<WaveFeature[]>(INITIAL_WAVE_FEATURES);
  const [wave30Validation, setWave30Validation] =
    useState<WaveValidationOutput | null>(null);

  // Telemetria Somente-Leitura da pasta .claude/worktrees/sessao-tatil
  const [liveSnapshot, setLiveSnapshot] =
    useState<LiveWorktreeSnapshot | null>(null);
  // Começa no mapa de histórias (existe em toda worktree que segue a convenção); com
  // "Seguir" ligado, troca para o arquivo que o agente mexeu por último.
  const [inspectedFilePath, setInspectedFilePath] = useState<string>(
    "docs/02-mapa-de-historias.md"
  );
  const [inspectedFileContent, setInspectedFileContent] = useState<string>("");
  const [codeViewMode, setCodeViewMode] = useState<CodeViewMode>("code");
  const [autoFollowAgent, setAutoFollowAgent] = useState<boolean>(true);

  // Estado do Kanban + Inspector Direito
  const [stories] = useState<UserStoryCard[]>(INITIAL_STORIES);
  const [selectedStoryCode, setSelectedStoryCode] = useState<string>("");
  const lastSyncedActiveStoryRef = useRef<string>("");
  const [inspectorSection, setInspectorSection] = useState<
    "tasks" | "gherkin" | "commits"
  >("tasks");
  const [activeScreenUrl, setActiveScreenUrl] = useState<string>(
    "http://localhost:5210/rodada.html?conceito=chama"
  );

  // Se o centro for "codigo", o painel direito NUNCA mostra "codigo_split" (evita 2 terminais/editores abertos!)
  const effectiveRightMode: RightPaneMode =
    centerMode === "codigo" ? "historia" : rightMode;

  // Handlers de redimensionamento das partições com o mouse
  useEffect(() => {
    if (!draggingDivider) return;

    function handleMouseMove(e: MouseEvent) {
      if (draggingDivider === "left") {
        const next = Math.max(180, Math.min(420, e.clientX));
        setLeftWidth(next);
        localStorage.setItem("dt-left-width", String(next));
      } else if (draggingDivider === "right") {
        const next = Math.max(
          300,
          Math.min(820, window.innerWidth - e.clientX)
        );
        setRightWidth(next);
        localStorage.setItem("dt-right-width", String(next));
      } else if (draggingDivider === "bottom") {
        const next = Math.max(
          140,
          Math.min(480, window.innerHeight - e.clientY)
        );
        setBottomHeight(next);
        localStorage.setItem("dt-bottom-height", String(next));
      }
    }

    function handleMouseUp() {
      setDraggingDivider(null);
    }

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [draggingDivider]);

  // A lista de pastas cresce quando uma sessão abre noutro projeto: renovada a cada 10 s. A
  // escolha só é feita sozinha na primeira leitura; depois quem escolhe é a pessoa, e o topo
  // avisa quando a onda anda noutra worktree.
  useEffect(() => {
    let primeira = true;
    let lendo = false;
    async function ler() {
      if (lendo) return;
      lendo = true;
      try {
        const lista = await listWorktrees();
        setWorktrees(lista);
        if (primeira) {
          primeira = false;
          setRepoPath((atual) => pastaInicial(lista, atual));
        }
      } finally {
        lendo = false;
      }
    }
    void ler();
    const id = window.setInterval(() => void ler(), 10000);
    return () => window.clearInterval(id);
  }, []);

  function escolherSessao(sessao: SessaoAoVivo) {
    setSessaoEscolhida(sessao.session_id);
    if (sessao.worktree_root !== repoPath) {
      setRepoPath(sessao.worktree_root);
      setSelectedStoryCode("");
    }
    setCenterMode("sessoes");
  }

  useEffect(() => {
    try {
      if (repoPath) localStorage.setItem("dt-worktree", repoPath);
    } catch {
      // sem armazenamento no aparelho: a escolha vale até fechar
    }
    listDocs(repoPath).then(setDocs);
  }, [repoPath]);

  useEffect(() => {
    try {
      localStorage.setItem("dt-nao-faz", JSON.stringify(doesNotList));
    } catch {
      // sem armazenamento no aparelho
    }
  }, [doesNotList]);

  // Leitura nativa da worktree, uma de cada vez por pasta (sem empilhar pedidos lentos). A
  // resposta de uma pasta que já não é a escolhida é descartada: antes ela chegava depois
  // da troca e o quadro mostrava a worktree anterior por alguns segundos.
  const lendoWorktreeRef = useRef<string | null>(null);
  const repoPathRef = useRef(repoPath);
  repoPathRef.current = repoPath;
  async function refreshLiveWorktree() {
    const alvo = repoPath ?? "";
    if (lendoWorktreeRef.current === alvo) return;
    lendoWorktreeRef.current = alvo;
    try {
      const snap = await inspectLiveWorktree(repoPath);
      if (!snap || (repoPathRef.current ?? "") !== alvo) return;
      setLiveSnapshot(snap);

      if (autoFollowAgent && snap.active_file_path) {
        setInspectedFilePath((prev) =>
          prev.startsWith("commit:") ? prev : snap.active_file_path
        );
      }

      const historiaAtiva = historiaDoPasso(snap.active_workflow_step || "");
      if (historiaAtiva && lastSyncedActiveStoryRef.current !== historiaAtiva) {
        lastSyncedActiveStoryRef.current = historiaAtiva;
        const telemetria = snap.stories_telemetry.find((t) => t.story_id === historiaAtiva);
        if (telemetria) {
          setSelectedStoryCode(
            telemetria.card_code ? `${telemetria.story_id} (${telemetria.card_code})` : telemetria.story_id
          );
        }
      }
    } finally {
      if (lendoWorktreeRef.current === alvo) lendoWorktreeRef.current = null;
    }
  }

  useEffect(() => {
    lastSyncedActiveStoryRef.current = "";
    setLiveSnapshot(null);
    refreshLiveWorktree();
    const timer = setInterval(refreshLiveWorktree, 2000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFollowAgent, repoPath]);

  useEffect(() => {
    if (!inspectedFilePath) return;
    let cancelled = false;

    let lendo = false;
    async function fetchLiveCode() {
      if (lendo) return;
      lendo = true;
      try {
        const content = await readLiveWorktreeFile(inspectedFilePath, codeViewMode, repoPath);
        if (!cancelled) {
          setInspectedFileContent(content);
        }
      } finally {
        lendo = false;
      }
    }

    fetchLiveCode();
    const fileTimer = setInterval(fetchLiveCode, 1500);
    return () => {
      cancelled = true;
      clearInterval(fileTimer);
    };
  }, [inspectedFilePath, codeViewMode, repoPath]);

  useEffect(() => {
    validateWaveFeatures(waveFeatures, 10).then(setWave30Validation);
  }, [waveFeatures]);

  useEffect(() => {
    if (!interviewQuestion.trim()) {
      setBiasResult(null);
      return;
    }
    lintInterviewQuestion(interviewQuestion).then(setBiasResult);
  }, [interviewQuestion]);

  // Atalhos nativos (⌘K, ⌘B, ⌘J, ⌘`)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setLeftOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setRightOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key === "`") {
        e.preventDefault();
        setBottomOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCommandPaletteOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Os cartões vêm da onda que a worktree está rodando (mapa + diário + git). As quatro
  // histórias fixas da Onda 30 só aparecem no modo navegador, como demonstração.
  const cartoesAoVivo = useMemo(() => cartoesDaFoto(liveSnapshot), [liveSnapshot]);
  const syncedStories = useMemo<UserStoryCard[]>(
    () => cartoesAoVivo ?? (MODO_DEMONSTRACAO ? stories : []),
    [cartoesAoVivo, stories]
  );

  const selectedStory: UserStoryCard | undefined = useMemo(
    () =>
      syncedStories.find((s) => s.code === selectedStoryCode) ||
      syncedStories[0],
    [syncedStories, selectedStoryCode]
  );

  const selectedStoryTelemetry = useMemo(() => {
    if (!liveSnapshot?.stories_telemetry || !selectedStory) return null;
    const id = selectedStory.code.split(" ")[0];
    return liveSnapshot.stories_telemetry.find((t) => t.story_id === id) || null;
  }, [liveSnapshot, selectedStory]);

  const historiaDoInspetor = selectedStory ?? HISTORIA_VAZIA;

  const rotulo = MODO_DEMONSTRACAO && !liveSnapshot ? "Onda 30" : rotuloDaOnda(liveSnapshot);
  const pautaDaLigacao = useMemo(
    () => (cartoesAoVivo ? montarPautaDaOnda(cartoesAoVivo, [], rotulo) : MODO_DEMONSTRACAO ? PAUTA_ONDA_30 : []),
    [cartoesAoVivo, rotulo]
  );

  const dirtyFilesList = useMemo<LiveModifiedFileEntry[]>(() => {
    return (liveSnapshot?.recent_modified_files || []).filter(
      (f) => f.is_dirty
    );
  }, [liveSnapshot]);

  const commandPaletteItems = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    const files = (liveSnapshot?.recent_modified_files || []).map((f) => ({
      id: `file:${f.path}`,
      title: f.file_name,
      subtitle: f.path,
      badge: getFileDotStyle(f.status_code, f.is_dirty).label,
      onSelect: () => {
        handleOpenFile(f.path);
        setCommandPaletteOpen(false);
      },
    }));
    const filtered = q
      ? files.filter(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            item.subtitle.toLowerCase().includes(q)
        )
      : files;
    return filtered.slice(0, 20);
  }, [commandQuery, liveSnapshot]);

  // Ao clicar em um arquivo: se o centro for Kanban, abre no split lateral direito; se preferir tela cheia, basta ir em "Código"
  function handleOpenFile(filePath: string, forceCenter = false) {
    setAutoFollowAgent(false);
    setInspectedFilePath(filePath);
    if (filePath.startsWith("commit:")) {
      setCodeViewMode("code");
    } else if (codeViewMode === "diary") {
      setCodeViewMode("code");
    }

    if (forceCenter || centerMode === "codigo") {
      setCenterMode("codigo");
    } else {
      setRightOpen(true);
      setRightMode("codigo_split");
    }
  }

  function handleSelectStoryCard(storyCode: string) {
    setSelectedStoryCode(storyCode);
    setRightOpen(true);
    setRightMode("historia");
  }

  function handleAddDoesNotRule(e: React.FormEvent) {
    e.preventDefault();
    if (!newDoesNotRule.trim()) return;
    setDoesNotList((prev) => [...prev, newDoesNotRule.trim()]);
    setNewDoesNotRule("");
  }

  function gherkinDaHistoria(): string {
    if (!selectedStory) return "";
    const cenarios = selectedStory.gherkinScenarios
      .map((sc) => `Dado ${sc.given} / Quando ${sc.when} / Então ${sc.then}`)
      .join("\n    ");
    return `História ${selectedStory.code}: ${selectedStory.title}\n    ${cenarios}`;
  }

  function montarContexto(): string {
    return buildContextXmlLocal(
      INITIAL_PRODUCT_VISION,
      INITIAL_PERSONA.name,
      INITIAL_OPPORTUNITIES[0].title,
      doesNotList,
      gherkinDaHistoria()
    );
  }

  function executarLeitura(comando: string) {
    return executeTerminalCommand(
      comando,
      cliEngine,
      INITIAL_PRODUCT_VISION,
      INITIAL_PERSONA.name,
      INITIAL_OPPORTUNITIES[0].title,
      doesNotList,
      gherkinDaHistoria(),
      repoPath
    );
  }

  const dirtyCount = dirtyFilesList.length;
  const activeStep = liveSnapshot?.active_workflow_step || (MODO_DEMONSTRACAO ? "30.4-2-construcao" : "");
  const completedStepsList = liveSnapshot?.completed_workflow_steps || [];
  const folderGroups = liveSnapshot?.folder_groups || [];
  const passosFeitos = liveSnapshot ? liveSnapshot.story_steps_done : completedStepsList.length;
  const passosTotais = liveSnapshot ? liveSnapshot.story_steps_total : 16;
  const worktreeAtual = worktrees.find((w) => w.path === (liveSnapshot?.worktree_path || repoPath));
  const nomeDaPasta =
    worktreeAtual?.name || liveSnapshot?.worktree_path.split("/").pop() || repoPath?.split("/").pop() || "";
  const sessoesNaPasta = sessoesDaPasta(sessoes, repoPath);
  const ondaAoLado = MODO_DEMONSTRACAO ? null : ondaNoutraPasta(worktrees, repoPath);

  return (
    <div
      className={`h-screen w-screen overflow-hidden flex flex-col bg-[#0b0c0f] text-zinc-200 font-sans antialiased ${
        draggingDivider ? "select-none cursor-col-resize" : "select-none"
      }`}
    >
      {/* =====================================================================
          BARRA ÚNICA DE TOPO (h-10) — Minimalista, sem botões duplicados
         ===================================================================== */}
      <header className="h-10 bg-[#0e1015] border-b border-[#1c2029] px-3 flex items-center justify-between gap-3 shrink-0">
        {/* Esquerda: Projeto + Conexão MCP Direta na Pasta */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-semibold text-zinc-200 tracking-tight whitespace-nowrap">
              Dual-Track
            </span>
            <span className="text-zinc-600">/</span>
            {worktrees.length > 0 ? (
              <label className="flex items-center gap-1 text-zinc-400" title="A pasta que o painel lê">
                <GitBranch className="w-3 h-3 text-zinc-500" />
                <select
                  value={repoPath ?? ""}
                  onChange={(e) => {
                    setRepoPath(e.target.value || null);
                    setSessaoEscolhida(null);
                    setSelectedStoryCode("");
                  }}
                  className="bg-transparent font-mono text-[11px] text-zinc-300 focus:outline-none cursor-pointer max-w-[220px]"
                >
                  {repoPath && !worktrees.some((w) => w.path === repoPath) && (
                    <option value={repoPath} style={{ backgroundColor: "#18181b" }}>
                      {repoPath.split("/").pop()}
                    </option>
                  )}
                  {[...new Set(worktrees.map((w) => w.repo_name))].map((repo) => (
                    <optgroup key={repo} label={repo} style={{ backgroundColor: "#18181b" }}>
                      {worktrees
                        .filter((w) => w.repo_name === repo)
                        .map((w) => {
                          const daPasta = sessoesDaPasta(sessoes, w.path);
                          const marca = daPasta.some((s) => s.state === "TRABALHANDO")
                            ? " · Claude trabalhando"
                            : daPasta.length > 0
                              ? " · Claude aberto"
                              : "";
                          return (
                            <option key={w.path} value={w.path} style={{ backgroundColor: "#18181b" }}>
                              {w.name}
                              {w.wave_id ? ` · onda ${w.wave_id}` : ""}
                              {marca}
                            </option>
                          );
                        })}
                    </optgroup>
                  ))}
                </select>
              </label>
            ) : (
              <span className="font-mono text-[11px] text-zinc-400 truncate">
                {nomeDaPasta}
                {MODO_DEMONSTRACAO ? " (demonstração)" : ""}
              </span>
            )}
          </div>

          {/* Pill da leitura da pasta: abre a aba que mostra de onde vêm os dados */}
          <button
            type="button"
            onClick={() => {
              setBottomMode("conexao");
              setBottomOpen((prev) =>
                prev && bottomMode === "conexao" ? false : true
              );
            }}
            title="O painel lê a worktree direto (git, mapa e diário). Clique para ver a pasta, a base e o PR."
            className={`px-2 py-0.5 rounded-full text-[11px] font-mono flex items-center gap-1.5 cursor-pointer transition border whitespace-nowrap shrink-0 ${
              bottomOpen && bottomMode === "conexao"
                ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                : "bg-[#14171f] hover:bg-[#1a1e29] text-emerald-400 border-[#222734]"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                liveSnapshot ? "bg-emerald-400" : "bg-zinc-500"
              }`}
            />
            <span>
              {activeStep
                ? rotuloDoPasso(rotulo, activeStep, completedStepsList)
                : liveSnapshot
                  ? "sem onda nesta pasta"
                  : "sem leitura"}
            </span>
          </button>
          {ondaAoLado && (
            <button
              type="button"
              onClick={() => {
                setRepoPath(ondaAoLado.path);
                setSelectedStoryCode("");
              }}
              title={`O diário da onda ${ondaAoLado.wave_id} mudou há ${ondaAoLado.diary_updated_secs_ago ?? 0} s em ${ondaAoLado.path}`}
              className="px-2 py-0.5 rounded-full text-[11px] font-mono whitespace-nowrap shrink-0 cursor-pointer border bg-amber-500/10 text-amber-300 border-amber-500/40 hover:bg-amber-500/20"
            >
              onda {ondaAoLado.wave_id} andando em {ondaAoLado.name} · ir
            </button>
          )}
        </div>

        {/* Centro: Navegação Única (5 modos limpos) */}
        <nav className="flex items-center gap-0.5 bg-[#13161d] p-0.5 rounded-lg border border-[#1f2430]">
          {(
            [
              {
                id: "kanban",
                label: "Kanban",
                icon: <Kanban className="w-3.5 h-3.5" />,
              },
              {
                id: "sessoes",
                label: "Sessões",
                icon: <Bot className="w-3.5 h-3.5" />,
                badge: sessoesNaPasta.length > 0 ? sessoesNaPasta.length : undefined,
              },
              {
                id: "testes",
                label: "Testes",
                icon: <FlaskConical className="w-3.5 h-3.5" />,
              },
              {
                id: "codigo",
                label: "Código",
                icon: <FileCode2 className="w-3.5 h-3.5" />,
                badge: dirtyCount > 0 ? dirtyCount : undefined,
              },
              {
                id: "voz",
                label: "Voz",
                icon: <PhoneCall className="w-3.5 h-3.5" />,
              },
              {
                id: "escopo",
                label: "Escopo",
                icon: <Layers className="w-3.5 h-3.5" />,
              },
              {
                id: "prototipo",
                label: "Protótipo",
                icon: <Monitor className="w-3.5 h-3.5" />,
              },
            ] as {
              id: CenterStageMode;
              label: string;
              icon: React.ReactNode;
              badge?: number;
            }[]
          ).map((item) => {
            const active = centerMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCenterMode(item.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer transition ${
                  active
                    ? "bg-[#222735] text-white shadow-xs"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {item.icon}
                <span className="whitespace-nowrap">{item.label}</span>
                {item.badge !== undefined && (
                  <span className="px-1 rounded text-[10px] font-mono bg-amber-500/20 text-amber-300">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Direita: Busca ⌘K + Controles de Partição (Layout Toggles) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            title="Buscar arquivo na pasta (⌘K)"
            className="h-7 px-2.5 rounded-md bg-[#13161d] hover:bg-[#191d27] border border-[#1f2430] flex items-center gap-2 text-xs text-zinc-400 cursor-pointer transition"
          >
            <Search className="w-3.5 h-3.5 text-zinc-500" />
            <span className="hidden md:inline text-[11px]">Buscar...</span>
            <kbd className="text-[10px] font-mono text-zinc-500">⌘K</kbd>
          </button>

          <div className="h-4 w-[1px] bg-[#1c2029] mx-0.5" />

          {/* Botões de Partição estilo Antigravity / VS Code */}
          <div className="flex items-center gap-0.5 bg-[#13161d] p-0.5 rounded-md border border-[#1f2430]">
            <button
              type="button"
              onClick={() => setLeftOpen((v) => !v)}
              title="Mostrar/Ocultar Partição Esquerda: Pasta (⌘B)"
              className={`p-1 rounded cursor-pointer transition ${
                leftOpen
                  ? "bg-[#222735] text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <PanelLeft className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setBottomOpen((v) => !v)}
              title="Mostrar/Ocultar a gaveta de baixo: terminal integrado, leitura rápida e pasta (⌘`)"
              className={`p-1 rounded cursor-pointer transition ${
                bottomOpen
                  ? "bg-[#222735] text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <PanelBottom className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setRightOpen((v) => !v)}
              title="Mostrar/Ocultar Partição Direita: Inspector / Split (⌘J)"
              className={`p-1 rounded cursor-pointer transition ${
                rightOpen
                  ? "bg-[#222735] text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <PanelRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* =====================================================================
          CORPO PRINCIPAL COM PARTIÇÕES MOLDÁVEIS (ARRASTÁVEIS)
         ===================================================================== */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* -----------------------------------------------------------------
              PARTIÇÃO 1: ÁRVORE DA PASTA (Lado Esquerdo Moldável)
             ----------------------------------------------------------------- */}
          {leftOpen && (
            <>
              <aside
                style={{ width: `${leftWidth}px` }}
                className="bg-[#0d0f14] flex flex-col shrink-0 select-none overflow-hidden"
              >
                <div className="h-8 px-3 border-b border-[#181b24] flex items-center justify-between text-[11px] text-zinc-400">
                  <span className="font-medium text-zinc-300 truncate">
                    Pasta · {nomeDaPasta}
                  </span>
                  <button
                    type="button"
                    onClick={refreshLiveWorktree}
                    title="Atualizar leitura da pasta"
                    className="p-1 rounded hover:bg-[#181c26] text-zinc-500 hover:text-zinc-300 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto py-2 px-1.5 space-y-4">
                  <ListaDeSessoes
                    sessoes={sessoes}
                    carregando={carregandoSessoes}
                    pastaAtual={repoPath}
                    escolhida={sessaoEscolhida}
                    onEscolher={escolherSessao}
                  />

                  {/* Seção 1: Editando Agora (Com ponto luminoso minimalista, sem cortar o nome!) */}
                  <div>
                    <div className="px-2 pb-1 flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                      <span>Ativos Agora ({dirtyCount})</span>
                      <span className="flex items-center gap-1 text-[9px] text-zinc-500 normal-case">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                        editando
                      </span>
                    </div>

                    {dirtyFilesList.length ? (
                      <div className="space-y-0.5">
                        {dirtyFilesList.map((f) => {
                          const active = inspectedFilePath === f.path;
                          const dot = getFileDotStyle(
                            f.status_code,
                            f.is_dirty
                          );
                          return (
                            <button
                              key={f.path}
                              type="button"
                              onClick={() => handleOpenFile(f.path)}
                              title={`${f.path} (${dot.label})`}
                              className={`w-full text-left px-2 py-1 rounded flex items-center justify-between gap-2 text-xs cursor-pointer transition ${
                                active
                                  ? "bg-[#1c212e] text-white"
                                  : "text-zinc-300 hover:bg-[#141821]"
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot.dotClass}`}
                                />
                                <span className="font-mono text-[11px] truncate">
                                  {f.file_name}
                                </span>
                              </div>
                              <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                                {f.lines_count ? `${f.lines_count}L` : ""}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="px-2 py-1.5 text-[11px] text-zinc-500">
                        Nada pendente nesta worktree.
                      </div>
                    )}
                  </div>

                  {/* Seção 2: Pastas que a onda mexeu */}
                  <div>
                    <div className="px-2 pb-1 flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                      <span>Pastas da {rotulo}</span>
                      <span className="font-mono">{folderGroups.length}</span>
                    </div>

                    <div className="space-y-0.5">
                      {folderGroups.map((group) => {
                        const isCollapsed =
                          collapsedFolders[group.folder] ?? true;
                        const hasDirty = group.dirty_count > 0;
                        return (
                          <div key={group.folder}>
                            <button
                              type="button"
                              onClick={() =>
                                setCollapsedFolders((prev) => ({
                                  ...prev,
                                  [group.folder]: !isCollapsed,
                                }))
                              }
                              className="w-full text-left px-2 py-1 rounded hover:bg-[#141821] flex items-center justify-between gap-1.5 text-xs text-zinc-400 cursor-pointer"
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                {isCollapsed ? (
                                  <ChevronRight className="w-3 h-3 text-zinc-500 shrink-0" />
                                ) : (
                                  <ChevronDown className="w-3 h-3 text-zinc-400 shrink-0" />
                                )}
                                <Folder
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    hasDirty
                                      ? "text-amber-400"
                                      : "text-zinc-500"
                                  }`}
                                />
                                <span className="font-mono text-[11px] truncate">
                                  {group.folder.replace("apps/web/", "")}
                                </span>
                              </div>
                              <span className="text-[10px] font-mono text-zinc-600 shrink-0">
                                {group.files.length}
                              </span>
                            </button>

                            {!isCollapsed && (
                              <div className="pl-4 ml-2.5 border-l border-[#1c202b] space-y-0.5 my-0.5">
                                {group.files.map((f) => {
                                  const active = inspectedFilePath === f.path;
                                  const dot = getFileDotStyle(
                                    f.status_code,
                                    f.is_dirty
                                  );
                                  return (
                                    <button
                                      key={f.path}
                                      type="button"
                                      onClick={() => handleOpenFile(f.path)}
                                      className={`w-full text-left px-2 py-1 rounded flex items-center justify-between gap-1.5 text-[11px] font-mono cursor-pointer transition ${
                                        active
                                          ? "bg-[#1c212e] text-white"
                                          : "text-zinc-400 hover:bg-[#141821] hover:text-zinc-200"
                                      }`}
                                    >
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <span
                                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot.dotClass}`}
                                        />
                                        <span className="truncate">
                                          {f.file_name}
                                        </span>
                                      </div>
                                      <span className="text-[10px] text-zinc-600 shrink-0">
                                        {f.lines_count ? `${f.lines_count}L` : ""}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Seção 3: Documentos de Produto */}
                  <div>
                    <div className="px-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                      Docs & Specs
                    </div>
                    <div className="space-y-0.5">
                      {(docs.length > 0
                        ? [
                            ...docs
                              .filter((d) => !d.is_dir && d.name.endsWith(".md"))
                              .map((d) => ({ label: d.name, path: d.relative_path })),
                            { label: "CLAUDE.md", path: "CLAUDE.md" },
                          ]
                        : [
                            {
                              label: "02-mapa-de-historias.md",
                              path: "docs/02-mapa-de-historias.md",
                            },
                            {
                              label: "00-produto.md",
                              path: "docs/00-produto.md",
                            },
                            { label: "CLAUDE.md", path: "CLAUDE.md" },
                          ]
                      ).map((doc) => (
                        <button
                          key={doc.path}
                          type="button"
                          onClick={() => handleOpenFile(doc.path)}
                          className={`w-full text-left px-2 py-1 rounded flex items-center gap-2 text-[11px] font-mono cursor-pointer transition ${
                            inspectedFilePath === doc.path
                              ? "bg-[#1c212e] text-white"
                              : "text-zinc-400 hover:bg-[#141821] hover:text-zinc-200"
                          }`}
                        >
                          <FileText className="w-3 h-3 text-indigo-400 shrink-0" />
                          <span className="truncate">{doc.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </aside>

              {/* DIVISÓRIA ARRASTÁVEL ESQUERDA */}
              <div
                onMouseDown={() => setDraggingDivider("left")}
                onDoubleClick={() => setLeftWidth(232)}
                title="Arraste para redimensionar a coluna esquerda (Duplo-clique para resetar)"
                className={`w-1 cursor-col-resize shrink-0 transition-colors ${
                  draggingDivider === "left"
                    ? "bg-indigo-500"
                    : "bg-[#181b24] hover:bg-indigo-500/60"
                }`}
              />
            </>
          )}

          {/* -----------------------------------------------------------------
              PARTIÇÃO 2: PALCO CENTRAL (Um único foco limpo por vez)
             ----------------------------------------------------------------- */}
          <main className="flex-1 flex flex-col min-w-[300px] bg-[#0b0c0f] overflow-hidden">
            {/* MODO 1: KANBAN MINIMALISTA */}
            {centerMode === "kanban" && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="h-8 px-4 border-b border-[#181b24] flex items-center justify-between text-xs shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-zinc-200">
                      {liveSnapshot?.wave_title ||
                        (MODO_DEMONSTRACAO ? "Onda 30 · A Rodada Tátil (demonstração)" : "Nenhuma onda nesta worktree")}
                    </span>
                    <span className="text-zinc-600">·</span>
                    <span className="text-[11px] text-zinc-400">
                      Clique em um cartão para inspecionar ao lado
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                    <span>Passos concluídos:</span>
                    <span className="font-mono text-emerald-400 font-semibold">
                      {passosFeitos}/{passosTotais}
                    </span>
                  </div>
                </div>

                <div className="flex-1 p-3 overflow-auto">
                  <AvisoDeConflito conflitos={conflitos} />
                  {syncedStories.length === 0 && (
                    <div className="mb-3 p-3 rounded-md border border-[#1d222e] bg-[#0f1117] text-xs text-zinc-400">
                      {liveSnapshot ? (
                        <>
                          {liveSnapshot.wave_id
                            ? `A ${rotulo} está no passo ${activeStep || "inicial"}, e o mapa ainda não tem as histórias dela no formato "### ${liveSnapshot.wave_id}.1 Título (Cxx)".`
                            : "Esta pasta não tem diário de onda (coverage/onda-*), então não há quadro."}{" "}
                          {sessoesNaPasta.length > 0 ? (
                            <button
                              type="button"
                              onClick={() => setCenterMode("sessoes")}
                              className="text-indigo-300 hover:underline cursor-pointer"
                            >
                              Veja o que a sessão do Claude está fazendo nela.
                            </button>
                          ) : (
                            "Escolha outra pasta na lateral ou no topo, ou comece uma onda pelo workflow."
                          )}
                        </>
                      ) : (
                        "Lendo a worktree..."
                      )}
                    </div>
                  )}
                  <div
                    className="grid gap-3 h-full min-h-[420px]"
                    style={{
                      gridTemplateColumns: trilhasDoQuadro(
                        COLUNAS_DO_KANBAN.map((c) => syncedStories.filter((s) => s.column === c.id).length)
                      ),
                    }}
                  >
                    {COLUNAS_DO_KANBAN.map((col) => {
                      const colStories = syncedStories.filter(
                        (s) => s.column === col.id
                      );
                      return (
                        <div
                          key={col.id}
                          className="bg-[#0f1117] border border-[#1a1e28] rounded-lg flex flex-col overflow-hidden"
                        >
                          <div className="px-2 py-2 border-b border-[#181b24] flex items-start justify-between gap-1.5">
                            <div className="flex items-start gap-1.5 min-w-0">
                              <span
                                className={`w-2 h-2 mt-[3px] shrink-0 rounded-full ${col.dotColor}`}
                              />
                              <h3 className="text-xs font-medium text-zinc-200 leading-tight hyphens-auto">
                                {col.title}
                              </h3>
                            </div>
                            {colStories.length > 0 && (
                              <span className="shrink-0 text-[11px] leading-tight font-mono text-zinc-500">
                                {colStories.length}
                              </span>
                            )}
                          </div>

                          <div className="p-2 space-y-2 flex-1 overflow-y-auto">
                            {colStories.map((story) => {
                              const passedCount = story.gherkinScenarios.filter(
                                (s) => s.status === "PASSED"
                              ).length;
                              const doneTasks = story.tasks.filter(
                                (t) => t.status === "DONE"
                              ).length;
                              const isSelected =
                                selectedStory?.code === story.code;
                              const progressPct =
                                story.tasks.length > 0
                                  ? Math.round(
                                      (doneTasks / story.tasks.length) * 100
                                    )
                                  : 0;

                              return (
                                <div
                                  key={story.id}
                                  onClick={() =>
                                    handleSelectStoryCard(story.code)
                                  }
                                  className={`p-3 rounded-md border transition cursor-pointer ${
                                    isSelected
                                      ? "bg-[#161a24] border-indigo-500/60"
                                      : "bg-[#12151c] border-[#1d222e] hover:border-[#2c3345]"
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2 mb-1.5">
                                    <span className="font-mono text-xs font-semibold text-zinc-100">
                                      {story.code}
                                    </span>
                                    {story.gherkinScenarios.length > 0 && (
                                      <span className="text-[10px] font-mono text-zinc-400">
                                        {passedCount}/
                                        {story.gherkinScenarios.length} BDD
                                      </span>
                                    )}
                                  </div>

                                  <p className="text-xs text-zinc-300 leading-snug mb-2.5">
                                    {story.title}
                                  </p>

                                  {story.tasks.length > 0 && (
                                  <div className="w-full h-1 bg-[#1b202c] rounded-full overflow-hidden mb-2">
                                    <div
                                      className={`h-full transition-all ${
                                        progressPct === 100
                                          ? "bg-emerald-400"
                                          : "bg-indigo-400"
                                      }`}
                                      style={{ width: `${progressPct}%` }}
                                    />
                                  </div>
                                  )}

                                  <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                                    <span className="truncate text-zinc-400" title={story.activeAgent}>
                                      {story.activeAgent}
                                    </span>
                                    {story.tasks.length > 0 && (
                                      <span className="shrink-0">
                                        {doneTasks}/{story.tasks.length} tasks
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* MODO 1.5: FILA VERTICAL DE TESTES & VMs ORBSTACK */}
            {centerMode === "testes" && (
              <OrbStackTestQueueView
                repoPath={repoPath}
                onOpenTestFile={(testFilePath) => handleOpenFile(testFilePath)}
              />
            )}

            {centerMode === "sessoes" && (
              <div className="flex-1 min-h-0">
                <PainelDaSessao
                  sessao={sessaoEmFoco(sessoes, repoPath, sessaoEscolhida)}
                  daPasta={sessoesNaPasta}
                  carregando={carregandoSessoes}
                  conflitos={conflitos}
                  onEscolher={escolherSessao}
                  onAbrirArquivo={(caminho, raiz) => {
                    if (raiz && raiz !== repoPath) {
                      setRepoPath(raiz);
                      setSelectedStoryCode("");
                    }
                    setCodeViewMode("diff");
                    handleOpenFile(caminho);
                  }}
                />
              </div>
            )}

            {/* MODO 2: EDITOR DE CÓDIGO EM TELA CHEIA (Sem duplicar no painel direito!) */}
            {centerMode === "codigo" && (
              <div className="flex-1 flex flex-col min-h-0">
                <DraculaCodeViewer
                  filePath={inspectedFilePath}
                  code={
                    inspectedFileContent ||
                    "// Carregando o arquivo da worktree..."
                  }
                  fillHeight={true}
                  isLiveStreaming={!inspectedFilePath.startsWith("commit:")}
                  viewMode={codeViewMode}
                  onChangeViewMode={(m) => setCodeViewMode(m)}
                  autoFollowAgent={autoFollowAgent}
                  onToggleAutoFollow={() => setAutoFollowAgent((v) => !v)}
                />
              </div>
            )}

            {/* MODO 3: VALIDAÇÃO POR VOZ (PO) */}
            {centerMode === "voz" && (
              <div className="flex-1 overflow-y-auto p-4">
                <VoiceRequirementsCall
                  pauta={pautaDaLigacao}
                  rotuloDaOnda={rotulo}
                  onEnviarDecisoes={(markdown) => {
                    setBottomMode("terminal");
                    setBottomOpen(true);
                    terminalRef.current?.colar(markdown);
                  }}
                  onOpenStoryInKanban={(storyCode) => {
                    handleSelectStoryCard(storyCode);
                    setCenterMode("kanban");
                  }}
                />
              </div>
            )}

            {/* MODO 4: ESCOPO & MAPA */}
            {centerMode === "escopo" && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="h-9 px-4 border-b border-[#181b24] flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-1">
                    {[
                      { id: "sequenciador", label: "Sequenciador de Onda" },
                      { id: "guardrails", label: "Guardrails (FAZ / NÃO FAZ)" },
                      { id: "storymap", label: "Story Map (C86 a C89)" },
                      { id: "csd", label: "Matriz CSD & Entrevista" },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          setEscopoSubTab(t.id as typeof escopoSubTab)
                        }
                        className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition ${
                          escopoSubTab === t.id
                            ? "bg-[#1e2330] text-white"
                            : "text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {escopoSubTab === "sequenciador" && (
                    <div className="bg-[#0f1117] border border-[#1a1e28] rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h3 className="text-sm font-medium text-zinc-100">
                            Sequenciador da Onda 30 (C86 a C89)
                          </h3>
                          <p className="text-xs text-zinc-400">
                            Orçamento de esforço das 4 histórias da Rodada Tátil (dados de exemplo, ainda não lidos do mapa)
                          </p>
                        </div>
                        {wave30Validation && (
                          <span
                            className={`px-2.5 py-1 rounded text-xs font-mono border ${
                              wave30Validation.is_valid
                                ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                                : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                            }`}
                          >
                            Esforço Total: {wave30Validation.total_effort}/10
                            {wave30Validation.is_valid ? " · dentro das regras" : " · fora das regras"}
                          </span>
                        )}
                      </div>

                      {wave30Validation && wave30Validation.violations.length > 0 && (
                        <ul className="mb-3 p-2.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 space-y-0.5">
                          {wave30Validation.violations.map((v) => (
                            <li key={v}>{v}</li>
                          ))}
                          <li className="text-amber-300/70">
                            Uma onda pode ficar fora das regras por decisão registrada no mapa (a 30 ficou, com 4 cartões e 10 E).
                          </li>
                        </ul>
                      )}

                      <div className="space-y-2">
                        {waveFeatures.map((feat) => (
                          <div
                            key={feat.id}
                            className="p-3 rounded-md bg-[#13161f] border border-[#1e2330] flex items-center justify-between"
                          >
                            <div>
                              <span className="text-xs font-medium text-zinc-200">
                                {feat.title}
                              </span>
                              <div className="text-[11px] font-mono text-zinc-500 mt-0.5">
                                Onda {feat.waveNumber} ·{" "}
                                {feat.storyCodes.join(", ")}
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded bg-[#1b202d] text-zinc-300 font-mono text-xs">
                              {feat.effort} pts
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {escopoSubTab === "guardrails" && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="bg-[#0f1117] border border-[#1a1e28] rounded-lg p-4">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-3">
                          O que a onda FAZ
                        </h3>
                        <ul className="space-y-2 text-xs text-zinc-300">
                          {doesList.map((item, i) => (
                            <li
                              key={i}
                              className="p-2.5 rounded bg-[#13161f] border border-[#1e2330] flex items-start gap-2"
                            >
                              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-[#0f1117] border border-[#1a1e28] rounded-lg p-4 flex flex-col justify-between">
                        <div>
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-400 mb-1">
                            O que a onda NÃO FAZ
                          </h3>
                          <p className="text-[11px] text-zinc-500 mb-3">
                            Toda regra vai no contexto do agente (botão "Claude com contexto"). Com
                            <code className="mx-1 font-mono text-zinc-400">[bloqueia: termo1, termo2]</code>
                            no fim, ela também barra comandos com esses termos. As iniciais são as da Onda 30.
                          </p>
                          <ul className="space-y-2 text-xs text-zinc-300 mb-4">
                            {doesNotList.map((item, i) => {
                              const bloqueia = /\[bloqueia:/i.test(item);
                              return (
                                <li
                                  key={`${i}-${item}`}
                                  className="p-2.5 rounded bg-[#13161f] border border-[#1e2330] flex items-start gap-2"
                                >
                                  {bloqueia ? (
                                    <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                                  ) : (
                                    <X className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                                  )}
                                  <span className="flex-1">{item}</span>
                                  <button
                                    type="button"
                                    onClick={() => setDoesNotList((lista) => lista.filter((_, j) => j !== i))}
                                    title="Tirar esta regra"
                                    className="text-zinc-600 hover:text-zinc-300 cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        </div>

                        <form
                          onSubmit={handleAddDoesNotRule}
                          className="flex gap-2"
                        >
                          <input
                            type="text"
                            value={newDoesNotRule}
                            onChange={(e) => setNewDoesNotRule(e.target.value)}
                            placeholder="Novo limite (ex: Não usa lib de animação [bloqueia: gsap, framer-motion])"
                            className="flex-1 bg-[#13161f] border border-[#232836] rounded px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
                          />
                          <button
                            type="submit"
                            className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Adicionar
                          </button>
                        </form>
                      </div>
                    </div>
                  )}

                  {escopoSubTab === "storymap" && (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      {syncedStories.map((st) => (
                        <div
                          key={st.id}
                          onClick={() => handleSelectStoryCard(st.code)}
                          className="p-3 rounded-lg bg-[#0f1117] border border-[#1a1e28] hover:border-indigo-500/40 cursor-pointer transition"
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="font-mono text-xs font-semibold text-indigo-400">
                              {st.code}
                            </span>
                            <span className="text-[10px] font-mono text-zinc-500">
                              {st.gherkinScenarios.length} cenários
                            </span>
                          </div>
                          <p className="text-xs text-zinc-200 mb-2">
                            {st.title}
                          </p>
                          <div className="text-[11px] font-mono text-zinc-500">
                            {st.tasks.filter((t) => t.status === "DONE").length}/
                            {st.tasks.length} tasks prontas
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {escopoSubTab === "csd" && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {(["CERTAINTY", "SUPPOSITION", "DOUBT"] as const).map(
                          (cat) => {
                            const meta = {
                              CERTAINTY: {
                                title: "Certezas",
                                badge: "text-emerald-400",
                              },
                              SUPPOSITION: {
                                title: "Suposições",
                                badge: "text-amber-400",
                              },
                              DOUBT: {
                                title: "Dúvidas",
                                badge: "text-rose-400",
                              },
                            }[cat];
                            return (
                              <div
                                key={cat}
                                className="bg-[#0f1117] border border-[#1a1e28] rounded-lg p-3.5"
                              >
                                <h3
                                  className={`text-xs font-semibold uppercase tracking-wider mb-2.5 ${meta.badge}`}
                                >
                                  {meta.title}
                                </h3>
                                <ul className="space-y-2 text-xs text-zinc-300">
                                  {csdItems
                                    .filter((i) => i.category === cat)
                                    .map((item) => (
                                      <li
                                        key={item.id}
                                        className="p-2.5 rounded bg-[#13161f] border border-[#1e2330]"
                                      >
                                        {item.content}
                                      </li>
                                    ))}
                                </ul>
                              </div>
                            );
                          }
                        )}
                      </div>

                      <div className="bg-[#0f1117] border border-[#1a1e28] rounded-lg p-4">
                        <label className="block text-xs font-medium text-zinc-300 mb-2">
                          Validador The Mom Test (Detectar Viés de Pergunta)
                        </label>
                        <input
                          type="text"
                          value={interviewQuestion}
                          onChange={(e) => setInterviewQuestion(e.target.value)}
                          placeholder="Ex: Você gostaria que tivesse um fogo subindo na tela?"
                          className="w-full bg-[#13161f] border border-[#232836] rounded px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
                        />
                        {biasResult && (
                          <div className="mt-2 text-xs text-zinc-300">
                            {biasResult.has_bias ? (
                              <span className="text-rose-400">
                                {biasResult.warning_message} — Sugestão:{" "}
                                {biasResult.suggested_rewrite}
                              </span>
                            ) : (
                              <span className="text-emerald-400">
                                Pergunta livre de viés futuro (aprovada pelo
                                roteiro C85).
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* MODO 5: PROTÓTIPO INTERATIVO */}
            {centerMode === "prototipo" && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="h-9 px-4 border-b border-[#181b24] flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-1.5">
                    {[
                      {
                        label: "Conceito Chama",
                        url: "http://localhost:5210/rodada.html?conceito=chama",
                      },
                      {
                        label: "Degrau 3 (Fogo)",
                        url: "http://localhost:5210/rodada.html?conceito=chama&seq=3",
                      },
                      {
                        label: "Degrau 7 (Raios)",
                        url: "http://localhost:5210/rodada.html?conceito=chama&seq=7",
                      },
                      {
                        label: "Fim Perfeita",
                        url: "http://localhost:5210/rodada.html?conceito=chama&fim=perfeita",
                      },
                    ].map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setActiveScreenUrl(preset.url)}
                        className={`px-2.5 py-1 rounded text-xs cursor-pointer transition ${
                          activeScreenUrl === preset.url
                            ? "bg-indigo-600 text-white"
                            : "bg-[#141720] text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <a
                    href={activeScreenUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-indigo-400 hover:underline flex items-center gap-1"
                  >
                    <span>Abrir no navegador</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="flex-1 bg-black">
                  <iframe
                    src={activeScreenUrl}
                    title="Protótipo Onda 30"
                    className="w-full h-full border-0"
                  />
                </div>
              </div>
            )}
          </main>

          {/* -----------------------------------------------------------------
              PARTIÇÃO 3: PAINEL DIREITO MOLDÁVEL (História OU Split de Código)
              Nunca abre um segundo terminal duplicado!
             ----------------------------------------------------------------- */}
          {rightOpen && (
            <>
              {/* DIVISÓRIA ARRASTÁVEL DIREITA */}
              <div
                onMouseDown={() => setDraggingDivider("right")}
                onDoubleClick={() => setRightWidth(430)}
                title="Arraste para estender ou encolher o painel direito (Duplo-clique para resetar)"
                className={`w-1 cursor-col-resize shrink-0 transition-colors ${
                  draggingDivider === "right"
                    ? "bg-indigo-500"
                    : "bg-[#181b24] hover:bg-indigo-500/60"
                }`}
              />

              <aside
                style={{ width: `${rightWidth}px` }}
                className="bg-[#0e1015] flex flex-col shrink-0 overflow-hidden"
              >
                {/* Header limpo do Painel Direito: alterna entre História e Split de Código */}
                <div className="h-8 px-3 border-b border-[#181b24] flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setRightMode("historia")}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer transition ${
                        effectiveRightMode === "historia"
                          ? "bg-[#1f2432] text-white"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      História {selectedStory?.code.split(" ")[0] ?? "-"}
                    </button>

                    {/* Só mostra a opção de Editor Split quando o centro NÃO é o Editor */}
                    {centerMode !== "codigo" && (
                      <button
                        type="button"
                        onClick={() => setRightMode("codigo_split")}
                        className={`px-2 py-0.5 rounded text-[11px] font-medium flex items-center gap-1.5 cursor-pointer transition ${
                          effectiveRightMode === "codigo_split"
                            ? "bg-[#1f2432] text-emerald-300"
                            : "text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        <span className="font-mono truncate max-w-[140px]">
                          {inspectedFilePath.split("/").pop()}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Seletor rápido das histórias da onda */}
                  <div className="flex items-center gap-1 overflow-x-auto max-w-[45%]">
                    {syncedStories.map((st) => {
                      const shortId = st.code.split(" ")[0];
                      const isSel = selectedStory?.code === st.code;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            setSelectedStoryCode(st.code);
                            setRightMode("historia");
                          }}
                          className={`px-1.5 py-0.5 rounded font-mono text-[10px] cursor-pointer transition ${
                            isSel
                              ? "bg-indigo-500/25 text-indigo-200 border border-indigo-500/40"
                              : "text-zinc-500 hover:text-zinc-300"
                          }`}
                        >
                          {shortId}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* CONTEÚDO A: EDITOR EM SPLIT LATERAL (Quando o centro está no Kanban/Voz/Escopo) */}
                {effectiveRightMode === "codigo_split" ? (
                  <div className="flex-1 flex flex-col min-h-0">
                    <DraculaCodeViewer
                      filePath={inspectedFilePath}
                      code={
                        inspectedFileContent ||
                        "// Carregando o arquivo da worktree..."
                      }
                      fillHeight={true}
                      isLiveStreaming={!inspectedFilePath.startsWith("commit:")}
                      viewMode={codeViewMode}
                      onChangeViewMode={(m) => setCodeViewMode(m)}
                      autoFollowAgent={autoFollowAgent}
                      onToggleAutoFollow={() => setAutoFollowAgent((v) => !v)}
                    />
                  </div>
                ) : (
                  /* CONTEÚDO B: INSPETOR LIMPO DA HISTÓRIA (Sem terminal duplicado embaixo!) */
                  <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                    <div className="p-3 border-b border-[#181b24] bg-[#11131a]">
                      <div className="text-xs font-medium text-zinc-100 leading-snug mb-2.5">
                        {historiaDoInspetor.title}
                      </div>

                      {/* Stepper dos 4 passos TDD da história */}
                      {selectedStoryTelemetry && (
                        <div className="grid grid-cols-4 gap-1">
                          {[
                            { suffix: "-1-teste", label: "1. Teste" },
                            { suffix: "-2-construcao", label: "2. Código" },
                            { suffix: "-3-revisao", label: "3. Revisão" },
                            { suffix: "-4-conserto", label: "4. Conserto" },
                          ].map((step) => {
                            const fullStep = `${selectedStoryTelemetry.story_id}${step.suffix}`;
                            const isDone =
                              completedStepsList.includes(fullStep);
                            const isRunning =
                              liveSnapshot?.active_workflow_step === fullStep;
                            return (
                              <div
                                key={step.suffix}
                                className={`px-1.5 py-1 rounded text-center font-mono text-[10px] border ${
                                  isDone
                                    ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/25"
                                    : isRunning
                                    ? "bg-amber-500/15 text-amber-300 border-amber-500/40 animate-pulse"
                                    : "bg-[#151821] text-zinc-500 border-[#1e2330]"
                                }`}
                              >
                                {isDone ? "✓ " : isRunning ? "● " : ""}
                                {step.label}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="flex items-center gap-1 mt-2.5">
                        {[
                          {
                            id: "tasks",
                            label: `Tasks (${historiaDoInspetor.tasks.length})`,
                          },
                          {
                            id: "gherkin",
                            label: `Gherkin (${historiaDoInspetor.gherkinScenarios.length})`,
                          },
                          {
                            id: "commits",
                            label: `Commits (${
                              liveSnapshot?.recent_commits.length || 0
                            })`,
                          },
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() =>
                              setInspectorSection(
                                tab.id as typeof inspectorSection
                              )
                            }
                            className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer transition ${
                              inspectorSection === tab.id
                                ? "bg-indigo-600 text-white"
                                : "text-zinc-400 hover:text-zinc-200 hover:bg-[#181c26]"
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-3 space-y-2">
                      {inspectorSection === "tasks" &&
                        historiaDoInspetor.tasks.map((t, idx) => {
                          const isDone = t.status === "DONE";
                          const isRunning = t.status === "IN_PROGRESS";
                          const liveTask =
                            selectedStoryTelemetry?.tasks[idx] || null;
                          const matchedFiles = liveTask?.matched_files || [];

                          return (
                            <div
                              key={t.id}
                              className={`p-2.5 rounded-md border ${
                                isRunning
                                  ? "bg-[#151924] border-amber-500/40"
                                  : "bg-[#12151d] border-[#1c202c]"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2 min-w-0">
                                  {isDone ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                  ) : isRunning ? (
                                    <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0 mt-0.5" />
                                  ) : (
                                    <span className="w-3.5 h-3.5 rounded-full border border-zinc-600 shrink-0 mt-0.5" />
                                  )}
                                  <span className="text-xs text-zinc-200 leading-snug">
                                    {t.title}
                                  </span>
                                </div>
                              </div>

                              {matchedFiles.length > 0 && (
                                <div className="mt-2 pl-5 flex flex-wrap gap-1">
                                  {matchedFiles.map((mf) => {
                                    const active =
                                      inspectedFilePath === mf.path;
                                    const dot = getFileDotStyle(
                                      mf.status_code,
                                      mf.is_dirty
                                    );
                                    return (
                                      <button
                                        key={mf.path}
                                        type="button"
                                        onClick={() => handleOpenFile(mf.path)}
                                        className={`px-2 py-0.5 rounded font-mono text-[10px] flex items-center gap-1.5 border cursor-pointer transition ${
                                          active
                                            ? "bg-indigo-600 text-white border-indigo-400"
                                            : "bg-[#171b26] hover:bg-[#1f2433] text-zinc-300 border-[#23293a]"
                                        }`}
                                      >
                                        <span
                                          className={`w-1.5 h-1.5 rounded-full ${dot.dotClass}`}
                                        />
                                        <span>{mf.file_name}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}

                      {inspectorSection === "gherkin" &&
                        historiaDoInspetor.gherkinScenarios.map((sc, i) => (
                          <div
                            key={sc.id}
                            className="p-2.5 rounded-md bg-[#12151d] border border-[#1c202c] text-xs space-y-1 font-mono"
                          >
                            <div className="flex items-center justify-between text-[10px] font-sans mb-1">
                              <span className="text-zinc-400 font-semibold">
                                Cenário #{i + 1}
                              </span>
                              <span
                                className={
                                  sc.status === "PASSED"
                                    ? "text-emerald-400"
                                    : sc.status === "FAILED"
                                      ? "text-rose-400"
                                      : sc.status === "MANUAL"
                                        ? "text-sky-400"
                                        : "text-amber-400"
                                }
                                title={
                                  sc.status === "MANUAL"
                                    ? "Sem teste automático: conferir no aparelho ou de ouvido"
                                    : undefined
                                }
                              >
                                {sc.status === "PASSED"
                                  ? "✓ Passa"
                                  : sc.status === "FAILED"
                                    ? "✗ Falhando"
                                    : sc.status === "MANUAL"
                                      ? "✋ Conferir na mão"
                                      : "● Pendente"}
                              </span>
                            </div>
                            <p className="text-zinc-300">
                              <span className="text-indigo-400">Dado </span>
                              {sc.given}
                            </p>
                            {sc.when && (
                              <p className="text-zinc-300">
                                <span className="text-amber-400">Quando </span>
                                {sc.when}
                              </p>
                            )}
                            {sc.then && (
                              <p className="text-zinc-300">
                                <span className="text-emerald-400">Então </span>
                                {sc.then}
                              </p>
                            )}
                            {sc.reason && (
                              <p className="text-[10px] font-sans text-zinc-500 leading-snug pt-1 border-t border-[#1c202c]">
                                {sc.reason}
                              </p>
                            )}
                          </div>
                        ))}

                      {inspectorSection === "commits" &&
                        (liveSnapshot?.recent_commits || []).map((commitLine) => {
                          const spaceIdx = commitLine.indexOf(" ");
                          const hash =
                            spaceIdx > 0
                              ? commitLine.slice(0, spaceIdx)
                              : commitLine.slice(0, 7);
                          const subject =
                            spaceIdx > 0
                              ? commitLine.slice(spaceIdx + 1)
                              : commitLine;
                          return (
                            <button
                              key={commitLine}
                              type="button"
                              onClick={() => handleOpenFile(`commit:${hash}`)}
                              className="w-full text-left p-2.5 rounded-md bg-[#12151d] hover:bg-[#171b26] border border-[#1c202c] transition cursor-pointer"
                            >
                              <div className="flex items-center justify-between text-[11px] font-mono mb-0.5">
                                <span className="text-emerald-400 font-semibold">
                                  {hash}
                                </span>
                                <span className="text-zinc-500">
                                  ver diff →
                                </span>
                              </div>
                              <div className="text-xs text-zinc-300 truncate">
                                {subject}
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}
              </aside>
            </>
          )}
        </div>

        {/* -----------------------------------------------------------------
            PARTIÇÃO 4: GAVETA DE BAIXO (terminal integrado, leitura rápida e pasta)
            Fica montada mesmo escondida, para o terminal não morrer ao fechar.
           ----------------------------------------------------------------- */}
        {bottomOpen && (
          <div
            onMouseDown={() => setDraggingDivider("bottom")}
            onDoubleClick={() => setBottomHeight(220)}
            title="Arraste para ajustar a altura do painel inferior"
            className={`h-1 cursor-row-resize shrink-0 transition-colors ${
              draggingDivider === "bottom"
                ? "bg-indigo-500"
                : "bg-[#181b24] hover:bg-indigo-500/60"
            }`}
          />
        )}
        <GavetaInferior
          aberta={bottomOpen}
          altura={bottomHeight}
          aba={bottomMode}
          onTrocarAba={setBottomMode}
          onFechar={() => setBottomOpen(false)}
          repoPath={repoPath}
          foto={liveSnapshot}
          terminalRef={terminalRef}
          montarContexto={montarContexto}
          rotuloDoContexto={selectedStory ? `história ${selectedStory.code}` : "sem história"}
          executarLeitura={executarLeitura}
        />
      </div>

      {/* =====================================================================
          MODAL COMMAND PALETTE (⌘K)
         ===================================================================== */}
      {commandPaletteOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
          onClick={() => setCommandPaletteOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-[#11141c] border border-[#252b3b] rounded-xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3.5 py-2.5 border-b border-[#1d2230] flex items-center gap-2.5">
              <Search className="w-4 h-4 text-indigo-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                placeholder="Buscar arquivo mexido nesta worktree..."
                className="flex-1 bg-transparent text-xs text-zinc-100 focus:outline-none"
              />
              <kbd className="px-1.5 py-0.5 rounded bg-[#1a1f2c] text-[10px] font-mono text-zinc-400">
                ESC
              </kbd>
            </div>
            <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
              {commandPaletteItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onSelect}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#191e2b] flex items-center justify-between gap-2 cursor-pointer transition"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-zinc-100 truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] font-mono text-zinc-500 truncate">
                      {item.subtitle}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                    {item.badge}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default App;
