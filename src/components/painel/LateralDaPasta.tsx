// A partição esquerda: as sessões do Claude, os arquivos sendo editados, as pastas que a onda
// mexeu e os documentos do projeto.

import { useState } from "react";
import { ChevronDown, ChevronRight, FileText, Folder, RefreshCw } from "lucide-react";
import type { LiveFolderGroup, LiveModifiedFileEntry, SessaoAoVivo, VaultFileEntry } from "../../services/tauriBridge";
import { getFileDotStyle } from "../../lib/arquivos";
import { ListaDeSessoes } from "../sessoes/ListaDeSessoes";

interface Props {
  leftWidth: number;
  nomeDaPasta: string;
  refreshLiveWorktree: () => void;
  sessoes: SessaoAoVivo[];
  carregandoSessoes: boolean;
  repoPath: string | null;
  sessaoEscolhida: string | null;
  escolherSessao: (s: SessaoAoVivo) => void;
  dirtyCount: number;
  dirtyFilesList: LiveModifiedFileEntry[];
  inspectedFilePath: string;
  handleOpenFile: (caminho: string) => void;
  rotulo: string;
  folderGroups: LiveFolderGroup[];
  docs: VaultFileEntry[];
}

export function LateralDaPasta({
  leftWidth,
  nomeDaPasta,
  refreshLiveWorktree,
  sessoes,
  carregandoSessoes,
  repoPath,
  sessaoEscolhida,
  escolherSessao,
  dirtyCount,
  dirtyFilesList,
  inspectedFilePath,
  handleOpenFile,
  rotulo,
  folderGroups,
  docs,
}: Props) {
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});
  return (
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
  );
}
