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
  /** O arquivo de perguntas existe, mas não se deixa ler: o que espera o dono fica desconhecido. */
  perguntas_ilegiveis?: boolean;
  arquivo_de_perguntas: string;
  supervisao: AchadoDaSupervisao[];
}

// O Kanban e o sino leem o mesmo quadro: a leitura em curso de uma pasta, ou a que voltou há
// menos de 4 s, serve a quem pedir de novo, e as leituras não se empilham (RNF-02).
const VALIDADE_MS = 4000;
const emCurso = new Map<string, Promise<QuadroDeConstrucao | null>>();
const lidas = new Map<string, { quando: number; quadro: QuadroDeConstrucao | null }>();

/** Nada fora do Tauri, sem quadro, ou se a leitura falhar: o Kanban fica com as outras fontes.
 *  Com `nova`, depois de apontar ou esquecer o quadro (UC28), espera a leitura em curso, que pode
 *  ter começado antes da mudança, e lê de novo. */
export function lerQuadroDeConstrucao(repoPath: string | null, opcoes: { nova?: boolean } = {}): Promise<QuadroDeConstrucao | null> {
  if (!isTauriEnvironment()) return Promise.resolve(null);
  const chave = repoPath ?? "";
  if (opcoes.nova) {
    return (emCurso.get(chave) ?? Promise.resolve(null)).then(() => {
      lidas.delete(chave);
      return lerQuadroDeConstrucao(repoPath);
    });
  }
  const lendo = emCurso.get(chave);
  if (lendo) return lendo;
  const lida = lidas.get(chave);
  if (lida && Date.now() - lida.quando < VALIDADE_MS) return Promise.resolve(lida.quadro);
  const leitura = invoke<QuadroDeConstrucao | null>("read_build_board_command", { repoPath })
    .catch(() => null)
    .then((quadro) => {
      lidas.set(chave, { quando: Date.now(), quadro });
      return quadro;
    })
    .finally(() => emCurso.delete(chave));
  emCurso.set(chave, leitura);
  return leitura;
}

/** Grava a resposta do dono no fim da seção da pergunta, como a janela a leu (UC29, RN-22). A
 *  recusa (a pergunta mudou, o arquivo não se deixa ler) volta como erro, com o motivo. Depois,
 *  dando certo ou não, a leitura guardada do quadro não serve mais. */
export async function responderPergunta(repoPath: string | null, secao: string, resposta: string, data: string): Promise<void> {
  try {
    await invoke("answer_question_command", { repoPath, secao, resposta, data });
  } finally {
    lidas.delete(repoPath ?? "");
  }
}
