// A UML do projeto, contada pelo conteúdo no Rust (UC03, 4e): os documentos em Markdown dentro
// de docs/, em qualquer subpasta, com um diagrama Mermaid ou a ficha de um caso de uso.

import { invoke } from "@tauri-apps/api/core";
import { isTauriEnvironment } from "./tauriBridge";

export interface UmlDoProjeto {
  documentos: number;
  /** As pastas de primeiro nível dentro de docs/ onde a UML está, como "docs/uml". */
  pastas: string[];
  /** A leitura parou no limite de arquivos: o número é o mínimo, e não o total. */
  cortada?: boolean;
}

/** Fora do Tauri, ou se a leitura falhar, nada: o diagnóstico mostra a UML como desconhecida. */
export async function contarUml(repoPath: string | null): Promise<UmlDoProjeto | null> {
  if (!isTauriEnvironment()) return null;
  try {
    return await invoke<UmlDoProjeto>("count_uml_docs_command", { repoPath });
  } catch {
    return null;
  }
}
