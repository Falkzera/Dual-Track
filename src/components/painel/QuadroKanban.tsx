// O Kanban do projeto: as seis colunas, com as histórias de todas as worktrees do repositório
// (do mapa, do diário e do git de cada uma) e, na Fila, os cartões das próximas ondas do mapa.

import type { ArquivoEmComum, SessaoAoVivo } from "../../services/tauriBridge";
import type { UserStoryCard } from "../../types";
import { COLUNAS_DO_KANBAN, trilhasDoQuadro } from "../../lib/telemetria";
import { AvisoDeConflito } from "../sessoes/AvisoDeConflito";
import type { CenterStageMode } from "./tipos";

interface Props {
  projeto: string;
  pastaAtual: string | null;
  conflitos: ArquivoEmComum[];
  cartoes: UserStoryCard[];
  sessoesNaPasta: SessaoAoVivo[];
  setCenterMode: (m: CenterStageMode) => void;
  selectedStory: UserStoryCard | undefined;
  onAbrirCartao: (cartao: UserStoryCard) => void;
}

const pasta = (caminho: string) => caminho.split("/").pop() ?? caminho;

export function QuadroKanban({
  projeto,
  pastaAtual,
  conflitos,
  cartoes: syncedStories,
  sessoesNaPasta,
  setCenterMode,
  selectedStory,
  onAbrirCartao,
}: Props) {
  const andando = syncedStories.filter((s) => s.column !== "BACKLOG" && s.column !== "DONE").length;
  const naFila = syncedStories.filter((s) => s.column === "BACKLOG").length;
  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="h-8 px-4 border-b border-borda flex items-center justify-between text-xs shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium text-zinc-200 truncate">Kanban de {projeto}</span>
          <span className="text-zinc-600">·</span>
          <span className="text-[11px] text-zinc-400 truncate">
            as worktrees, os branches, os PRs que entraram e a fila do mapa; um clique abre o cartão
          </span>
        </div>
        <span className="shrink-0 text-[11px] text-zinc-400">
          {andando} andando · {naFila} na fila
        </span>
      </div>

      <div className="flex-1 p-3 overflow-auto">
        <AvisoDeConflito conflitos={conflitos} />
        {syncedStories.length === 0 && (
          <div className="mb-3 p-3 rounded-md border border-borda bg-painel text-xs text-zinc-400">
            Nenhuma história andando nem na fila. Quando o projeto ainda não tem o mapa de histórias com as ondas, o
            diagnóstico, no menu do projeto, monta com o Claude.{" "}
            {sessoesNaPasta.length > 0 && (
              <button type="button" onClick={() => setCenterMode("sessoes")} className="text-indigo-300 hover:underline cursor-pointer">
                Veja o que a sessão do Claude está fazendo nesta pasta.
              </button>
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
                className="bg-painel border border-borda rounded-lg flex flex-col overflow-hidden"
              >
                <div className="px-2 py-2 border-b border-borda flex items-start justify-between gap-1.5">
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
                        onClick={() => onAbrirCartao(story)}
                        className={`p-3 rounded-md border transition cursor-pointer ${
                          isSelected
                            ? "bg-elevado border-indigo-500/60"
                            : "bg-painel border-borda hover:border-borda-forte"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="font-mono text-xs font-semibold text-zinc-100">
                            {story.code}
                          </span>
                          <span className="flex items-center gap-1.5 text-[10px] font-mono shrink-0">
                            {story.gherkinScenarios.length > 0 && (
                              <span className="text-zinc-400">
                                {passedCount}/{story.gherkinScenarios.length} BDD
                              </span>
                            )}
                            {story.fonte && (
                              <span className="text-zinc-500" title={story.origem ? `De onde veio o estado deste cartão: ${story.origem}` : "De onde veio o estado deste cartão"}>
                                {story.fonte}
                              </span>
                            )}
                          </span>
                        </div>

                        <p className="text-xs text-zinc-300 leading-snug mb-1.5">
                          {story.title}
                        </p>
                        {story.nota && (
                          <p className="text-[10px] text-zinc-400 leading-snug mb-1.5 line-clamp-2" title={story.nota}>
                            {story.nota}
                          </p>
                        )}
                        {story.esperando && (
                          <p className="text-[10px] text-amber-300 leading-snug mb-1.5">{story.esperando}</p>
                        )}
                        {story.avisoDaFonte && (
                          <p className="text-[10px] text-amber-300 leading-snug mb-1.5">{story.avisoDaFonte}</p>
                        )}
                        <p
                          className="text-[10px] font-mono text-zinc-500 truncate mb-2"
                          title={story.worktreePath || story.epicTitle}
                        >
                          {story.waveNumber > 0 && `Onda ${story.waveNumber}`}
                          {story.worktreePath && (
                            <span className={story.worktreePath === pastaAtual ? "text-zinc-400" : "text-indigo-300"}>
                              {" "}
                              · {pasta(story.worktreePath)}
                            </span>
                          )}
                        </p>

                        {story.tasks.length > 0 && (
                        <div className="w-full h-1 bg-ativo rounded-full overflow-hidden mb-2">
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
                              {doneTasks}/{story.tasks.length} tarefas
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
