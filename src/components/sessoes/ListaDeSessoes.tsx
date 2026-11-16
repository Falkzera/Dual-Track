// A lista lateral das sessões do Claude abertas na máquina, por projeto. Em cima, do que cada
// uma trata; embaixo, o estado em palavras. As quietas há mais de 1 h ficam num grupo recolhido.
// Um clique leva o painel inteiro (árvore, Kanban, código e terminal) para a pasta da sessão.

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { SessaoAoVivo } from "../../services/tauriBridge";
import { agruparPorProjeto, linhaDaSessao, sessaoQuieta, tempoCurto } from "../../lib/sessoes";

interface Props {
  sessoes: SessaoAoVivo[];
  carregando: boolean;
  pastaAtual: string | null;
  escolhida: string | null;
  onEscolher: (sessao: SessaoAoVivo) => void;
}

export function ListaDeSessoes({ sessoes, carregando, pastaAtual, escolhida, onEscolher }: Props) {
  const [aberta, setAberta] = useState(true);
  const [quietasAbertas, setQuietasAbertas] = useState(false);
  const ativas = sessoes.filter((s) => !sessaoQuieta(s));
  const quietas = sessoes.filter(sessaoQuieta);

  const grupos = (lista: SessaoAoVivo[]) =>
    agruparPorProjeto(lista, pastaAtual).map((grupo) => (
      <div key={grupo.chave}>
        <div className="px-2 text-[10px] text-zinc-600 truncate" title={grupo.chave}>
          {grupo.projeto}
        </div>
        {grupo.sessoes.map((s) => {
          const linha = linhaDaSessao(s);
          const ativa = s.worktree_root === pastaAtual && (escolhida === null || escolhida === s.session_id);
          return (
            <button
              key={s.session_id || s.pid}
              type="button"
              onClick={() => onEscolher(s)}
              title={`${linha.visivel.dica}\n${s.folder}`}
              className={`w-full text-left px-2 py-1 rounded cursor-pointer ${ativa ? "bg-[#1a1f2b]" : "hover:bg-[#151922]"}`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="relative flex w-1.5 h-1.5 shrink-0">
                  {linha.visivel.pulsa && (
                    <span className={`absolute inline-flex h-full w-full rounded-full ${linha.visivel.ponto} opacity-60 animate-ping`} />
                  )}
                  <span className={`relative inline-flex w-1.5 h-1.5 rounded-full ${linha.visivel.ponto}`} />
                </span>
                <span className="text-[12px] text-zinc-200 truncate">{linha.titulo}</span>
                <span className="ml-auto shrink-0 text-[10px] text-zinc-500">{tempoCurto(s.activity_secs_ago)}</span>
              </div>
              <div className="pl-3 flex items-center gap-1.5 min-w-0 text-[10px]">
                <span className={`truncate ${linha.visivel.texto}`}>{linha.estado}</span>
                {linha.worktree && (
                  <span className="shrink-0 font-mono text-zinc-500 truncate max-w-[45%]">· {linha.worktree}</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    ));

  return (
    <div>
      <button
        type="button"
        onClick={() => setAberta((v) => !v)}
        className="w-full px-2 pb-1 flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-zinc-500 hover:text-zinc-300 cursor-pointer"
      >
        <span className="flex items-center gap-1">
          {aberta ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          Sessões do Claude ({ativas.length})
        </span>
      </button>

      {aberta && (
        <div className="max-h-[42vh] overflow-y-auto space-y-2">
          {ativas.length === 0 && (
            <p className="px-2 py-1 text-[11px] text-zinc-500 leading-snug">
              {carregando
                ? "Procurando as sessões abertas..."
                : quietas.length > 0
                  ? "Nenhuma sessão ativa na última hora."
                  : "Nenhuma sessão aberta. Abra o Claude em qualquer pasta e ela aparece aqui sozinha."}
            </p>
          )}
          {grupos(ativas)}
          {quietas.length > 0 && (
            <div>
              <button
                type="button"
                onClick={() => setQuietasAbertas((v) => !v)}
                title="Abertas, mas sem trabalhar e sem mudar de estado há mais de 1 hora"
                className="w-full px-2 flex items-center gap-1 text-[10px] text-zinc-600 hover:text-zinc-400 cursor-pointer"
              >
                {quietasAbertas ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                Quietas há mais de 1 h ({quietas.length})
              </button>
              {quietasAbertas && <div className="opacity-70 space-y-2 pt-1">{grupos(quietas)}</div>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
