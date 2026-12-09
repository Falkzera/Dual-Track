// O projeto aberto e a pasta que o painel lê dentro dele. O projeto é a pasta escolhida em
// "Abrir pasta" (ou um dos recentes); as worktrees dele são relidas a cada 10 s, porque uma
// sessão pode criar outra. A pasta lida só é escolhida sozinha na primeira leitura de cada
// projeto; depois quem escolhe é a pessoa, e o topo avisa quando a onda anda noutra worktree.
// Só a escolha da pessoa fica guardada para a próxima vez.

import { useCallback, useEffect, useState } from "react";
import {
  abrirPasta,
  listarProjetos,
  listDocs,
  listWorktrees,
  reabrirProjeto,
  type Projetos,
  type VaultFileEntry,
  type WorktreeEntry,
} from "../../services/tauriBridge";
import { escolhaGuardada, escolherPelaPessoa, primeiraLeitura, type Guarda } from "../../lib/pastas";

function guardaDoAparelho(): Guarda | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

export function usePastaLida() {
  // null enquanto lê os projetos guardados, para a tela não piscar as boas-vindas.
  const [projetos, setProjetos] = useState<Projetos | null>(null);
  const [erro, setErro] = useState("");
  const [worktrees, setWorktrees] = useState<WorktreeEntry[]>([]);
  const [repoPath, setRepoPathLida] = useState<string | null>(() => escolhaGuardada(guardaDoAparelho()));
  const [docs, setDocs] = useState<VaultFileEntry[]>([]);
  const raiz = projetos?.atual?.raiz ?? null;

  useEffect(() => {
    void listarProjetos().then(setProjetos);
  }, []);

  useEffect(() => {
    setWorktrees([]);
    if (!raiz) return;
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
          setRepoPathLida(primeiraLeitura(lista, guardaDoAparelho()));
        }
      } finally {
        lendo = false;
      }
    }
    void ler();
    const id = window.setInterval(() => void ler(), 10000);
    return () => window.clearInterval(id);
  }, [raiz]);

  useEffect(() => {
    listDocs(repoPath).then(setDocs);
  }, [repoPath]);

  /** A pasta que a pessoa escolhe na tela, a única que fica guardada. */
  const setRepoPath = useCallback((caminho: string | null) => {
    setRepoPathLida(caminho);
    if (caminho) escolherPelaPessoa(guardaDoAparelho(), caminho);
  }, []);

  /** Abre a janela de escolher pasta, ou reabre um recente quando vem a raiz dele. */
  const abrir = useCallback(async (recente?: string) => {
    setErro("");
    try {
      const projeto = recente ? await reabrirProjeto(recente) : await abrirPasta();
      if (!projeto) return false;
      setProjetos(await listarProjetos());
      return true;
    } catch (e) {
      setErro(String(e));
      return false;
    }
  }, []);

  return {
    projeto: projetos?.atual ?? null,
    recentes: projetos?.recentes ?? [],
    projetosLidos: projetos !== null,
    abrir,
    erro,
    worktrees,
    repoPath,
    setRepoPath,
    docs,
  };
}
