// O formato apontado na tela no diagnóstico (UC28, história H16.3 do mapa): o item do mapa que
// falta, está noutro formato ou foi apontado ganha o botão de apontar ou esquecer, e o quadro de
// construção aparece quando há um, achado ou apontado. O apontado que não está na pasta lida
// diz isso, e o painel volta a procurar sozinho (RN-21).

import type { FormatoApontado } from "../services/formato";
import type { QuadroDeConstrucao } from "../services/quadro";
import type { ItemDoDiagnostico } from "./diagnostico";

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** O item do mapa com o que foi apontado na tela, ou com o botão de apontar quando falta. */
export function mapaComOApontado(item: ItemDoDiagnostico, apontado: FormatoApontado | null | undefined): ItemDoDiagnostico {
  const mapa = apontado?.mapa;
  if (mapa && apontado?.mapa_aqui) {
    const detalhe = item.detalhe.startsWith(mapa) ? `apontado na tela: ${item.detalhe}` : `apontado na tela: ${mapa} · ${item.detalhe}`;
    return { ...item, detalhe, aponta: "mapa", apontado: mapa };
  }
  if (mapa) return { ...item, detalhe: `o apontado (${mapa}) não está nesta worktree · ${item.detalhe}`, aponta: "mapa", apontado: mapa };
  return item.estado === "falta" || item.estado === "noutro formato" ? { ...item, aponta: "mapa" } : item;
}

/** O quadro de construção: pronto quando há um, faltando quando o apontado sumiu, e nenhum item
 *  quando o projeto não tem quadro ou ele ainda não foi lido. */
export function itemDoQuadroDeConstrucao(quadro: QuadroDeConstrucao | null | undefined, apontado: FormatoApontado | null | undefined): ItemDoDiagnostico | null {
  if (quadro === undefined) return null;
  const base = { id: "quadro", rotulo: "Quadro de construção", pede: [], aponta: "quadro" as const };
  const doApontado = apontado?.quadro;
  // O apontado que existe e não é o quadro lido perdeu o que faz dele um quadro (RN-21).
  const naoVale = !doApontado
    ? ""
    : apontado?.quadro_aqui
      ? `o apontado (${doApontado}) perdeu a tabela ou a pasta tarefas/ ao lado`
      : `o apontado (${doApontado}) não está nesta pasta nem na principal`;
  if (!quadro) return doApontado ? { ...base, estado: "falta", detalhe: naoVale, apontado: doApontado } : null;
  const feitas = quadro.tarefas.filter((t) => t.fim).length;
  const emAndamento = quadro.tarefas.filter((t) => t.pasta && !t.fim).length;
  const partes = [feitas ? plural(feitas, "feita", "feitas") : "", emAndamento ? `${emAndamento} em andamento` : ""].filter(Boolean);
  const resumo = `${quadro.arquivo}, ${plural(quadro.tarefas.length, "tarefa", "tarefas")}${partes.length ? `: ${partes.join(", ")}` : ""}`;
  if (!doApontado) return { ...base, estado: "pronto", detalhe: resumo };
  const detalhe = quadro.arquivo === doApontado ? `apontado na tela: ${resumo}` : `${naoVale} · ${resumo}`;
  return { ...base, estado: "pronto", detalhe, apontado: doApontado };
}

const MAPA = ["docs/mapa-de-historias.md", "docs/02-mapa-de-historias.md"];

/** O mapa que a tela lê: o apontado, quando está nesta worktree, ou o de nome conhecido em docs/. */
export function arquivoDoMapa(existentes: string[], apontado: FormatoApontado | null | undefined): string | undefined {
  if (apontado?.mapa && apontado.mapa_aqui) return apontado.mapa;
  return MAPA.find((m) => existentes.includes(m));
}
