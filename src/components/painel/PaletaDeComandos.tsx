// A busca de arquivo (⌘K) entre os arquivos mexidos na worktree lida.

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { LiveModifiedFileEntry } from "../../services/tauriBridge";
import { getFileDotStyle } from "../../lib/arquivos";

interface Props {
  arquivos: LiveModifiedFileEntry[];
  handleOpenFile: (caminho: string) => void;
  setCommandPaletteOpen: (aberta: boolean) => void;
}

export function PaletaDeComandos({ arquivos, handleOpenFile, setCommandPaletteOpen }: Props) {
  const [commandQuery, setCommandQuery] = useState<string>("");
  const commandPaletteItems = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    const files = arquivos.map((f) => ({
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
      ? files.filter((item) => item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q))
      : files;
    return filtered.slice(0, 20);
  }, [commandQuery, arquivos, handleOpenFile, setCommandPaletteOpen]);

  return (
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
  );
}
