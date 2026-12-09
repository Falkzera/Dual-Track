import { useMemo, useRef, useState } from "react";
import type { UserStoryCard } from "./types";
import { INITIAL_STORIES } from "./data/initialProject";
import { gravarContextoDoAgente, type CodeViewMode, type LiveModifiedFileEntry, type SessaoAoVivo } from "./services/tauriBridge";
import { cartoesDaFoto, rotuloDaOnda } from "./lib/telemetria";
import { montarPautaDaOnda } from "./lib/voz/pauta";
import { sessoesDoProjeto } from "./lib/sessoes";
import { ondaNoutraPasta } from "./lib/pastas";
import { GavetaInferior, type AbaDaGaveta } from "./components/GavetaInferior";
import { useSessoes } from "./components/sessoes/useSessoes";
import { useConflitos } from "./components/sessoes/useConflitos";
import { PainelDaSessao } from "./components/sessoes/PainelDaSessao";
import { useAjustes } from "./components/painel/useAjustes";
import type { TerminalIntegradoHandle } from "./components/TerminalIntegrado";
import { DraculaCodeViewer } from "./components/DraculaCodeViewer";
import { VoiceRequirementsCall } from "./components/VoiceRequirementsCall";
import { OrbStackTestQueueView } from "./components/OrbStackTestQueueView";
import { PAUTA_ONDA_30 } from "./data/pautaOnda30";
import { MODO_DEMONSTRACAO, oQueFicaAoLado, type CenterStageMode, type RightPaneMode, visaoDoModo } from "./components/painel/tipos";
import { useParticoes } from "./components/painel/useParticoes";
import { usePastaLida } from "./components/painel/usePastaLida";
import { useConteudoDoArquivo, useFotoDaWorktree } from "./components/painel/useLeituraDaWorktree";
import { BarraDoTopo } from "./components/painel/BarraDoTopo";
import { LateralDaPasta } from "./components/painel/LateralDaPasta";
import { QuadroKanban } from "./components/painel/QuadroKanban";
import { useKanbanDoProjeto } from "./components/painel/useKanbanDoProjeto";
import { LimitesDoAgente } from "./components/painel/LimitesDoAgente";
import { VisaoDeRequisitos } from "./components/requisitos/VisaoDeRequisitos";
import { InspetorDaHistoria } from "./components/painel/InspetorDaHistoria";
import { PainelDireito } from "./components/painel/PainelDireito";
import { PaletaDeComandos } from "./components/painel/PaletaDeComandos";
import { useNaoFaz } from "./components/painel/useNaoFaz";
import { useContextoDoAgente } from "./components/painel/useContextoDoAgente";
import { Divisoria } from "./components/painel/Divisoria";
import { BoasVindas } from "./components/projeto/BoasVindas";
import { MenuDoProjeto } from "./components/projeto/MenuDoProjeto";
import { JanelasDoProjeto, janelaInicial, type JanelaAberta } from "./components/projeto/JanelasDoProjeto";

