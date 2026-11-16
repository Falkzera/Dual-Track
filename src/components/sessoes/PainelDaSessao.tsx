// O que uma sessão do Claude está fazendo na pasta que o painel lê: o estado, o último pedido,
// a última fala, as ações recentes e os arquivos que ela escreveu. Quando duas sessões rodam
// na mesma pasta, os arquivos de cada uma vêm da conversa dela, e não do git, que não sabe
// quem escreveu o quê.

import type { ReactNode } from "react";
import type { SessaoAoVivo } from "../../services/tauriBridge";
import { estadoVisivel, resumoDaAcao, tempoCurto } from "../../lib/sessoes";
import { BlocoDoWorkflow } from "./BlocoDoWorkflow";
import { AvisoDeConflito } from "./AvisoDeConflito";
import type { ArquivoEmComum } from "../../services/tauriBridge";

interface Props {
  sessao: SessaoAoVivo | null;
  daPasta: SessaoAoVivo[];
  carregando: boolean;
  conflitos: ArquivoEmComum[];
  onEscolher: (sessao: SessaoAoVivo) => void;
  /** Abre o arquivo; com `raiz`, antes leva o painel para aquela worktree. */
  onAbrirArquivo: (caminho: string, raiz?: string) => void;
}

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="rounded-md border border-[#1d222e] bg-[#0f1117] p-3 min-w-0">
      <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500 mb-2">{titulo}</div>
      {children}
    </div>
  );
}

function SemSessao({ carregando }: { carregando: boolean }) {
  return (
    <div className="h-full flex items-center justify-center p-6">
      <div className="max-w-md text-center space-y-2">
        <p className="text-sm text-zinc-300">
          {carregando ? "Procurando as sessões abertas..." : "Nenhuma sessão do Claude aberta nesta pasta."}
        </p>
        {!carregando && (
          <p className="text-xs text-zinc-500 leading-relaxed">
            Abra o Claude nela, pelo terminal integrado ou pelo seu terminal, e a sessão aparece aqui sozinha. As
            sessões das outras pastas e projetos estão na lista da lateral.
          </p>
        )}
      </div>
    </div>
  );
}

export function PainelDaSessao({ sessao, daPasta, carregando, conflitos, onEscolher, onAbrirArquivo }: Props) {
  if (!sessao) return <SemSessao carregando={carregando} />;
  const estado = estadoVisivel(sessao);
  const workflows = sessao.workflows ?? [];
  const dentro = sessao.edited_files.filter((f) => f.inside_worktree);
  const fora = sessao.edited_files.length - dentro.length;

  return (
    <div className="h-full overflow-y-auto p-4 space-y-4">
      <AvisoDeConflito conflitos={conflitos} />
      {daPasta.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-zinc-500">Nesta pasta há {daPasta.length} sessões:</span>
          {daPasta.map((s) => (
            <button
              key={s.session_id || s.pid}
              type="button"
              onClick={() => onEscolher(s)}
              className={`px-2 py-0.5 rounded border cursor-pointer ${
                s.session_id === sessao.session_id
                  ? "border-indigo-500/60 bg-[#161a24] text-zinc-100"
                  : "border-[#1d222e] text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {s.title || s.name || `pid ${s.pid}`}
            </button>
          ))}
        </div>
      )}

      <header className="space-y-1">
        <div className="flex items-center gap-2 text-xs" title={estado.dica}>
          <span className={`w-2 h-2 rounded-full ${estado.ponto} ${estado.pulsa ? "animate-pulse" : ""}`} />
          <span className="text-zinc-200">{estado.rotulo}</span>
          {sessao.activity_secs_ago != null && (
            <span className="text-zinc-500">· última resposta {tempoCurto(sessao.activity_secs_ago)}</span>
          )}
        </div>
        <h2 className="text-base font-medium text-zinc-100">{sessao.title || "Sessão ainda sem título"}</h2>
        <p className="text-[11px] font-mono text-zinc-500 truncate" title={sessao.folder}>
          {sessao.repo_name} / {sessao.worktree_name}
          {sessao.branch ? ` · ${sessao.branch}` : ""} · pid {sessao.pid}
        </p>
      </header>

      {workflows.map((w) => (
        <BlocoDoWorkflow key={w.id} workflow={w} raizDaSessao={sessao.worktree_root} onAbrirArquivo={onAbrirArquivo} />
      ))}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Bloco titulo="O seu último pedido">
          <p className="text-xs text-zinc-300 leading-relaxed">{sessao.last_prompt || "Ainda nenhum."}</p>
        </Bloco>
        <Bloco titulo="A última fala do Claude">
          <p className="text-xs text-zinc-300 leading-relaxed">{sessao.last_text || "Ainda nenhuma."}</p>
        </Bloco>
      </div>

      {sessao.pr_urls.length > 0 && (
        <p className="text-[11px] text-zinc-400">
          PRs desta sessão:{" "}
          {sessao.pr_urls.map((url) => (
            <a key={url} href={url} target="_blank" rel="noreferrer" className="text-indigo-300 hover:underline mr-2">
              #{url.split("/").pop()}
            </a>
          ))}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Bloco titulo="O que fez por último">
          {sessao.recent_actions.length === 0 ? (
            <p className="text-xs text-zinc-500">Nenhuma ação ainda.</p>
          ) : (
            <ul className="space-y-1">
              {sessao.recent_actions.map((acao, i) => (
                <li key={i} className="flex items-baseline gap-2 text-[11px]">
                  <span
                    className={`font-mono truncate ${acao.running ? "text-emerald-300" : "text-zinc-300"}`}
                    title={resumoDaAcao(acao)}
                  >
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
                    onClick={() => onAbrirArquivo(f.path)}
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
          {fora > 0 && (
            <p className="mt-2 text-[10px] text-zinc-600">
              E {fora} fora desta pasta (memória do Claude, rascunhos e outras pastas).
            </p>
          )}
        </Bloco>
      </div>
    </div>
  );
}
