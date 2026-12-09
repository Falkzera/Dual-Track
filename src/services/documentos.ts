// Os documentos do projeto (produto, discovery, mapa de histórias e ADRs) da pasta lida. A
// tela só grava o que a pessoa salva numa edição, e só nos documentos que ela mesma lê.

import { invoke } from "@tauri-apps/api/core";
import { isTauriEnvironment, listDocs } from "./tauriBridge";
import type { Doc } from "../lib/requisitos/quadro";
import { arquivoDoMapa } from "../lib/formatoApontado";
import { lerFormatoApontado } from "./formato";

const PRODUTO = ["docs/produto.md", "docs/00-produto.md"];
const DISCOVERY = "docs/discovery.md";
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

/** O documento de produto, o de discovery, o mapa e os ADRs da pasta. O mapa apontado na tela
 *  vem antes do de nome conhecido (UC28). O que não existe volta como null. */
export async function lerDocumentosDoProjeto(
  repoPath: string | null
): Promise<{ produto: Doc | null; mapa: Doc | null; discovery: Doc | null; adrs: Doc[] }> {
  if (!isTauriEnvironment()) return { produto: null, mapa: null, discovery: null, adrs: [] };
  const [lista, apontado] = await Promise.all([listDocs(repoPath), lerFormatoApontado(repoPath)]);
  const existentes = lista.map((d) => d.relative_path);
  const p = PRODUTO.find((o) => existentes.includes(o));
  const m = arquivoDoMapa(existentes, apontado);
  const [produto, mapa, discovery, ...adrs] = await Promise.all([
    p ? lerMarkdown(p, repoPath) : null,
    m ? lerMarkdown(m, repoPath) : null,
    existentes.includes(DISCOVERY) ? lerMarkdown(DISCOVERY, repoPath) : null,
    ...existentes.filter((e) => ADR.test(e)).sort().map((e) => lerMarkdown(e, repoPath)),
  ]);
  return { produto, mapa, discovery, adrs: adrs.filter((d): d is Doc => d !== null) };
}
