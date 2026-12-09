// A barra de cima: o projeto e a worktree lida, o passo da onda quando há uma, a onda andando
// noutra worktree, as duas visões com as abas de cada uma, o sino, a busca, o terminal e os ajustes.

import React, { useRef } from "react";
import {
  BellRing,
  Bot,
  Diamond,
  FileCode2,
  FlaskConical,
  Kanban,
  Map as MapIcon,
  PhoneCall,
  Search,
  Shapes,
  SquareTerminal,
  StickyNote,
} from "lucide-react";
import type { LiveWorktreeSnapshot, SessaoAoVivo, WorktreeEntry } from "../../services/tauriBridge";
import { esperandoVoce } from "../../lib/sessoes";
import { useArrumacoes } from "../sessoes/useArrumacoes";
import { rotuloDoPasso } from "../../lib/telemetria";
import type { AbaDaGaveta } from "../GavetaInferior";
import { MODO_DEMONSTRACAO, visaoDoModo, type CenterStageMode, type Visao } from "./tipos";
import type { useParticoes } from "./useParticoes";
import type { Ajustes as AjustesDaTela } from "../../lib/aparencia";
import { Ajustes } from "./Ajustes";

interface Props {
  particoes: ReturnType<typeof useParticoes>;
  /** O menu do projeto aberto; sem projeto (no navegador), o nome da pasta de exemplo. */
  menuDoProjeto: React.ReactNode;
  setRepoPath: (p: string | null) => void;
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
  menuDoProjeto,
  setRepoPath,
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
  const { arrumacoes } = useArrumacoes();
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
          { id: "uml", label: "UML", icon: <Shapes className="w-3.5 h-3.5" /> },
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
      {/* Esquerda: o projeto, a worktree e o passo da onda */}
      <div className="flex items-center gap-2.5 min-w-0">
        {menuDoProjeto ?? (
          <span className="font-mono text-[11px] text-zinc-400 truncate">
            {nomeDaPasta}
            {MODO_DEMONSTRACAO ? " (demonstração)" : ""}
          </span>
        )}

        {/* O passo da onda, quando a pasta roda uma: abre a aba que mostra de onde vêm os dados */}
        {activeStep && (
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
            <span>{rotuloDoPasso(rotulo, activeStep, completedStepsList)}</span>
          </button>
        )}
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
              .map((s) => `${arrumacoes[s.session_id]?.nome || s.worktree_name}: ${s.waiting_for || "você"}`)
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
