// As janelas que abrem por cima do painel: o tutorial e o diagnóstico do projeto aberto.

import type { Projeto, WorktreeEntry } from "../../services/tauriBridge";
import { ComoUsar } from "./ComoUsar";
import { DiagnosticoDoProjeto } from "./DiagnosticoDoProjeto";

export type JanelaAberta = "diagnostico" | "como-usar" | null;

/** O tutorial abre sozinho só na primeira vez. */
export function janelaInicial(): JanelaAberta {
  try {
    if (localStorage.getItem("dt-tutorial-visto")) return null;
    localStorage.setItem("dt-tutorial-visto", "1");
    return "como-usar";
  } catch {
    return null;
  }
}

interface Props {
  janela: JanelaAberta;
  onFechar: () => void;
  projeto: Projeto | null;
  repoPath: string | null;
  worktrees: WorktreeEntry[];
  onMontarComOClaude: (pedido: string) => void;
}

export function JanelasDoProjeto({ janela, onFechar, projeto, repoPath, worktrees, onMontarComOClaude }: Props) {
  if (janela === "como-usar") return <ComoUsar onFechar={onFechar} />;
  if (janela === "diagnostico" && projeto) {
    return (
      <DiagnosticoDoProjeto
        projeto={projeto}
        repoPath={repoPath}
        worktrees={worktrees}
        onFechar={onFechar}
        onMontarComOClaude={onMontarComOClaude}
      />
    );
  }
  return null;
}
