import { useMemo, useRef, useState } from "react";
import type { CliEngine, UserStoryCard } from "./types";
import { INITIAL_STORIES } from "./data/initialProject";
import {
  buildContextXmlLocal,
  executeTerminalCommand,
  type CodeViewMode,
  type LiveModifiedFileEntry,
  type SessaoAoVivo,
} from "./services/tauriBridge";
import { cartoesDaFoto, gherkinDaHistoria, rotuloDaOnda } from "./lib/telemetria";
import { montarPautaDaOnda } from "./lib/voz/pauta";
import { sessoesDaPasta } from "./lib/sessoes";
import { ondaNoutraPasta } from "./lib/pastas";
import { GavetaInferior, type AbaDaGaveta } from "./components/GavetaInferior";
import { useSessoes } from "./components/sessoes/useSessoes";
import { useConflitos } from "./components/sessoes/useConflitos";
import { VisaoDasSessoes } from "./components/sessoes/VisaoDasSessoes";
import { useAjustes } from "./components/painel/useAjustes";
import type { TerminalIntegradoHandle } from "./components/TerminalIntegrado";
import { DraculaCodeViewer } from "./components/DraculaCodeViewer";
import { VoiceRequirementsCall } from "./components/VoiceRequirementsCall";
import { OrbStackTestQueueView } from "./components/OrbStackTestQueueView";
import { PAUTA_ONDA_30 } from "./data/pautaOnda30";
import { MODO_DEMONSTRACAO, type CenterStageMode, type RightPaneMode } from "./components/painel/tipos";
import { useParticoes } from "./components/painel/useParticoes";
import { usePastaLida } from "./components/painel/usePastaLida";
import { useConteudoDoArquivo, useFotoDaWorktree } from "./components/painel/useLeituraDaWorktree";
import { BarraDoTopo } from "./components/painel/BarraDoTopo";
import { LateralDaPasta } from "./components/painel/LateralDaPasta";
import { QuadroKanban } from "./components/painel/QuadroKanban";
import { useKanbanDoProjeto } from "./components/painel/useKanbanDoProjeto";
import { LimitesDoAgente } from "./components/painel/LimitesDoAgente";
import { VisaoDeRequisitos } from "./components/requisitos/VisaoDeRequisitos";
import { lerDocumentosDoProjeto } from "./services/documentos";
import { contextoDoProduto } from "./lib/requisitos/quadro";
import { InspetorDaHistoria } from "./components/painel/InspetorDaHistoria";
import { PainelDireito } from "./components/painel/PainelDireito";
import { PaletaDeComandos } from "./components/painel/PaletaDeComandos";
import { useNaoFaz } from "./components/painel/useNaoFaz";

const cliEngine: CliEngine = "claude";

