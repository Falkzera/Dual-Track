// Os documentos do projeto (produto, mapa de histórias e ADRs) da pasta lida. A tela só grava
// o que a pessoa salva numa edição, e só nos documentos que ela mesma lê.

import { invoke } from "@tauri-apps/api/core";
import { isTauriEnvironment, listDocs } from "./tauriBridge";
import type { Doc } from "../lib/requisitos/quadro";

const PRODUTO = ["docs/produto.md", "docs/00-produto.md"];
const MAPA = ["docs/mapa-de-historias.md", "docs/02-mapa-de-historias.md"];
const ADR = /^docs\/adr\/[^/]+\.md$/;

export async function lerMarkdown(relativo: string, repoPath: string | null): Promise<Doc | null> {
  try {
    return { arquivo: relativo, texto: await invoke<string>("read_markdown_command", { relativePath: relativo, repoPath }) };
  } catch {
    return null;
  }
}

/** Grava um documento da pasta. O Rust só aceita .md dentro da pasta, e recusa enquanto um passo
 *  do workflow roda nela; a recusa volta como erro, com o motivo. */
export async function gravarMarkdown(relativo: string, conteudo: string, repoPath: string | null): Promise<void> {
  await invoke("write_markdown_command", { relativePath: relativo, content: conteudo, repoPath });
}

/** Grava o texto novo só se o arquivo no disco ainda é o que a tela leu (um agente pode ter
 *  mudado no meio). Devolve false sem gravar quando mudou. */
export async function gravarSeNaoMudou(lido: Doc, novo: string, repoPath: string | null): Promise<boolean> {
  const noDisco = await lerMarkdown(lido.arquivo, repoPath);
  if (noDisco?.texto !== lido.texto) return false;
  await gravarMarkdown(lido.arquivo, novo, repoPath);
  return true;
}

/** O documento de produto, o mapa e os ADRs da pasta. O que não existe volta como null. */
export async function lerDocumentosDoProjeto(
  repoPath: string | null
): Promise<{ produto: Doc | null; mapa: Doc | null; adrs: Doc[] }> {
  if (!isTauriEnvironment()) return { produto: null, mapa: null, adrs: [] };
  const existentes = (await listDocs(repoPath)).map((d) => d.relative_path);
  const primeiro = (opcoes: string[]) => opcoes.find((o) => existentes.includes(o));
  const [p, m] = [primeiro(PRODUTO), primeiro(MAPA)];
  const [produto, mapa, ...adrs] = await Promise.all([
    p ? lerMarkdown(p, repoPath) : null,
    m ? lerMarkdown(m, repoPath) : null,
    ...existentes.filter((e) => ADR.test(e)).sort().map((e) => lerMarkdown(e, repoPath)),
  ]);
  return { produto, mapa, adrs: adrs.filter((d): d is Doc => d !== null) };
}
