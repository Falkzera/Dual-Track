// A aba Sessões: as sessões do Claude abertas no projeto, em cartões agrupados por worktree, e
// o detalhe da escolhida ao lado. As quietas há mais de 1 h ficam recolhidas no fim. Um clique
// no cartão leva o painel inteiro (Kanban, código e terminal) para a worktree da sessão.

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { ArquivoEmComum, SessaoAoVivo } from "../../services/tauriBridge";
import { agruparPorPasta, estadoVisivel, sessaoQuieta } from "../../lib/sessoes";
import { CartaoDaSessao } from "./CartaoDaSessao";
import { PainelDaSessao } from "./PainelDaSessao";

interface Props {
  sessoes: SessaoAoVivo[];
  carregando: boolean;
  pastaAtual: string | null;
  escolhida: string | null;
  conflitos: ArquivoEmComum[];
  onEscolher: (sessao: SessaoAoVivo) => void;
  onFechar: () => void;
  onAbrirArquivo: (caminho: string, raiz?: string) => void;
}

function contar(sessoes: SessaoAoVivo[]) {
  const rotulos = sessoes.map((s) => estadoVisivel(s).rotulo);
  return [
    { rotulo: "esperando você", n: rotulos.filter((r) => r === "Esperando você").length, ponto: "bg-amber-400" },
    { rotulo: "trabalhando", n: rotulos.filter((r) => r.endsWith("rabalhando")).length, ponto: "bg-emerald-400" },
    { rotulo: "paradas", n: rotulos.filter((r) => r === "Parada").length, ponto: "bg-zinc-500" },
  ].filter((c) => c.n > 0);
}

export function VisaoDasSessoes({ sessoes, carregando, pastaAtual, escolhida, conflitos, onEscolher, onFechar, onAbrirArquivo }: Props) {
  const [quietasAbertas, setQuietasAbertas] = useState(false);
  const ativas = sessoes.filter((s) => !sessaoQuieta(s));
  const quietas = sessoes.filter(sessaoQuieta);
  const emFoco = sessoes.find((s) => s.session_id === escolhida) ?? null;

  const grupos = (lista: SessaoAoVivo[]) =>
    agruparPorPasta(lista, pastaAtual).map((grupo) => (
      <section key={grupo.chave} className="space-y-2">
        <h3 className="text-[11px] text-zinc-400" title={grupo.chave}>
          <span className="font-mono font-medium text-zinc-300">{grupo.rotulo}</span>
          <span className="text-zinc-600"> · {grupo.sessoes.length === 1 ? "1 sessão" : `${grupo.sessoes.length} sessões`}</span>
        </h3>
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(300px,1fr))] items-start">
          {grupo.sessoes.map((s) => (
            <CartaoDaSessao key={s.session_id || s.pid} sessao={s} escolhida={s.session_id === escolhida} onEscolher={() => onEscolher(s)} />
          ))}
        </div>
      </section>
    ));

  return (
    <div className="h-full flex min-h-0">
      <div className="flex-1 min-w-0 overflow-y-auto px-6 py-5 space-y-6">
        <header className="flex items-center gap-4 text-[11px] text-zinc-400">
          {contar(ativas).map((c) => (
            <span key={c.rotulo} className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${c.ponto}`} />
              <b className="font-medium text-zinc-200">{c.n}</b> {c.rotulo}
            </span>
          ))}
        </header>

        {ativas.length === 0 && (
          <p className="text-xs text-zinc-500">
            {carregando
              ? "Procurando as sessões abertas..."
              : quietas.length > 0
                ? "Nenhuma sessão ativa na última hora."
                : "Nenhuma sessão do Claude aberta neste projeto. Abra o Claude no terminal (⌘`) ou em qualquer worktree dele e ela aparece aqui sozinha."}
          </p>
        )}
        {grupos(ativas)}

        {quietas.length > 0 && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setQuietasAbertas((v) => !v)}
              title="Abertas, mas sem trabalhar e sem mudar de estado há mais de 1 hora"
              className="flex items-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-300 cursor-pointer"
            >
              {quietasAbertas ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              Quietas há mais de 1 h ({quietas.length})
            </button>
            {quietasAbertas && <div className="opacity-60 space-y-6">{grupos(quietas)}</div>}
          </div>
        )}
      </div>

      {emFoco && (
        <aside className="w-[360px] shrink-0 border-l border-borda bg-painel overflow-y-auto">
          <PainelDaSessao sessao={emFoco} conflitos={conflitos} onFechar={onFechar} onAbrirArquivo={onAbrirArquivo} />
        </aside>
      )}
    </div>
  );
}
