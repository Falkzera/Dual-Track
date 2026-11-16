// O Kanban da onda: as seis colunas, com os cartões vindos do mapa, do diário e do git.

import type { ArquivoEmComum, LiveWorktreeSnapshot, SessaoAoVivo } from "../../services/tauriBridge";
import type { UserStoryCard } from "../../types";
import { COLUNAS_DO_KANBAN, trilhasDoQuadro } from "../../lib/telemetria";
import { AvisoDeConflito } from "../sessoes/AvisoDeConflito";
import { MODO_DEMONSTRACAO, type CenterStageMode } from "./tipos";

interface Props {
  liveSnapshot: LiveWorktreeSnapshot | null;
  passosFeitos: number;
  passosTotais: number;
  conflitos: ArquivoEmComum[];
  syncedStories: UserStoryCard[];
  rotulo: string;
  activeStep: string;
  sessoesNaPasta: SessaoAoVivo[];
  setCenterMode: (m: CenterStageMode) => void;
  selectedStory: UserStoryCard | undefined;
  handleSelectStoryCard: (code: string) => void;
}

export function QuadroKanban({
  liveSnapshot,
  passosFeitos,
  passosTotais,
  conflitos,
  syncedStories,
  rotulo,
  activeStep,
  sessoesNaPasta,
  setCenterMode,
  selectedStory,
  handleSelectStoryCard,
}: Props) {
  return (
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
  );
}
