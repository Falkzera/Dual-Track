// Os documentos do projeto (produto e mapa de histórias) da pasta lida, só para ler.

import { invoke } from "@tauri-apps/api/core";
import { isTauriEnvironment, listDocs } from "./tauriBridge";
import type { Doc } from "../lib/requisitos/quadro";

const PRODUTO = ["docs/produto.md", "docs/00-produto.md"];
const MAPA = ["docs/mapa-de-historias.md", "docs/02-mapa-de-historias.md"];

async function lerMarkdown(relativo: string, repoPath: string | null): Promise<Doc | null> {
  try {
    return { arquivo: relativo, texto: await invoke<string>("read_markdown_command", { relativePath: relativo, repoPath }) };
  } catch {
    return null;
  }
}

/** O documento de produto e o mapa da pasta. O que não existe volta como null. */
export async function lerDocumentosDoProjeto(repoPath: string | null): Promise<{ produto: Doc | null; mapa: Doc | null }> {
  if (!isTauriEnvironment()) return { produto: null, mapa: null };
  const existentes = new Set((await listDocs(repoPath)).map((d) => d.relative_path));
  const primeiro = (opcoes: string[]) => opcoes.find((o) => existentes.has(o));
  const [p, m] = [primeiro(PRODUTO), primeiro(MAPA)];
  const [produto, mapa] = await Promise.all([p ? lerMarkdown(p, repoPath) : null, m ? lerMarkdown(m, repoPath) : null]);
  return { produto, mapa };
}
