// A pasta que o painel lê: a lista de worktrees (renovada a cada 10 s, porque cresce quando
// uma sessão abre noutro projeto), a escolhida (guardada no aparelho) e os documentos dela.
// A escolha só é feita sozinha na primeira leitura; depois quem escolhe é a pessoa, e o topo
// avisa quando a onda anda noutra worktree.

import { useEffect, useState } from "react";
import { listDocs, listWorktrees, type VaultFileEntry, type WorktreeEntry } from "../../services/tauriBridge";
import { pastaInicial } from "../../lib/pastas";

export function usePastaLida() {
  const [worktrees, setWorktrees] = useState<WorktreeEntry[]>([]);
  const [repoPath, setRepoPath] = useState<string | null>(() => {
    try {
      return localStorage.getItem("dt-worktree");
    } catch {
      return null;
    }
  });
  const [docs, setDocs] = useState<VaultFileEntry[]>([]);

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

  useEffect(() => {
    try {
      if (repoPath) localStorage.setItem("dt-worktree", repoPath);
    } catch {
      // sem armazenamento no aparelho: a escolha vale até fechar
    }
    listDocs(repoPath).then(setDocs);
  }, [repoPath]);

  return { worktrees, repoPath, setRepoPath, docs };
}