export function App() {
  const { ajustes, mudar: mudarAjustes } = useAjustes();
  const [centerMode, setCenterMode] = useState<CenterStageMode>("kanban");
  const [rightMode, setRightMode] = useState<RightPaneMode>("historia");
  const [bottomMode, setBottomMode] = useState<AbaDaGaveta>("terminal");
  const terminalRef = useRef<TerminalIntegradoHandle | null>(null);
  const particoes = useParticoes();
  const { bottomOpen, setBottomOpen, setRightOpen, draggingDivider, setDraggingDivider } = particoes;

  // O projeto aberto e a worktree lida nele: a escolhida na tela (guardada no aparelho) ou a
  // sugerida pelo Rust, que é a de diário de onda mais recente.
  const { projeto, recentes, projetosLidos, abrir, erro, worktrees, repoPath, setRepoPath, docs } = usePastaLida();
  const [janela, setJanela] = useState<JanelaAberta>(janelaInicial);
  // As sessões do Claude abertas no projeto e a escolhida na lista.
  const { sessoes: todasAsSessoes, carregando: carregandoSessoes } = useSessoes();
  const sessoes = useMemo(() => sessoesDoProjeto(todasAsSessoes, projeto?.raiz ?? null), [todasAsSessoes, projeto?.raiz]);
  const [sessaoEscolhida, setSessaoEscolhida] = useState<string | null>(null);
  const conflitos = useConflitos(repoPath);

  // O "não faz" entra no contexto do agente e barra comandos da leitura rápida.
  const [doesNotList, setDoesNotList] = useNaoFaz();

  // Começa no mapa de histórias (existe em toda worktree que segue a convenção); com
  // "Seguir" ligado, troca para o arquivo que o agente mexeu por último.
  const [inspectedFilePath, setInspectedFilePath] = useState<string>("docs/02-mapa-de-historias.md");
  const [codeViewMode, setCodeViewMode] = useState<CodeViewMode>("code");
  const [marca, setMarca] = useState<{ arquivo: string; linha?: number }>();
  const [autoFollowAgent, setAutoFollowAgent] = useState<boolean>(true);
  const [selectedStoryCode, setSelectedStoryCode] = useState<string>("");

  const { liveSnapshot, refreshLiveWorktree } = useFotoDaWorktree(repoPath, autoFollowAgent, setInspectedFilePath, setSelectedStoryCode);
  const inspectedFileContent = useConteudoDoArquivo(inspectedFilePath, codeViewMode, repoPath);

  // O lado mostra a história, o arquivo ou, no Kanban, a sessão escolhida (UC12, H18.1).
  const sessaoEmFoco = sessoes.find((s) => s.session_id === sessaoEscolhida) ?? null;
  const effectiveRightMode: RightPaneMode = oQueFicaAoLado(centerMode, rightMode, sessaoEmFoco !== null);
  const sessaoAoLado = particoes.rightOpen && effectiveRightMode === "sessao" ? sessaoEscolhida : null;

  // A sessão abre no Kanban, ao lado, no lugar do cartão da história (UC12).
  function escolherSessao(sessao: SessaoAoVivo) {
    setSessaoEscolhida(sessao.session_id);
    if (sessao.worktree_root !== repoPath) {
      setRepoPath(sessao.worktree_root);
      setSelectedStoryCode("");
    }
    setCenterMode("kanban");
    setRightMode("sessao");
    setRightOpen(true);
  }

  function abrirArquivoDaSessao(caminho: string, raiz?: string) {
    if (raiz && raiz !== repoPath) {
      setRepoPath(raiz);
      setSelectedStoryCode("");
    }
    setCodeViewMode("diff");
    handleOpenFile(caminho, true);
  }

  // Os cartões vêm da onda que a worktree está rodando (mapa + diário + git). As quatro
  // histórias fixas da Onda 30 só aparecem no modo navegador, como demonstração.
  const cartoesAoVivo = useMemo(() => cartoesDaFoto(liveSnapshot), [liveSnapshot]);
  const syncedStories = useMemo<UserStoryCard[]>(() => cartoesAoVivo ?? (MODO_DEMONSTRACAO ? INITIAL_STORIES : []), [cartoesAoVivo]);

  // O Kanban é do projeto inteiro (as worktrees e a fila do mapa); no navegador, os exemplos.
  const cartoesDoProjeto = useKanbanDoProjeto(centerMode === "kanban", worktrees, repoPath, liveSnapshot);
  const cartoesDoQuadro = cartoesDoProjeto.length > 0 ? cartoesDoProjeto : syncedStories;

  const selectedStory: UserStoryCard | undefined = useMemo(
    () => [...syncedStories, ...cartoesDoQuadro].find((s) => s.code === selectedStoryCode) || syncedStories[0],
    [syncedStories, cartoesDoQuadro, selectedStoryCode]
  );

  const { montarContexto, executarLeitura } = useContextoDoAgente(repoPath, doesNotList, selectedStory);

  const rotulo = MODO_DEMONSTRACAO && !liveSnapshot ? "Onda 30" : rotuloDaOnda(liveSnapshot);
  const pautaDaLigacao = useMemo(
    () => (cartoesAoVivo ? montarPautaDaOnda(cartoesAoVivo, [], rotulo) : MODO_DEMONSTRACAO ? PAUTA_ONDA_30 : []),
    [cartoesAoVivo, rotulo]
  );

  const dirtyFilesList = useMemo<LiveModifiedFileEntry[]>(
    () => (liveSnapshot?.recent_modified_files || []).filter((f) => f.is_dirty),
    [liveSnapshot]
  );

  // Ao clicar em um arquivo: se o centro for Kanban, abre no split lateral direito; se preferir
  // tela cheia, basta ir em "Código". Com a linha (a de uma referência), abre o arquivo inteiro nela.
  function handleOpenFile(filePath: string, forceCenter = false, linha?: number) {
    setAutoFollowAgent(false);
    setInspectedFilePath(filePath);
    setMarca({ arquivo: filePath, linha });
    if (linha || filePath.startsWith("commit:") || codeViewMode === "diary") setCodeViewMode("code");

    if (forceCenter || centerMode === "codigo") {
      setCenterMode("codigo");
    } else {
      setRightOpen(true);
      setRightMode("codigo_split");
    }
  }

  function handleSelectStoryCard(storyCode: string) {
    setSessaoEscolhida(null);
    setSelectedStoryCode(storyCode);
    setRightOpen(true);
    setRightMode("historia");
  }

  /** O cartão de outra worktree leva o painel para a pasta dele. */
  function abrirCartao(cartao: UserStoryCard) {
    if (cartao.worktreePath && cartao.worktreePath !== repoPath) setRepoPath(cartao.worktreePath);
    handleSelectStoryCard(cartao.code);
  }

  async function abrirProjeto(recente?: string) {
    if (await abrir(recente)) setJanela("diagnostico");
  }

  /** Deixa o texto no terminal, sem executar, para a pessoa conferir e enviar. */
  function colarNoTerminal(texto: string) {
    setBottomMode("terminal");
    setBottomOpen(true);
    terminalRef.current?.colar(texto);
  }

  /** O pedido do diagnóstico vai para um arquivo, e o terminal recebe o comando que o lê. */
  async function montarComOClaude(pedido: string) {
    setJanela(null);
    colarNoTerminal(`claude "$(cat '${await gravarContextoDoAgente(pedido)}')"`);
  }

  const dirtyCount = dirtyFilesList.length;
  const activeStep = liveSnapshot?.active_workflow_step || (MODO_DEMONSTRACAO ? "30.4-2-construcao" : "");
  const completedStepsList = liveSnapshot?.completed_workflow_steps || [];
  const worktreeAtual = worktrees.find((w) => w.path === (liveSnapshot?.worktree_path || repoPath));
  const nomeDaPasta = worktreeAtual?.name || liveSnapshot?.worktree_path.split("/").pop() || repoPath?.split("/").pop() || "";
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
        linhaMarcada={marca?.arquivo === inspectedFilePath ? marca.linha : undefined}
      />
    </div>
  );

  const janelas = (
    <JanelasDoProjeto
      janela={janela}
      onFechar={() => setJanela(null)}
      projeto={projeto}
      repoPath={repoPath}
      worktrees={worktrees}
      onMontarComOClaude={(pedido) => void montarComOClaude(pedido)}
    />
  );

  if (!MODO_DEMONSTRACAO && !projeto) {
    // Até ler os projetos guardados, a tela fica vazia em vez de piscar as boas-vindas.
    if (!projetosLidos) return <div className="h-screen w-screen bg-fundo" />;
    return (
      <>
        <BoasVindas recentes={recentes} erro={erro} onAbrir={(r) => void abrirProjeto(r)} onComoUsar={() => setJanela("como-usar")} />
        {janelas}
      </>
    );
  }

  return (
    <div
      className={`h-screen w-screen overflow-hidden flex flex-col bg-fundo text-zinc-200 font-sans antialiased ${
        draggingDivider ? "select-none cursor-col-resize" : "select-none"
      }`}
    >
      <BarraDoTopo
        particoes={particoes}
        menuDoProjeto={
          projeto && (
            <MenuDoProjeto
              projeto={projeto}
              recentes={recentes}
              worktrees={worktrees}
              sessoes={sessoes}
              repoPath={repoPath}
              onTrocarPasta={(caminho) => {
                setRepoPath(caminho);
                setSessaoEscolhida(null);
                setSelectedStoryCode("");
              }}
              onAbrir={(r) => void abrirProjeto(r)}
              onDiagnostico={() => setJanela("diagnostico")}
              onComoUsar={() => setJanela("como-usar")}
            />
          )
        }
        setRepoPath={setRepoPath}
        setSelectedStoryCode={setSelectedStoryCode}
        sessoes={sessoes}
        repoPath={repoPath}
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
                selectedStory={selectedStory}
                onAbrirCartao={abrirCartao}
                sessoes={sessoes}
                carregandoSessoes={carregandoSessoes}
                sessaoAoLado={sessaoAoLado}
                onEscolherSessao={escolherSessao}
                onRetomar={colarNoTerminal}
              />
            )}

            {centerMode === "testes" && (
              <OrbStackTestQueueView repoPath={repoPath} onOpenTestFile={(testFilePath) => handleOpenFile(testFilePath)} />
            )}

            {centerMode === "codigo" && (
              <div className="flex-1 flex min-h-0">
                {particoes.leftOpen && (
                  <LateralDaPasta
                    particoes={particoes}
                    nomeDaPasta={nomeDaPasta}
                    refreshLiveWorktree={refreshLiveWorktree}
                    dirtyFilesList={dirtyFilesList}
                    inspectedFilePath={inspectedFilePath}
                    handleOpenFile={handleOpenFile}
                    rotulo={rotulo}
                    folderGroups={liveSnapshot?.folder_groups ?? []}
                    docs={docs}
                  />
                )}
                {visor}
              </div>
            )}

            {centerMode === "voz" && (
              <div className="flex-1 overflow-y-auto p-4">
                <VoiceRequirementsCall
                  pauta={pautaDaLigacao}
                  rotuloDaOnda={rotulo}
                  onEnviarDecisoes={colarNoTerminal}
                  onOpenStoryInKanban={(storyCode) => {
                    handleSelectStoryCard(storyCode);
                    setCenterMode("kanban");
                  }}
                />
              </div>
            )}

            {visaoDoModo(centerMode) === "requisitos" && centerMode !== "voz" && (
              <VisaoDeRequisitos
                modo={centerMode}
                repoPath={repoPath}
                setCenterMode={setCenterMode}
                onAbrirNoDocumento={(arquivo, linha) => handleOpenFile(arquivo, true, linha)}
              />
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
              sessao={centerMode === "kanban" && sessaoEmFoco && (
                <PainelDaSessao sessao={sessaoEmFoco} conflitos={conflitos} onFechar={() => setRightMode("historia")} onAbrirArquivo={abrirArquivoDaSessao} />
              )}
              inspetor={
                <InspetorDaHistoria
                  selectedStory={selectedStory}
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
          <Divisoria
            deitada
            arrastando={draggingDivider === "bottom"}
            onArrastar={() => setDraggingDivider("bottom")}
            onPadrao={() => particoes.setBottomHeight(220)}
            titulo="Arraste para mudar a altura do terminal (duplo clique volta ao padrão)"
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
      {janelas}
    </div>
  );
}
export default App;
