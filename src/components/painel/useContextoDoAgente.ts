// O contexto que vai para o agente: a visão e o "para quem" do documento de produto da pasta
// lida, o "não faz" e os cenários da história escolhida. A leitura rápida da gaveta passa por ele.

import type { CliEngine, UserStoryCard } from "../../types";
import { buildContextXmlLocal, executeTerminalCommand } from "../../services/tauriBridge";
import { lerDocumentosDoProjeto } from "../../services/documentos";
import { contextoDoProduto } from "../../lib/requisitos/quadro";
import { gherkinDaHistoria } from "../../lib/telemetria";

const cliEngine: CliEngine = "claude";

export function useContextoDoAgente(repoPath: string | null, doesNotList: string[], historia: UserStoryCard | undefined) {
  async function contextoDaPasta() {
    const { visao, paraQuem } = contextoDoProduto((await lerDocumentosDoProjeto(repoPath)).produto);
    return {
      visao: visao || "A pasta lida não tem a seção Visão no documento de produto.",
      paraQuem: (paraQuem || "não declarado no documento de produto").replace(/"/g, "'"),
    };
  }
  return {
    async montarContexto(): Promise<string> {
      const { visao, paraQuem } = await contextoDaPasta();
      return buildContextXmlLocal(visao, paraQuem, "", doesNotList, gherkinDaHistoria(historia));
    },
    async executarLeitura(comando: string) {
      const { visao, paraQuem } = await contextoDaPasta();
      return executeTerminalCommand(comando, cliEngine, visao, paraQuem, "", doesNotList, gherkinDaHistoria(historia), repoPath);
    },
  };
}
