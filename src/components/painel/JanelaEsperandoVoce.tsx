// A janela "Esperando você" (UC27): as sessões que esperam, as perguntas abertas do quadro com o
// texto legível, os achados da supervisão por tarefa e, recolhidas no fim, as respondidas. No app
// de desktop, cada pergunta aberta tem a caixa de resposta (UC29); no navegador, só se mostra.

import type { SessaoAoVivo } from "../../services/tauriBridge";
import type { EsperandoDoQuadro } from "../../lib/esperandoVoce";
import { chavesDasPerguntas, type Pergunta } from "../../lib/perguntas";
import { Janela } from "../projeto/Janela";
import { MarkdownNaTela } from "../requisitos/uml/MarkdownNaTela";
import { ResponderPergunta } from "./ResponderPergunta";

interface Props {
  sessoes: SessaoAoVivo[];
  nomeDa: (s: SessaoAoVivo) => string;
  doQuadro: EsperandoDoQuadro;
  arquivoDePerguntas: string;
  /** Onde gravar a resposta e como reler o quadro depois; sem ele, não há caixa de resposta. */
  responder: { repoPath: string | null; onReler: () => void } | null;
  onEscolherSessao: (s: SessaoAoVivo) => void;
  onFechar: () => void;
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-[10px] uppercase tracking-wide text-zinc-500">{titulo}</h3>
      {children}
    </section>
  );
}

const tituloDa = (p: Pergunta) => [p.data, p.referencia].filter(Boolean).join(" · ");

export function JanelaEsperandoVoce({ sessoes, nomeDa, doQuadro, arquivoDePerguntas, responder, onEscolherSessao, onFechar }: Props) {
  const { abertas, respondidas, achados, ilegivel } = doQuadro;
  const chaves = chavesDasPerguntas(abertas);
  return (
    <Janela titulo="Esperando você" onFechar={onFechar} largura="max-w-2xl">
      <div className="space-y-5">
        {sessoes.length > 0 && (
          <Secao titulo={`Sessões (${sessoes.length})`}>
            {sessoes.map((s) => (
              <button
                key={s.session_id}
                type="button"
                onClick={() => onEscolherSessao(s)}
                className="w-full text-left px-3 py-2 rounded-md border border-borda hover:bg-elevado cursor-pointer text-xs"
              >
                <span className="text-zinc-100">{nomeDa(s)}</span>
                <span className="text-zinc-500"> · {s.waiting_for || "espera você"}</span>
              </button>
            ))}
          </Secao>
        )}
        {abertas.length > 0 && (
          <Secao titulo={`Perguntas abertas (${abertas.length}), em ${arquivoDePerguntas}`}>
            {abertas.map((p, i) => (
              <article key={chaves[i]} className="px-3 py-2 rounded-md border border-amber-500/30 space-y-1.5">
                <p className="text-[10px] font-mono text-zinc-500">{tituloDa(p) || "sem data"}</p>
                <p className="text-xs font-semibold text-zinc-100">{p.assunto}</p>
                <MarkdownNaTela texto={p.texto} documento={arquivoDePerguntas} diagramaTemImagem={[]} />
                {responder && <ResponderPergunta pergunta={p} repoPath={responder.repoPath} onReler={responder.onReler} />}
              </article>
            ))}
          </Secao>
        )}
        {achados.length > 0 && (
          <Secao titulo={`Achados da supervisão (${achados.length})`}>
            {achados.map((a) => (
              <article key={a.id} className="px-3 py-2 rounded-md border border-borda space-y-1.5">
                <p className="text-[10px] font-mono text-zinc-500">{a.id} · {a.arquivo}</p>
                <MarkdownNaTela texto={a.texto} documento={a.arquivo} diagramaTemImagem={[]} />
              </article>
            ))}
          </Secao>
        )}
        {ilegivel && (
          <p className="text-xs text-amber-300">
            {ilegivel} não se deixou ler (passa de 1 MB ou não se abre): as perguntas dele ficam a conferir na mão.
          </p>
        )}
        {sessoes.length + abertas.length + achados.length === 0 && !ilegivel && <p className="text-xs text-zinc-500">Nada esperando você agora.</p>}
        {respondidas.length > 0 && (
          <details className="text-xs">
            <summary className="cursor-pointer text-[10px] uppercase tracking-wide text-zinc-500">Respondidas ({respondidas.length})</summary>
            <ul className="mt-2 space-y-1.5">
              {respondidas.map((p, i) => (
                <li key={i} className="text-zinc-400">
                  <span className="text-zinc-300">{p.assunto}</span>
                  <span className="text-zinc-500"> · {tituloDa(p) || "sem data"} · {p.resposta}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </Janela>
  );
}
