// O andamento do Diamante Duplo (H18.2): quantas das partes que cada fase pede já estão
// escritas nos documentos. Uma parte só conta quando o quadro a achou e leu algo dela; a que
// ele não achou, ou achou sem nada que ele leia, fica pendente, e nunca em verde (RN-24, RNF-04).

import type { Fase, Frame } from "./quadro";

export const FASES_DO_DIAMANTE: Fase[] = ["descobrir", "definir", "desenvolver", "entregar"];

export interface AndamentoDaFase {
  fase: Fase;
  escritas: number;
  pedidas: number;
}

export function andamentoDasFases(frames: Frame[]): AndamentoDaFase[] {
  return FASES_DO_DIAMANTE.map((fase) => {
    const partes = frames.filter((f) => f.fase === fase).flatMap((f) => f.pecas);
    return { fase, escritas: partes.filter((p) => p.escrita).length, pedidas: partes.length };
  });
}

export type TomNoDiamante = "pendente" | "incompleto" | "escrito";

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** O que o frame diz no Diamante: pendente quando nenhuma parte dele está escrita; os itens e as
 *  partes pendentes quando falta alguma; e só os itens quando todas estão escritas. */
export function estadoNoDiamante(f: Frame): { texto: string; tom: TomNoDiamante } {
  const pendentes = f.pecas.filter((p) => !p.escrita).length;
  if (pendentes === f.pecas.length) return { texto: "pendente", tom: "pendente" };
  const itens = plural(f.grupos.reduce((soma, g) => soma + g.itens.length, 0), "item", "itens");
  if (!pendentes) return { texto: itens, tom: "escrito" };
  return { texto: `${itens} · ${plural(pendentes, "parte pendente", "partes pendentes")}`, tom: "incompleto" };
}
