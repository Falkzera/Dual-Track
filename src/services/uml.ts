// A UML do projeto, achada pelo conteúdo no Rust (UC03, 4e, e UC25): os documentos em Markdown
// dentro de docs/, em qualquer subpasta, com um diagrama Mermaid ou a ficha de um caso de uso, e
// as imagens que o projeto gerou deles.

import { invoke } from "@tauri-apps/api/core";
import { isTauriEnvironment } from "./tauriBridge";
import type { DocumentoDaUmlLido } from "../lib/uml/documentos";

export interface UmlDoProjeto {
  documentos: number;
  /** As pastas de primeiro nível dentro de docs/ onde a UML está, como "docs/uml". */
  pastas: string[];
  /** A leitura parou no limite de arquivos: o número é o mínimo, e não o total. */
  cortada?: boolean;
  /** Os diagramas Mermaid sem a imagem deles, contados um a um, que o painel ainda não desenha (C55). */
  sem_imagem: number;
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

/** A UML para a aba UML (UC25): cada documento com o texto e as imagens, caminhos relativos à raiz. */
export interface ListaDaUml {
  documentos: DocumentoDaUmlLido[];
  cortada: boolean;
}

/** Fora do Tauri, ou se a leitura falhar, nada: a aba diz que não deu para ler. */
export async function listarUml(repoPath: string | null): Promise<ListaDaUml | null> {
  if (!isTauriEnvironment()) return null;
  try {
    return await invoke<ListaDaUml>("list_uml_docs_command", { repoPath });
  } catch {
    return null;
  }
}

const TIPOS: Record<string, string> = { svg: "image/svg+xml", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp" };

/** A imagem como endereço `blob:` da janela, ou null se não deu para ler (RN-18). Quem pede
 *  libera o endereço com `URL.revokeObjectURL` quando não precisa mais dele. */
export async function lerImagemDaUml(repoPath: string | null, caminho: string): Promise<string | null> {
  if (!isTauriEnvironment()) return null;
  try {
    const bytes = await invoke<ArrayBuffer>("read_uml_image_command", { repoPath, caminho });
    const extensao = caminho.split(".").pop()?.toLowerCase() ?? "";
    return URL.createObjectURL(new Blob([bytes], { type: TIPOS[extensao] ?? "image/png" }));
  } catch {
    return null;
  }
}
