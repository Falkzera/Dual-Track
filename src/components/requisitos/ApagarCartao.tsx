// A confirmação de apagar um cartão do mapa: diz o que sai (a linha da revisão, o item do story
// map e a conta da onda) e mostra as linhas que citam o cartão, que ficam como estão. Nada é
// gravado antes do clique em Apagar.

import { useMemo, useState } from "react";
import type { Doc } from "../../lib/requisitos/quadro";
import { apagarCartao, citacoesDoCartao } from "../../lib/requisitos/cartao";
import { gravarSeNaoMudou } from "../../services/documentos";

interface Props {
  codigo: string;
  mapa: Doc;
  repoPath: string | null;
  onCancelar: () => void;
  onApagado: () => void;
}

export function ApagarCartao({ codigo, mapa, repoPath, onCancelar, onApagado }: Props) {
  const citacoes = useMemo(() => citacoesDoCartao(mapa.texto, codigo), [mapa.texto, codigo]);
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState("");

  async function apagar() {
    setGravando(true);
    setErro("");
    try {
      const { texto, avisos } = apagarCartao(mapa.texto, codigo);
      if (avisos.length && texto === mapa.texto) return setErro(avisos.join(" "));
      if (await gravarSeNaoMudou(mapa, texto, repoPath)) onApagado();
      else setErro("O mapa mudou no disco desde a leitura, talvez por um agente. Em alguns segundos a tela relê o arquivo; confira e apague de novo.");
    } catch (e) {
      setErro(String(e));
    } finally {
      setGravando(false);
    }
  }

  return (
    <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-3 space-y-2.5">
      <p className="text-xs text-zinc-200">
        Apagar o {codigo} do mapa? Saem a linha dele na revisão, o item no story map e a conta da onda dele.
      </p>
      {citacoes.length > 0 && (
        <div className="space-y-1">
          <p className="text-[11px] text-amber-300">
            O {codigo} é citado em {citacoes.length === 1 ? "outra linha" : `${citacoes.length} linhas`} do mapa, que ficam como estão:
          </p>
          {citacoes.map((c) => (
            <p key={c.linha} className="font-mono text-[10.5px] text-zinc-400 truncate" title={c.texto}>
              {c.linha}: {c.texto}
            </p>
          ))}
        </div>
      )}
      {erro && <p className="text-[11px] text-red-300">{erro}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancelar} className="px-3 py-1.5 rounded-md text-xs text-zinc-400 hover:bg-elevado cursor-pointer">
          Cancelar
        </button>
        <button
          type="button"
          disabled={gravando}
          onClick={() => void apagar()}
          className="px-3 py-1.5 rounded-md text-xs font-medium bg-red-600 text-white hover:bg-red-500 disabled:opacity-40 cursor-pointer"
        >
          {gravando ? "Apagando..." : citacoes.length ? "Apagar mesmo assim" : "Apagar"}
        </button>
      </div>
    </div>
  );
}