export function App() {
  const { ajustes, mudar: mudarAjustes } = useAjustes();
  const [centerMode, setCenterMode] = useState<CenterStageMode>("kanban");
  const [rightMode, setRightMode] = useState<RightPaneMode>("historia");
  const [bottomMode, setBottomMode] = useState<AbaDaGaveta>("terminal");
  const terminalRef = useRef<TerminalIntegradoHandle | null>(null);
  const particoes = useParticoes();
  const { bottomOpen, setBottomOpen, setRightOpen, draggingDivider, setDraggingDivider } = particoes;

  // A worktree lida: a escolhida na tela (guardada no aparelho) ou a sugerida pelo Rust,
  // que é a de diário de onda mais recente.
  const { worktrees, repoPath, setRepoPath, docs } = usePastaLida();
  // As sessões do Claude abertas na máquina (em qualquer projeto) e a escolhida na lista.
  const { sessoes, carregando: carregandoSessoes } = useSessoes();
  const [sessaoEscolhida, setSessaoEscolhida] = useState<string | null>(null);
  const conflitos = useConflitos(repoPath);

  // O "não faz" entra no contexto do agente e barra comandos da leitura rápida.
  const [doesNotList, setDoesNotList] = useNaoFaz();

  // Começa no mapa de histórias (existe em toda worktree que segue a convenção); com
  // "Seguir" ligado, troca para o arquivo que o agente mexeu por último.
  const [inspectedFilePath, setInspectedFilePath] = useState<string>("docs/02-mapa-de-historias.md");
  const [codeViewMode, setCodeViewMode] = useState<CodeViewMode>("code");
  const [autoFollowAgent, setAutoFollowAgent] = useState<boolean>(true);
  const [selectedStoryCode, setSelectedStoryCode] = useState<string>("");

  const { liveSnapshot, refreshLiveWorktree } = useFotoDaWorktree(
    repoPath,
    autoFollowAgent,
    setInspectedFilePath,
    setSelectedStoryCode
  );
  const inspectedFileContent = useConteudoDoArquivo(inspectedFilePath, codeViewMode, repoPath);

  // Se o centro for "codigo", o painel direito NUNCA mostra "codigo_split" (evita 2 terminais/editores abertos!)
  const effectiveRightMode: RightPaneMode = centerMode === "codigo" ? "historia" : rightMode;

  function escolherSessao(sessao: SessaoAoVivo) {
    setSessaoEscolhida(sessao.session_id);
    if (sessao.worktree_root !== repoPath) {
      setRepoPath(sessao.worktree_root);
      setSelectedStoryCode("");
    }
    setCenterMode("sessoes");
  }

  // Os cartões vêm da onda que a worktree está rodando (mapa + diário + git). As quatro
  // histórias fixas da Onda 30 só aparecem no modo navegador, como demonstração.
  const cartoesAoVivo = useMemo(() => cartoesDaFoto(liveSnapshot), [liveSnapshot]);
  const syncedStories = useMemo<UserStoryCard[]>(
    () => cartoesAoVivo ?? (MODO_DEMONSTRACAO ? INITIAL_STORIES : []),
    [cartoesAoVivo]
  );

  // O Kanban é do projeto inteiro (todas as worktrees e a fila do mapa); no modo navegador,
  // as histórias de exemplo.
  const cartoesDoProjeto = useKanbanDoProjeto(centerMode === "kanban", worktrees, repoPath, liveSnapshot);
  const cartoesDoQuadro = cartoesDoProjeto.length > 0 ? cartoesDoProjeto : syncedStories;

  const selectedStory: UserStoryCard | undefined = useMemo(
    () => [...syncedStories, ...cartoesDoQuadro].find((s) => s.code === selectedStoryCode) || syncedStories[0],
    [syncedStories, cartoesDoQuadro, selectedStoryCode]
  );

  const selectedStoryTelemetry = useMemo(() => {
    if (!liveSnapshot?.stories_telemetry || !selectedStory) return null;
    const id = selectedStory.code.split(" ")[0];
    return liveSnapshot.stories_telemetry.find((t) => t.story_id === id) || null;
  }, [liveSnapshot, selectedStory]);

  const rotulo = MODO_DEMONSTRACAO && !liveSnapshot ? "Onda 30" : rotuloDaOnda(liveSnapshot);
  const pautaDaLigacao = useMemo(
    () => (cartoesAoVivo ? montarPautaDaOnda(cartoesAoVivo, [], rotulo) : MODO_DEMONSTRACAO ? PAUTA_ONDA_30 : []),
    [cartoesAoVivo, rotulo]
  );

  const dirtyFilesList = useMemo<LiveModifiedFileEntry[]>(
    () => (liveSnapshot?.recent_modified_files || []).filter((f) => f.is_dirty),
    [liveSnapshot]
  );

  // Ao clicar em um arquivo: se o centro for Kanban, abre no split lateral direito; se preferir tela cheia, basta ir em "Código"
  function handleOpenFile(filePath: string, forceCenter = false) {
    setAutoFollowAgent(false);
    setInspectedFilePath(filePath);
    if (filePath.startsWith("commit:") || codeViewMode === "diary") setCodeViewMode("code");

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

  /** O cartão de outra worktree leva o painel para a pasta dele. */
  function abrirCartao(cartao: UserStoryCard) {
    if (cartao.worktreePath && cartao.worktreePath !== repoPath) setRepoPath(cartao.worktreePath);
    handleSelectStoryCard(cartao.code);
  }

  // A visão e o "para quem" do contexto do agente vêm do documento de produto da pasta lida.
  async function contextoDaPasta() {
    const { visao, paraQuem } = contextoDoProduto((await lerDocumentosDoProjeto(repoPath)).produto);
    return {
      visao: visao || "A pasta lida não tem a seção Visão no documento de produto.",
      paraQuem: (paraQuem || "não declarado no documento de produto").replace(/"/g, "'"),
    };
  }

  async function montarContexto(): Promise<string> {
    const { visao, paraQuem } = await contextoDaPasta();
    return buildContextXmlLocal(visao, paraQuem, "", doesNotList, gherkinDaHistoria(selectedStory));
  }

  async function executarLeitura(comando: string) {
    const { visao, paraQuem } = await contextoDaPasta();
    return executeTerminalCommand(comando, cliEngine, visao, paraQuem, "", doesNotList, gherkinDaHistoria(selectedStory), repoPath);
  }

  const dirtyCount = dirtyFilesList.length;
  const activeStep = liveSnapshot?.active_workflow_step || (MODO_DEMONSTRACAO ? "30.4-2-construcao" : "");
  const completedStepsList = liveSnapshot?.completed_workflow_steps || [];
  const folderGroups = liveSnapshot?.folder_groups || [];
  const worktreeAtual = worktrees.find((w) => w.path === (liveSnapshot?.worktree_path || repoPath));
  const nomeDaPasta =
    worktreeAtual?.name || liveSnapshot?.worktree_path.split("/").pop() || repoPath?.split("/").pop() || "";
  const sessoesNaPasta = sessoesDaPasta(sessoes, repoPath);
  const ondaAoLado = MODO_DEMONSTRACAO ? null : ondaNoutraPasta(worktrees, repoPath);

  // O visor do arquivo aberto: no palco (modo Código) ou ao lado dele, nunca nos dois.
  const visor = (
    <div className="flex-1 flex flex-col min-h-0">
      <DraculaCodeViewer
        filePath={inspectedFilePath}
        code={inspectedFileContent || "// Carregando o arquivo da worktree..."}
        fillHeight={true}
        isLiveStreaming={!inspectedFilePath.startsWith("commit:")}
        viewMode={codeViewMode}
        onChangeViewMode={(m) => setCodeViewMode(m)}
        autoFollowAgent={autoFollowAgent}
        onToggleAutoFollow={() => setAutoFollowAgent((v) => !v)}
      />
    </div>
  );

  return (
    <div
      className={`h-screen w-screen overflow-hidden flex flex-col bg-fundo text-zinc-200 font-sans antialiased ${
        draggingDivider ? "select-none cursor-col-resize" : "select-none"
      }`}
    >
      <BarraDoTopo
        particoes={particoes}
        worktrees={worktrees}
        repoPath={repoPath}
        setRepoPath={setRepoPath}
        setSessaoEscolhida={setSessaoEscolhida}
        setSelectedStoryCode={setSelectedStoryCode}
        sessoes={sessoes}
        onEscolherSessao={escolherSessao}
        ajustes={ajustes}
        mudarAjustes={mudarAjustes}
        nomeDaPasta={nomeDaPasta}
        bottomMode={bottomMode}
        setBottomMode={setBottomMode}
        liveSnapshot={liveSnapshot}
        activeStep={activeStep}
        rotulo={rotulo}
        completedStepsList={completedStepsList}
        ondaAoLado={ondaAoLado}
        dirtyCount={dirtyCount}
        centerMode={centerMode}
        setCenterMode={setCenterMode}
      />

      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* O palco central: um modo por vez */}
          <main className="flex-1 flex flex-col min-w-[300px] bg-fundo overflow-hidden">
            {centerMode === "kanban" && (
              <QuadroKanban
                projeto={worktreeAtual?.repo_name || nomeDaPasta}
                pastaAtual={repoPath}
                conflitos={conflitos}
                cartoes={cartoesDoQuadro}
                sessoesNaPasta={sessoesNaPasta}
                setCenterMode={setCenterMode}
                selectedStory={selectedStory}
                onAbrirCartao={abrirCartao}
              />
            )}

            {centerMode === "testes" && (
              <OrbStackTestQueueView repoPath={repoPath} onOpenTestFile={(testFilePath) => handleOpenFile(testFilePath)} />
            )}

            {centerMode === "sessoes" && (
              <VisaoDasSessoes
                sessoes={sessoes}
                carregando={carregandoSessoes}
                pastaAtual={repoPath}
                escolhida={sessaoEscolhida}
                conflitos={conflitos}
                onEscolher={escolherSessao}
                onFechar={() => setSessaoEscolhida(null)}
                onAbrirArquivo={(caminho, raiz) => {
                  if (raiz && raiz !== repoPath) {
                    setRepoPath(raiz);
                    setSelectedStoryCode("");
                  }
                  setCodeViewMode("diff");
                  handleOpenFile(caminho, true);
                }}
              />
            )}

            {centerMode === "codigo" && (
              <div className="flex-1 flex min-h-0">
                {particoes.leftOpen && (
                  <>
                    <LateralDaPasta
                      leftWidth={particoes.leftWidth}
                      nomeDaPasta={nomeDaPasta}
                      refreshLiveWorktree={refreshLiveWorktree}
                      dirtyCount={dirtyCount}
                      dirtyFilesList={dirtyFilesList}
                      inspectedFilePath={inspectedFilePath}
                      handleOpenFile={handleOpenFile}
                      rotulo={rotulo}
                      folderGroups={folderGroups}
                      docs={docs}
                    />

                    {/* DIVISÓRIA ARRASTÁVEL ESQUERDA */}
                    <div
                      onMouseDown={() => setDraggingDivider("left")}
                      onDoubleClick={() => particoes.setLeftWidth(232)}
                      title="Arraste para redimensionar a coluna esquerda (Duplo-clique para resetar)"
                      className={`w-1 cursor-col-resize shrink-0 transition-colors ${
                        draggingDivider === "left" ? "bg-indigo-500" : "bg-elevado hover:bg-indigo-500/60"
                      }`}
                    />
                  </>
                )}
                {visor}
              </div>
            )}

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

            {(centerMode === "diamante" || centerMode === "quadro" || centerMode === "storymap") && (
              <VisaoDeRequisitos modo={centerMode} repoPath={repoPath} setCenterMode={setCenterMode} />
            )}
          </main>

          {particoes.rightOpen && (centerMode === "kanban" || centerMode === "testes") && (
            <PainelDireito
              draggingDivider={draggingDivider}
              setDraggingDivider={setDraggingDivider}
              rightWidth={particoes.rightWidth}
              setRightWidth={particoes.setRightWidth}
              effectiveRightMode={effectiveRightMode}
              setRightMode={setRightMode}
              centerMode={centerMode}
              selectedStory={selectedStory}
              syncedStories={syncedStories}
              setSelectedStoryCode={setSelectedStoryCode}
              inspectedFilePath={inspectedFilePath}
              onFechar={() => setRightOpen(false)}
              visor={visor}
              inspetor={
                <InspetorDaHistoria
                  selectedStory={selectedStory}
                  selectedStoryTelemetry={selectedStoryTelemetry}
                  completedStepsList={completedStepsList}
                  liveSnapshot={liveSnapshot}
                  inspectedFilePath={inspectedFilePath}
                  handleOpenFile={handleOpenFile}
                />
              }
            />
          )}
        </div>

        {/* A gaveta de baixo (terminal integrado, leitura rápida e pasta). Fica montada mesmo
            escondida, para o terminal não morrer ao fechar. */}
        {bottomOpen && (
          <div
            onMouseDown={() => setDraggingDivider("bottom")}
            onDoubleClick={() => particoes.setBottomHeight(220)}
            title="Arraste para ajustar a altura do painel inferior"
            className={`h-1 cursor-row-resize shrink-0 transition-colors ${
              draggingDivider === "bottom" ? "bg-indigo-500" : "bg-elevado hover:bg-indigo-500/60"
            }`}
          />
        )}
        <GavetaInferior
          aberta={bottomOpen}
          altura={particoes.bottomHeight}
          aba={bottomMode}
          onTrocarAba={setBottomMode}
          onFechar={() => setBottomOpen(false)}
          repoPath={repoPath}
          foto={liveSnapshot}
          terminalRef={terminalRef}
          montarContexto={montarContexto}
          rotuloDoContexto={selectedStory ? `história ${selectedStory.code}` : "sem história"}
          executarLeitura={executarLeitura}
          limites={<LimitesDoAgente doesNotList={doesNotList} setDoesNotList={setDoesNotList} />}
        />
      </div>

      {particoes.commandPaletteOpen && (
        <PaletaDeComandos
          arquivos={liveSnapshot?.recent_modified_files ?? []}
          handleOpenFile={handleOpenFile}
          setCommandPaletteOpen={particoes.setCommandPaletteOpen}
        />
      )}
    </div>
  );
}
export default App;
