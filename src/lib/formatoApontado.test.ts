// Onda 16 do mapa de histórias do Dual-Track: os cenários da H16.3, o formato apontado na tela
// (UC28). O item do mapa e o do quadro de construção no diagnóstico, com o botão de apontar.

import { describe, expect, it } from "vitest";
import { diagnosticar, type EntradaDoDiagnostico } from "./diagnostico";
import { arquivoDoMapa } from "./formatoApontado";
import type { FormatoApontado } from "../services/formato";
import type { QuadroDeConstrucao } from "../services/quadro";

function entrada(parcial: Partial<EntradaDoDiagnostico>): EntradaDoDiagnostico {
  return { nome: "app", worktrees: 2, branch: "main", temClaudeMd: true, produto: null, mapa: null, lido: true, ...parcial };
}
const item = (e: EntradaDoDiagnostico, id: string) => diagnosticar(e).find((i) => i.id === id);
const apontado = (parcial: Partial<FormatoApontado>): FormatoApontado => ({ mapa: "", quadro: "", mapa_aqui: false, quadro_aqui: false, ...parcial });
const MAPA_NOUTRO_LUGAR = { arquivo: "planejamento/historias.md", texto: "# Histórias\n\n- Comprar\n" };
const QUADRO: QuadroDeConstrucao = {
  raiz: "/p/projeto",
  arquivo: "gestao/obra/QUADRO.md",
  tarefas: ["E1", "E2", "E3"].map((id, n) => ({ id, titulo: id, depende: [], tipo: "", pasta: n < 2, quem: "", inicio: "", ultima_nota: "", notas: 0, fim: n === 0 ? "2026-12-09 10:00" : "", resumo: "", largadas: 0 })),
  perguntas: "",
  arquivo_de_perguntas: "",
  supervisao: [],
};

describe("H16.3 · o formato apontado na tela", () => {
  it("o mapa que falta ou está noutro formato pode ser apontado; o pronto, não", () => {
    expect(item(entrada({}), "mapa")?.aponta).toBe("mapa");
    expect(item(entrada({ mapa: MAPA_NOUTRO_LUGAR }), "mapa")?.aponta).toBe("mapa");
    expect(item(entrada({ lido: false }), "mapa")?.aponta).toBeUndefined();
  });

  it("o mapa apontado diz de onde vem, e o que não está nesta worktree diz isso", () => {
    const aqui = item(entrada({ mapa: MAPA_NOUTRO_LUGAR, apontado: apontado({ mapa: "planejamento/historias.md", mapa_aqui: true }) }), "mapa");
    expect([aqui?.aponta, aqui?.apontado, aqui?.detalhe.startsWith("apontado na tela: planejamento/historias.md")]).toEqual(["mapa", "planejamento/historias.md", true]);
    const sumiu = item(entrada({ apontado: apontado({ mapa: "planejamento/historias.md" }) }), "mapa");
    expect([sumiu?.apontado, sumiu?.detalhe.startsWith("o apontado (planejamento/historias.md) não está nesta worktree")]).toEqual(["planejamento/historias.md", true]);
  });

  it("o quadro achado aparece pronto, com as tarefas, e o apontado diz isso", () => {
    expect(item(entrada({ quadro: QUADRO }), "quadro")).toEqual({
      id: "quadro",
      rotulo: "Quadro de construção",
      estado: "pronto",
      detalhe: "gestao/obra/QUADRO.md, 3 tarefas: 1 feita, 1 em andamento",
      pede: [],
      aponta: "quadro",
    });
    const comApontado = item(entrada({ quadro: QUADRO, apontado: apontado({ quadro: "gestao/obra/QUADRO.md", quadro_aqui: true }) }), "quadro");
    expect([comApontado?.detalhe, comApontado?.apontado]).toEqual(["apontado na tela: gestao/obra/QUADRO.md, 3 tarefas: 1 feita, 1 em andamento", "gestao/obra/QUADRO.md"]);
  });

  it("sem quadro, não há item; o apontado que sumiu aparece faltando, e o não lido não aparece", () => {
    expect(item(entrada({ quadro: null }), "quadro")).toBeUndefined();
    expect(item(entrada({}), "quadro")).toBeUndefined();
    const sumiu = item(entrada({ quadro: null, apontado: apontado({ quadro: "gestao/obra/QUADRO.md" }) }), "quadro");
    expect([sumiu?.estado, sumiu?.detalhe, sumiu?.pede]).toEqual(["falta", "o apontado (gestao/obra/QUADRO.md) não está nesta pasta nem na principal", []]);
  });

  it("regressão: o apontado que existe e não vale mais como quadro não é dado como sumido", () => {
    const achadoSozinho = { ...QUADRO, arquivo: "QUADRO.md" };
    const naoVale = item(entrada({ quadro: achadoSozinho, apontado: apontado({ quadro: "gestao/obra/QUADRO.md", quadro_aqui: true }) }), "quadro");
    expect(naoVale?.detalhe).toBe("o apontado (gestao/obra/QUADRO.md) perdeu a tabela ou a pasta tarefas/ ao lado · QUADRO.md, 3 tarefas: 1 feita, 1 em andamento");
    const semQuadro = item(entrada({ quadro: null, apontado: apontado({ quadro: "gestao/obra/QUADRO.md", quadro_aqui: true }) }), "quadro");
    expect([semQuadro?.estado, semQuadro?.detalhe]).toEqual(["falta", "o apontado (gestao/obra/QUADRO.md) perdeu a tabela ou a pasta tarefas/ ao lado"]);
  });

  it("o mapa apontado vem antes do de nome conhecido; o que não está na worktree, não", () => {
    const existentes = ["docs/mapa-de-historias.md", "planejamento/historias.md"];
    expect(arquivoDoMapa(existentes, apontado({ mapa: "planejamento/historias.md", mapa_aqui: true }))).toBe("planejamento/historias.md");
    expect(arquivoDoMapa(existentes, apontado({ mapa: "planejamento/historias.md" }))).toBe("docs/mapa-de-historias.md");
    expect(arquivoDoMapa(["docs/02-mapa-de-historias.md"], null)).toBe("docs/02-mapa-de-historias.md");
    expect(arquivoDoMapa([], null)).toBeUndefined();
  });
});
