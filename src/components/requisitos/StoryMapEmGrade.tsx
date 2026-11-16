// O story map do mapa de histórias em tela cheia: as atividades em cima, da esquerda para a
// direita, e uma fatia por linha. Rola para o lado quando as atividades não cabem.

import type { StoryMap } from "../../lib/requisitos/quadro";
import { COR_DO_POSTIT } from "./nos";

interface Props {
  storyMap: StoryMap | null;
  arquivo: string | null;
}

export function StoryMapEmGrade({ storyMap, arquivo }: Props) {
  if (!storyMap) {
    return (
      <div className="flex-1 p-6 text-xs text-zinc-400">
        {arquivo
          ? `O mapa (${arquivo}) não tem a seção "## O story map" com a tabela das atividades.`
          : "Esta pasta não tem o mapa de histórias (docs/mapa-de-historias.md ou docs/02-mapa-de-historias.md)."}
      </div>
    );
  }
  return (
    <div className="flex-1 min-h-0 overflow-auto p-4">
      <table className="border-separate border-spacing-2">
        <thead>
          <tr>
            <th className="sticky left-0 top-0 z-20 bg-[#0b0c0f]" />
            {storyMap.atividades.map((a) => (
              <th
                key={a}
                className="sticky top-0 z-10 min-w-[190px] rounded-md px-3 py-2 text-left text-xs font-semibold text-[#1d1d24]"
                style={{ backgroundColor: COR_DO_POSTIT.roxo }}
              >
                {a}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {storyMap.fatias.map((fatia) => (
            <tr key={fatia.rotulo}>
              <th className="sticky left-0 z-10 w-52 min-w-[13rem] bg-[#0b0c0f] pr-2 text-left align-top text-[11px] font-medium text-zinc-300">
                {fatia.rotulo}
              </th>
              {fatia.celulas.map((itens, c) => (
                <td key={c} className="align-top rounded-md bg-[#0f1117] p-1.5">
                  <div className="space-y-1.5">
                    {itens.map((t) => (
                      <div key={t} className="rounded-[3px] px-2 py-1.5 text-[11px] leading-snug text-[#1d1d24]" style={{ backgroundColor: COR_DO_POSTIT.rosa }}>
                        {t}
                      </div>
                    ))}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
