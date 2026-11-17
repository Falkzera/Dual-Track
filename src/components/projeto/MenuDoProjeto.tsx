// O canto esquerdo do topo: o projeto aberto, com o menu para abrir outra pasta, voltar a um
// recente, ver o diagnóstico e o tutorial, e a worktree que o painel lê dentro dele.

import { useState } from "react";
import { BookOpen, ChevronDown, FolderOpen, GitBranch, Stethoscope } from "lucide-react";
import type { Projeto, SessaoAoVivo, WorktreeEntry } from "../../services/tauriBridge";
import { sessoesDaPasta } from "../../lib/sessoes";
import { useFechaAoClicarFora } from "../painel/useFechaAoClicarFora";

interface Props {
  projeto: Projeto;
  recentes: Projeto[];
  worktrees: WorktreeEntry[];
  sessoes: SessaoAoVivo[];
  repoPath: string | null;
  onTrocarPasta: (caminho: string) => void;
  onAbrir: (recente?: string) => void;
  onDiagnostico: () => void;
  onComoUsar: () => void;
}

function Item({ icone, children, onClick }: { icone?: React.ReactNode; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-left text-xs text-zinc-300 hover:bg-elevado cursor-pointer"
    >
      {icone}
      {children}
    </button>
  );
}

function rotuloDaWorktree(w: WorktreeEntry, sessoes: SessaoAoVivo[]): string {
  const ramo = w.branch && w.branch !== w.name ? ` · ${w.branch}` : "";
  const daPasta = sessoesDaPasta(sessoes, w.path);
  const claude = daPasta.some((s) => s.state === "TRABALHANDO") ? " · Claude trabalhando" : daPasta.length ? " · Claude aberto" : "";
  return `${w.name}${ramo}${w.wave_id ? ` · onda ${w.wave_id}` : ""}${claude}`;
}

export function MenuDoProjeto({ projeto, recentes, worktrees, sessoes, repoPath, onTrocarPasta, onAbrir, onDiagnostico, onComoUsar }: Props) {
  const [aberto, setAberto] = useState(false);
  const caixa = useFechaAoClicarFora<HTMLDivElement>(aberto, () => setAberto(false));
  const fazer = (acao: () => void) => () => {
    setAberto(false);
    acao();
  };
  const atual = worktrees.find((w) => w.path === repoPath);
  const outros = recentes.filter((r) => r.raiz !== projeto.raiz);

  return (
    <div className="flex items-center gap-1 min-w-0">
      <div ref={caixa} className="relative">
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          title={projeto.raiz}
          className={`h-7 px-2 rounded-md flex items-center gap-1.5 text-xs font-medium cursor-pointer transition ${
            aberto ? "bg-ativo text-zinc-100" : "text-zinc-200 hover:bg-elevado"
          }`}
        >
          <FolderOpen className="w-3.5 h-3.5 text-zinc-500" />
          <span className="truncate max-w-[160px]">{projeto.nome}</span>
          <ChevronDown className="w-3 h-3 text-zinc-500" />
        </button>

        {aberto && (
          <div className="absolute left-0 top-9 z-50 w-72 rounded-lg border border-borda-forte bg-painel shadow-xl shadow-black/30 p-1.5">
            <Item icone={<FolderOpen className="w-3.5 h-3.5 text-zinc-500" />} onClick={fazer(() => onAbrir())}>
              Abrir outra pasta...
            </Item>
            {outros.length > 0 && (
              <div className="mt-1 pt-1 border-t border-borda">
                <div className="px-2.5 py-1 text-[10px] uppercase tracking-wider text-zinc-500">Recentes</div>
                {outros.map((r) => (
                  <Item key={r.raiz} onClick={fazer(() => onAbrir(r.raiz))}>
                    <span className="truncate">{r.nome}</span>
                    <span className="ml-auto truncate max-w-[130px] font-mono text-[10px] text-zinc-500" title={r.raiz}>
                      {r.raiz.replace(/^\/Users\/[^/]+/, "~")}
                    </span>
                  </Item>
                ))}
              </div>
            )}
            <div className="mt-1 pt-1 border-t border-borda">
              <Item icone={<Stethoscope className="w-3.5 h-3.5 text-zinc-500" />} onClick={fazer(onDiagnostico)}>
                Diagnóstico do projeto
              </Item>
              <Item icone={<BookOpen className="w-3.5 h-3.5 text-zinc-500" />} onClick={fazer(onComoUsar)}>
                Como usar
              </Item>
            </div>
          </div>
        )}
      </div>

      {worktrees.length > 1 ? (
        <label className="h-7 px-1.5 rounded-md flex items-center gap-1 text-zinc-400 hover:bg-elevado" title="A worktree que o painel lê">
          <GitBranch className="w-3 h-3 text-zinc-500 shrink-0" />
          <select
            value={repoPath ?? ""}
            onChange={(e) => onTrocarPasta(e.target.value)}
            className="bg-transparent font-mono text-[11px] text-zinc-300 focus:outline-none cursor-pointer max-w-[200px]"
          >
            {worktrees.map((w) => (
              <option key={w.path} value={w.path} style={{ backgroundColor: "var(--painel)" }}>
                {rotuloDaWorktree(w, sessoes)}
              </option>
            ))}
          </select>
        </label>
      ) : (
        atual?.branch && (
          <span className="flex items-center gap-1 px-1.5 font-mono text-[11px] text-zinc-500">
            <GitBranch className="w-3 h-3" />
            {atual.branch}
          </span>
        )
      )}
    </div>
  );
}
