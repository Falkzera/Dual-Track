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

/** Os achados que um agente supervisor deixou para uma tarefa (H16.2). */
export interface AchadoDaSupervisao {
  id: string;
  arquivo: string;
  texto: string;
}

export interface QuadroDeConstrucao {
  /** A pasta onde o quadro foi achado. */
  raiz: string;
  /** O Markdown do quadro, relativo à raiz. */
  arquivo: string;
  tarefas: TarefaDoQuadro[];
  /** O texto das perguntas ao dono, ao lado do quadro; vazio quando não há (H16.2). */
  perguntas: string;
  arquivo_de_perguntas: string;
  supervisao: AchadoDaSupervisao[];
}

// O Kanban e o sino leem o mesmo quadro: a leitura em curso de uma pasta serve a quem pedir de
// novo enquanto ela não volta, e as leituras não se empilham (RNF-02).
const emCurso = new Map<string, Promise<QuadroDeConstrucao | null>>();

/** Nada fora do Tauri, sem quadro, ou se a leitura falhar: o Kanban fica com as outras fontes. */
export function lerQuadroDeConstrucao(repoPath: string | null): Promise<QuadroDeConstrucao | null> {
  if (!isTauriEnvironment()) return Promise.resolve(null);
  const chave = repoPath ?? "";
  const lendo = emCurso.get(chave);
  if (lendo) return lendo;
  const leitura = invoke<QuadroDeConstrucao | null>("read_build_board_command", { repoPath })
    .catch(() => null)
    .finally(() => emCurso.delete(chave));
  emCurso.set(chave, leitura);
  return leitura;
}
