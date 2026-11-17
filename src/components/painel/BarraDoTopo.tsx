// A barra de cima: a pasta lida, a leitura do diário, a onda andando noutra worktree, as duas
// visões com as abas de cada uma, o sino, a busca, o terminal e os ajustes.

import React, { useRef } from "react";
import {
  BellRing,
  Bot,
  Diamond,
  FileCode2,
  FlaskConical,
  GitBranch,
  Kanban,
  Map as MapIcon,
  PhoneCall,
  Search,
  SquareTerminal,
  StickyNote,
} from "lucide-react";
import type { LiveWorktreeSnapshot, SessaoAoVivo, WorktreeEntry } from "../../services/tauriBridge";
import { esperandoVoce, sessoesDaPasta } from "../../lib/sessoes";
import { rotuloDoPasso } from "../../lib/telemetria";
import type { AbaDaGaveta } from "../GavetaInferior";
import { MODO_DEMONSTRACAO, visaoDoModo, type CenterStageMode, type Visao } from "./tipos";
import type { useParticoes } from "./useParticoes";
import type { Ajustes as AjustesDaTela } from "../../lib/aparencia";
import { Ajustes } from "./Ajustes";

interface Props {
  particoes: ReturnType<typeof useParticoes>;
  worktrees: WorktreeEntry[];
  repoPath: string | null;
  setRepoPath: (p: string | null) => void;
  setSessaoEscolhida: (s: string | null) => void;
  setSelectedStoryCode: (c: string) => void;
  sessoes: SessaoAoVivo[];
  nomeDaPasta: string;
  bottomMode: AbaDaGaveta;
  setBottomMode: (a: AbaDaGaveta) => void;
  liveSnapshot: LiveWorktreeSnapshot | null;
  activeStep: string;
  rotulo: string;
  completedStepsList: string[];
  ondaAoLado: WorktreeEntry | null;
  dirtyCount: number;
  centerMode: CenterStageMode;
  setCenterMode: (m: CenterStageMode) => void;
  onEscolherSessao: (s: SessaoAoVivo) => void;
  ajustes: AjustesDaTela;
  mudarAjustes: (parte: Partial<AjustesDaTela>) => void;
}

export function BarraDoTopo({
  particoes,
  worktrees,
  repoPath,
  setRepoPath,
  setSessaoEscolhida,
  setSelectedStoryCode,
  sessoes,
  nomeDaPasta,
  bottomMode,
  setBottomMode,
  liveSnapshot,
  activeStep,
  rotulo,
  completedStepsList,
  ondaAoLado,
  dirtyCount,
  centerMode,
  setCenterMode,
  onEscolherSessao,
  ajustes,
  mudarAjustes,
}: Props) {
  const esperando = esperandoVoce(sessoes);
  const { bottomOpen, setBottomOpen, setCommandPaletteOpen } = particoes;
  // Cada visão lembra a última aba aberta nela.
  const visao = visaoDoModo(centerMode);
  const ultimaAba = useRef<Record<Visao, CenterStageMode>>({ requisitos: "diamante", desenvolvimento: "kanban" });
  ultimaAba.current[visao] = centerMode;
  const abas: { id: CenterStageMode; label: string; icon: React.ReactNode; badge?: number }[] =
    visao === "requisitos"
      ? [
          { id: "diamante", label: "Diamante", icon: <Diamond className="w-3.5 h-3.5" /> },
          { id: "quadro", label: "Quadro", icon: <StickyNote className="w-3.5 h-3.5" /> },
          { id: "storymap", label: "Story map", icon: <MapIcon className="w-3.5 h-3.5" /> },
          { id: "voz", label: "Ligação", icon: <PhoneCall className="w-3.5 h-3.5" /> },
        ]
      : [
          { id: "kanban", label: "Kanban", icon: <Kanban className="w-3.5 h-3.5" /> },
          { id: "sessoes", label: "Sessões", icon: <Bot className="w-3.5 h-3.5" /> },
          { id: "testes", label: "Testes", icon: <FlaskConical className="w-3.5 h-3.5" /> },
          { id: "codigo", label: "Código", icon: <FileCode2 className="w-3.5 h-3.5" />, badge: dirtyCount > 0 ? dirtyCount : undefined },
        ];

  return (
    <header className="h-10 bg-fundo border-b border-borda px-3 flex items-center justify-between gap-3 shrink-0">
      {/* Esquerda: Projeto + Conexão MCP Direta na Pasta */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-1.5 text-xs">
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
                  <option value={repoPath} style={{ backgroundColor: "var(--painel)" }}>
                    {repoPath.split("/").pop()}
                  </option>
                )}
                {[...new Set(worktrees.map((w) => w.repo_name))].map((repo) => (
                  <optgroup key={repo} label={repo} style={{ backgroundColor: "var(--painel)" }}>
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
                          <option key={w.path} value={w.path} style={{ backgroundColor: "var(--painel)" }}>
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
              : "bg-elevado hover:bg-elevado text-emerald-400 border-borda-forte"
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

      {/* Centro: a visão (requisitos ou desenvolvimento) e as abas dela */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-0.5 bg-painel p-0.5 rounded-lg border border-borda">
          {(["requisitos", "desenvolvimento"] as Visao[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setCenterMode(ultimaAba.current[v])}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition ${
                visao === v ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {v === "requisitos" ? "Requisitos" : "Desenvolvimento"}
            </button>
          ))}
        </div>
        <nav className="flex items-center gap-0.5 bg-painel p-0.5 rounded-lg border border-borda">
          {abas.map((item) => {
            const active = centerMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCenterMode(item.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer transition ${
                  active ? "bg-ativo text-zinc-50 shadow-xs" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {item.icon}
                <span className="whitespace-nowrap">{item.label}</span>
                {item.badge !== undefined && (
                  <span className="px-1 rounded text-[10px] font-mono bg-amber-500/20 text-amber-300">{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Direita: Busca ⌘K + Controles de Partição (Layout Toggles) */}
      <div className="flex items-center gap-1.5 shrink-0">
        {esperando.length > 0 && (
          <button
            type="button"
            onClick={() => onEscolherSessao(esperando[0])}
            title={`Esperando você (clique para ir à mais recente):\n${esperando
              .map((s) => `${s.worktree_name}: ${s.waiting_for || "você"}`)
              .join("\n")}`}
            className="h-7 px-2 rounded-md border flex items-center gap-1 text-[11px] font-mono cursor-pointer bg-amber-500/10 text-amber-300 border-amber-500/40 hover:bg-amber-500/20"
          >
            <BellRing className="w-3.5 h-3.5" />
            {esperando.length}
          </button>
        )}
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          title="Buscar um arquivo na pasta (⌘K)"
          className="h-7 w-7 rounded-md flex items-center justify-center text-zinc-500 hover:text-zinc-200 hover:bg-elevado cursor-pointer transition"
        >
          <Search className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setBottomOpen((v) => !v)}
          title="Terminal (⌘`)"
          className={`h-7 w-7 rounded-md flex items-center justify-center cursor-pointer transition ${
            bottomOpen ? "bg-ativo text-zinc-100" : "text-zinc-500 hover:text-zinc-200 hover:bg-elevado"
          }`}
        >
          <SquareTerminal className="w-4 h-4" />
        </button>
        <Ajustes ajustes={ajustes} mudar={mudarAjustes} />
      </div>
    </header>
  );
}
