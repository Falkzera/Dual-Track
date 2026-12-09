// O sino do topo (UC27, história H16.2 do mapa): conta as sessões que esperam o dono, as
// perguntas abertas do quadro de construção e as tarefas com achados da supervisão. Sem nada do
// quadro, o clique leva direto à sessão mais recente, como antes; com algo, abre a janela, onde
// o dono também responde as perguntas, no app de desktop (UC29).

import { useEffect, useMemo, useState } from "react";
import { BellRing } from "lucide-react";
import { isTauriEnvironment, type SessaoAoVivo } from "../../services/tauriBridge";
import { contaDoSino, esperandoDoQuadro, oQueOSinoFaz } from "../../lib/esperandoVoce";
import { useArrumacoes } from "../sessoes/useArrumacoes";
import { useQuadroDeConstrucao } from "./useQuadroDeConstrucao";
import { JanelaEsperandoVoce } from "./JanelaEsperandoVoce";

interface Props {
  /** As sessões que esperam o dono, a mais recente primeiro. */
  esperando: SessaoAoVivo[];
  repoPath: string | null;
  onEscolherSessao: (s: SessaoAoVivo) => void;
}

export function SinoDoTopo({ esperando, repoPath, onEscolherSessao }: Props) {
  const { arrumacoes } = useArrumacoes();
  const { quadro, reler } = useQuadroDeConstrucao(true, repoPath, 10_000);
  const [aberta, setAberta] = useState(false);
  // A janela aberta noutra pasta não reabre sozinha quando se volta a ela.
  useEffect(() => setAberta(false), [repoPath]);
  const doQuadro = useMemo(() => esperandoDoQuadro(quadro), [quadro]);
  const faz = oQueOSinoFaz(esperando.length, doQuadro.total);
  const nomeDa = (s: SessaoAoVivo) => arrumacoes[s.session_id]?.nome || s.worktree_name;
  const linhas = [
    ...esperando.map((s) => `${nomeDa(s)}: ${s.waiting_for || "você"}`),
    ...doQuadro.abertas.map((p) => `Pergunta${p.referencia ? ` da ${p.referencia}` : ""}: ${p.assunto}`),
    ...doQuadro.achados.map((a) => `Supervisão da ${a.id}`),
    ...(doQuadro.ilegivel ? [`${doQuadro.ilegivel} não se deixou ler`] : []),
  ];

  return (
    <>
      {faz !== "nada" && (
        <button
          type="button"
          onClick={() => (faz === "sessão" ? onEscolherSessao(esperando[0]) : setAberta(true))}
          title={`Esperando você (${faz === "sessão" ? "clique para ir à mais recente" : "clique para ver tudo"}):\n${linhas.join("\n")}`}
          className="h-7 px-2 rounded-md border flex items-center gap-1 text-[11px] font-mono cursor-pointer bg-amber-500/10 text-amber-300 border-amber-500/40 hover:bg-amber-500/20"
        >
          <BellRing className="w-3.5 h-3.5" />
          {contaDoSino(esperando.length, doQuadro)}
        </button>
      )}
      {aberta && (
        <JanelaEsperandoVoce
          sessoes={esperando}
          nomeDa={nomeDa}
          doQuadro={doQuadro}
          arquivoDePerguntas={quadro?.arquivo_de_perguntas ?? ""}
          responder={isTauriEnvironment() ? { repoPath, onReler: reler } : null}
          onEscolherSessao={(s) => {
            setAberta(false);
            onEscolherSessao(s);
          }}
          onFechar={() => setAberta(false)}
        />
      )}
    </>
  );
}
