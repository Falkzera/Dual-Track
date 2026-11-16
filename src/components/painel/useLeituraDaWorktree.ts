// As leituras periódicas da worktree escolhida: a foto (a cada 2 s) e o arquivo aberto no
// visor (a cada 1,5 s). Cada uma tem a guarda de "já estou lendo".

import { useEffect, useRef, useState } from "react";
import {
  inspectLiveWorktree,
  readLiveWorktreeFile,
  type CodeViewMode,
  type LiveWorktreeSnapshot,
} from "../../services/tauriBridge";
import { historiaDoPasso } from "../../lib/telemetria";

/**
 * A foto da worktree, uma leitura de cada vez por pasta (sem empilhar pedidos lentos). A
 * resposta de uma pasta que já não é a escolhida é descartada: antes ela chegava depois da
 * troca e o quadro mostrava a worktree anterior por alguns segundos. Com "Seguir" ligado, o
 * arquivo aberto passa a ser o que o agente mexeu por último, e a história do passo que roda
 * vira a escolhida. Os dois callbacks só podem usar setters, porque o intervalo guarda os da
 * primeira leitura de cada pasta.
 */
export function useFotoDaWorktree(
  repoPath: string | null,
  autoFollowAgent: boolean,
  setInspectedFilePath: (f: (prev: string) => string) => void,
  setSelectedStoryCode: (code: string) => void
) {
  const [liveSnapshot, setLiveSnapshot] = useState<LiveWorktreeSnapshot | null>(null);
  const lastSyncedActiveStoryRef = useRef<string>("");
  const lendoWorktreeRef = useRef<string | null>(null);
  const repoPathRef = useRef(repoPath);
  repoPathRef.current = repoPath;

  async function refreshLiveWorktree() {
    const alvo = repoPath ?? "";
    if (lendoWorktreeRef.current === alvo) return;
    lendoWorktreeRef.current = alvo;
    try {
      const snap = await inspectLiveWorktree(repoPath);
      if (!snap || (repoPathRef.current ?? "") !== alvo) return;
      setLiveSnapshot(snap);

      if (autoFollowAgent && snap.active_file_path) {
        setInspectedFilePath((prev) => (prev.startsWith("commit:") ? prev : snap.active_file_path));
      }

      const historiaAtiva = historiaDoPasso(snap.active_workflow_step || "");
      if (historiaAtiva && lastSyncedActiveStoryRef.current !== historiaAtiva) {
        lastSyncedActiveStoryRef.current = historiaAtiva;
        const telemetria = snap.stories_telemetry.find((t) => t.story_id === historiaAtiva);
        if (telemetria) {
          setSelectedStoryCode(
            telemetria.card_code ? `${telemetria.story_id} (${telemetria.card_code})` : telemetria.story_id
          );
        }
      }
    } finally {
      if (lendoWorktreeRef.current === alvo) lendoWorktreeRef.current = null;
    }
  }

  useEffect(() => {
    lastSyncedActiveStoryRef.current = "";
    setLiveSnapshot(null);
    refreshLiveWorktree();
    const timer = setInterval(refreshLiveWorktree, 2000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFollowAgent, repoPath]);

  return { liveSnapshot, refreshLiveWorktree };
}

/** O conteúdo do arquivo aberto no visor, relido a cada 1,5 s enquanto o agente escreve. */
export function useConteudoDoArquivo(inspectedFilePath: string, codeViewMode: CodeViewMode, repoPath: string | null) {
  const [inspectedFileContent, setInspectedFileContent] = useState<string>("");

  useEffect(() => {
    if (!inspectedFilePath) return;
    let cancelled = false;
    let lendo = false;
    async function fetchLiveCode() {
      if (lendo) return;
      lendo = true;
      try {
        const content = await readLiveWorktreeFile(inspectedFilePath, codeViewMode, repoPath);
        if (!cancelled) {
          setInspectedFileContent(content);
        }
      } finally {
        lendo = false;
      }
    }

    fetchLiveCode();
    const fileTimer = setInterval(fetchLiveCode, 1500);
    return () => {
      cancelled = true;
      clearInterval(fileTimer);
    };
  }, [inspectedFilePath, codeViewMode, repoPath]);

  return inspectedFileContent;
}
