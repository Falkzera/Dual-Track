// O quadro de construção do projeto (UC26), lido pelo Rust: o quadro de tarefas que o projeto usa
// para coordenar várias sessões, fora do git, na pasta principal do repositório. Só se lê.

import { invoke } from "@tauri-apps/api/core";
import { isTauriEnvironment } from "./tauriBridge";

/** Uma tarefa do quadro, com o que a pasta dela diz. Os textos vêm vazios quando falta o arquivo. */
export interface TarefaDoQuadro {
  id: string;
  titulo: string;
  /** As dependências, na ordem do quadro. O texto que não é ID vem como está. */
  depende: string[];
  tipo: string;
  /** A pasta da tarefa existe: alguém pegou a tarefa. */
  pasta: boolean;
  quem: string;
  inicio: string;
  /** A última nota, com a data e a hora no começo. */
  ultima_nota: string;
  notas: number;
  /** A data do fim; vazia quando a tarefa não terminou. */
  fim: string;
  resumo: string;
  largadas: number;
}

export interface QuadroDeConstrucao {
  /** A pasta onde o quadro foi achado. */
  raiz: string;
  /** O Markdown do quadro, relativo à raiz. */
  arquivo: string;
  tarefas: TarefaDoQuadro[];
}

/** Nada fora do Tauri, sem quadro, ou se a leitura falhar: o Kanban fica com as outras fontes. */
export async function lerQuadroDeConstrucao(repoPath: string | null): Promise<QuadroDeConstrucao | null> {
  if (!isTauriEnvironment()) return null;
  try {
    return await invoke<QuadroDeConstrucao | null>("read_build_board_command", { repoPath });
  } catch {
    return null;
  }
}
