// O detalhe da sessão escolhida, ao lado dos cartões: o último pedido, a última fala, as ações
// recentes e os arquivos que ela escreveu. Quando duas sessões rodam na mesma pasta, os
// arquivos de cada uma vêm da conversa dela, e não do git, que não sabe quem escreveu o quê.

import type { ReactNode } from "react";
import { X } from "lucide-react";
import type { ArquivoEmComum, SessaoAoVivo } from "../../services/tauriBridge";
import { estadoVisivel, resumoDaAcao, tempoCurto } from "../../lib/sessoes";
import { BlocoDoWorkflow } from "./BlocoDoWorkflow";
import { AvisoDeConflito } from "./AvisoDeConflito";
import { ArrumarSessao } from "./ArrumarSessao";
import { useArrumacoes } from "./useArrumacoes";

interface Props {
  sessao: SessaoAoVivo;
  conflitos: ArquivoEmComum[];
  onFechar: () => void;
  /** Abre o arquivo; com `raiz`, antes leva o painel para aquela worktree. */
  onAbrirArquivo: (caminho: string, raiz?: string) => void;
}

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-1.5">
      <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">{titulo}</div>
      {children}
    </section>
  );
}

export function PainelDaSessao({ sessao, conflitos, onFechar, onAbrirArquivo }: Props) {
  const estado = estadoVisivel(sessao);
  const dentro = sessao.edited_files.filter((f) => f.inside_worktree);
  const fora = sessao.edited_files.length - dentro.length;
  const nome = useArrumacoes().arrumacoes[sessao.session_id]?.nome;

  return (
    <div className="p-4 space-y-5">
      <header className="space-y-1">
        <div className="flex items-center gap-2 text-xs" title={estado.dica}>
          <span className={`w-2 h-2 rounded-full ${estado.ponto} ${estado.pulsa ? "animate-pulse" : ""}`} />
          <span className="text-zinc-300">{estado.rotulo}</span>
          {sessao.activity_secs_ago != null && <span className="text-zinc-500">· {tempoCurto(sessao.activity_secs_ago)}</span>}
          <button
            type="button"
            onClick={onFechar}
            title="Fechar"
            className="ml-auto p-1 rounded text-zinc-500 hover:text-zinc-200 hover:bg-elevado cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <h2 className="text-sm font-medium text-zinc-100 leading-snug">{nome || sessao.title || "Sessão ainda sem título"}</h2>
        {nome && sessao.title && <p className="text-[11px] text-zinc-500">{sessao.title}</p>}
        <p className="text-[11px] font-mono text-zinc-500 truncate" title={sessao.folder}>
          {sessao.worktree_name}
          {sessao.branch ? ` · ${sessao.branch}` : ""}
        </p>
      </header>

      <AvisoDeConflito conflitos={conflitos} />

      {sessao.session_id && <ArrumarSessao sessao={sessao} />}

      <Bloco titulo="O seu último pedido">
        <p className="text-xs text-zinc-300 leading-relaxed">{sessao.last_prompt || "Ainda nenhum."}</p>
      </Bloco>
      <Bloco titulo="A última fala do Claude">
        <p className="text-xs text-zinc-300 leading-relaxed">{sessao.last_text || "Ainda nenhuma."}</p>
      </Bloco>

      {sessao.pr_urls.length > 0 && (
        <Bloco titulo="PRs">
          <p className="text-xs">
            {sessao.pr_urls.map((url) => (
              <a key={url} href={url} target="_blank" rel="noreferrer" className="text-indigo-300 hover:underline mr-2">
                #{url.split("/").pop()}
              </a>
            ))}
          </p>
        </Bloco>
      )}

      {(sessao.workflows ?? []).map((w) => (
        <BlocoDoWorkflow key={w.id} workflow={w} raizDaSessao={sessao.worktree_root} onAbrirArquivo={onAbrirArquivo} />
      ))}

      <Bloco titulo="O que fez por último">
        {sessao.recent_actions.length === 0 ? (
          <p className="text-xs text-zinc-500">Nenhuma ação ainda.</p>
        ) : (
          <ul className="space-y-1">
            {sessao.recent_actions.slice(0, 12).map((acao, i) => (
              <li key={i} className="flex items-baseline gap-2 text-[11px]">
                <span className={`font-mono truncate ${acao.running ? "text-emerald-300" : "text-zinc-400"}`} title={resumoDaAcao(acao)}>
                  {resumoDaAcao(acao)}
                </span>
                <span className="ml-auto shrink-0 text-zinc-600">{tempoCurto(acao.secs_ago)}</span>
              </li>
            ))}
          </ul>
        )}
      </Bloco>

      <Bloco titulo={`Arquivos que escreveu (${dentro.length})`}>
        {dentro.length === 0 ? (
          <p className="text-xs text-zinc-500">Nenhum arquivo desta pasta ainda.</p>
        ) : (
          <ul className="space-y-1">
            {dentro.map((f) => (
              <li key={f.path}>
                <button
                  type="button"
                  onClick={() => onAbrirArquivo(f.path, sessao.worktree_root)}
                  title="Abrir o que mudou neste arquivo"
                  className="w-full flex items-baseline gap-2 text-[11px] text-left cursor-pointer group"
                >
                  <span className="font-mono text-indigo-300 group-hover:underline truncate">{f.path}</span>
                  <span className="ml-auto shrink-0 text-zinc-600">{tempoCurto(f.secs_ago)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {fora > 0 && <p className="text-[10px] text-zinc-600">E {fora} fora desta pasta (memória do Claude, rascunhos e outras pastas).</p>}
      </Bloco>
    </div>
  );
}
