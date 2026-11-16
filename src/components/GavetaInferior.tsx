import { useState, type FormEvent, type ReactNode, type Ref } from "react";
import { Cpu, ExternalLink, Eye, Lock, Terminal as TerminalIcon, X } from "lucide-react";
import type { LiveWorktreeSnapshot, TerminalExecOutput } from "../services/tauriBridge";
import { TerminalIntegrado, type TerminalIntegradoHandle } from "./TerminalIntegrado";

export type AbaDaGaveta = "terminal" | "leitura" | "limites" | "conexao";

interface EntradaDeLeitura {
  id: string;
  comando: string;
  linhas: string[];
  bloqueado: boolean;
  codigo: number;
  hora: string;
}

interface GavetaInferiorProps {
  aberta: boolean;
  altura: number;
  aba: AbaDaGaveta;
  onTrocarAba: (aba: AbaDaGaveta) => void;
  onFechar: () => void;
  repoPath: string | null;
  foto: LiveWorktreeSnapshot | null;
  terminalRef: Ref<TerminalIntegradoHandle>;
  montarContexto: () => Promise<string>;
  rotuloDoContexto: string;
  executarLeitura: (comando: string) => Promise<TerminalExecOutput>;
  /** O editor dos limites do agente, que o App monta com o estado dele. */
  limites: ReactNode;
}

export function GavetaInferior({
  aberta,
  altura,
  aba,
  onTrocarAba,
  onFechar,
  repoPath,
  foto,
  terminalRef,
  montarContexto,
  rotuloDoContexto,
  executarLeitura,
  limites,
}: GavetaInferiorProps) {
  const [atencao, setAtencao] = useState<string | null>(null);
  const [entrada, setEntrada] = useState("");
  const [rodando, setRodando] = useState(false);
  const [historico, setHistorico] = useState<EntradaDeLeitura[]>([]);

  async function rodarLeitura(e: FormEvent) {
    e.preventDefault();
    const comando = entrada.trim();
    if (!comando || rodando) return;
    setEntrada("");
    setRodando(true);
    const r = await executarLeitura(comando);
    setRodando(false);
    const linhas = [...r.stdout.split("\n"), ...r.stderr.split("\n")].filter((l) => l.length > 0);
    setHistorico((anterior) => [
      ...anterior.slice(-30),
      {
        id: `cmd-${Date.now()}`,
        comando,
        linhas: linhas.length > 0 ? linhas : ["(sem saída)"],
        bloqueado: r.exit_code === 126,
        codigo: r.exit_code,
        hora: new Date().toLocaleTimeString("pt-BR"),
      },
    ]);
  }

  const abas: { id: AbaDaGaveta; rotulo: string; icone: ReactNode }[] = [
    { id: "terminal", rotulo: "Terminal (Claude · Codex · agy)", icone: <TerminalIcon className="w-3.5 h-3.5" /> },
    { id: "leitura", rotulo: "Leitura rápida (somente leitura)", icone: <Eye className="w-3.5 h-3.5" /> },
    { id: "limites", rotulo: "Limites do agente", icone: <Lock className="w-3.5 h-3.5" /> },
    { id: "conexao", rotulo: "Pasta lida", icone: <Cpu className="w-3.5 h-3.5" /> },
  ];

  return (
    // A gaveta fica montada mesmo fechada: fechar não pode matar um Claude rodando no PTY.
    <section
      style={{ height: `${altura}px`, display: aberta ? "flex" : "none" }}
      className="bg-[#0d0f14] flex-col shrink-0 overflow-hidden"
    >
      <div className="h-8 px-3 border-b border-[#181b24] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1">
          {abas.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onTrocarAba(item.id);
                if (item.id === "terminal") setAtencao(null);
              }}
              className={`px-2.5 py-0.5 rounded text-xs font-medium flex items-center gap-1.5 cursor-pointer transition ${
                aba === item.id ? "bg-[#1e2330] text-white" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {item.icone}
              <span>{item.rotulo}</span>
              {item.id === "terminal" && atencao && aba !== "terminal" && (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" title={atencao} />
              )}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onFechar}
          title="Esconde a gaveta (o terminal continua rodando)"
          className="p-1 rounded hover:bg-[#181c26] text-zinc-500 hover:text-zinc-300 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 min-h-0 flex flex-col" style={{ display: aba === "terminal" ? "flex" : "none" }}>
        <TerminalIntegrado
          ref={terminalRef}
          repoPath={repoPath}
          visivel={aberta && aba === "terminal"}
          montarContexto={montarContexto}
          rotuloDoContexto={rotuloDoContexto}
          onAtencao={(mensagem) => setAtencao(mensagem)}
        />
      </div>

      {aba === "leitura" && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-3 font-mono text-xs space-y-2">
            {historico.length === 0 && (
              <div className="text-zinc-500">
                Leituras na worktree sem mexer nela: git status, log, diff, show, ls, cat, rg, grep... Para
                conversar com o Claude, use a aba Terminal.
              </div>
            )}
            {historico.map((item) => (
              <div key={item.id} className="p-2 rounded bg-[#11141c] border border-[#1c202c]">
                <div className={`mb-1 flex justify-between ${item.bloqueado ? "text-rose-300" : "text-emerald-400"}`}>
                  <span>$ {item.comando}</span>
                  <span className="text-zinc-500">
                    {item.hora} · saída {item.codigo}
                  </span>
                </div>
                {item.linhas.map((linha, i) => (
                  <div key={i} className={item.bloqueado ? "text-rose-200" : "text-zinc-300"}>
                    {linha}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <form onSubmit={rodarLeitura} className="p-2 border-t border-[#181b24] flex gap-2">
            <input
              type="text"
              value={entrada}
              onChange={(e) => setEntrada(e.target.value)}
              placeholder="Leitura na worktree (ex: git status -s, git log --oneline -n 5)..."
              className="flex-1 bg-[#13161f] border border-[#232836] rounded px-3 py-1 text-xs font-mono text-zinc-100 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={rodando}
              className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
            >
              {rodando ? "Rodando..." : "Executar"}
            </button>
          </form>
        </div>
      )}

      {aba === "limites" && limites}

      {aba === "conexao" && (
        <div className="flex-1 overflow-y-auto p-3 text-xs grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="bg-[#11141c] border border-[#1d2230] rounded-md p-3 space-y-1.5">
            <div className="font-semibold text-emerald-300">Leitura direta da pasta (git e arquivos)</div>
            <p className="text-zinc-400 leading-relaxed">
              O painel lê a worktree pelo Rust, só lendo: o git com <code className="font-mono">--no-optional-locks</code>,
              o mapa de histórias e o diário da onda. Ainda não há servidor MCP; a configuração antiga apontava para um
              programa que não existe.
            </p>
            <dl className="font-mono text-[11px] text-zinc-300 space-y-0.5">
              <div>pasta: {foto?.worktree_path || repoPath || "(automática)"}</div>
              <div>branch: {foto?.branch || "-"}</div>
              <div>base: {foto?.base_ref || "-"}</div>
              <div>diário: {foto?.diary_dir || "nenhum nesta worktree"}</div>
            </dl>
          </div>
          <div className="bg-[#11141c] border border-[#1d2230] rounded-md p-3 space-y-1.5">
            <div className="font-semibold text-zinc-200">Onda</div>
            <dl className="font-mono text-[11px] text-zinc-300 space-y-0.5">
              <div>onda: {foto?.wave_title || "-"}</div>
              <div>passo: {foto?.active_workflow_step || "-"}</div>
              <div>
                passos de história: {foto?.story_steps_done ?? 0}/{foto?.story_steps_total ?? 0}
              </div>
              <div className="flex items-center gap-1">
                PR:{" "}
                {foto?.pr_url ? (
                  <a href={foto.pr_url} target="_blank" rel="noreferrer" className="text-indigo-300 hover:underline flex items-center gap-1">
                    {foto.pr_url.split("/").slice(-2).join(" #")}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  "ainda não aberto"
                )}
                {foto?.pr_url && <span className="text-zinc-500">({foto.pr_merged ? "na main" : "aguardando merge"})</span>}
              </div>
            </dl>
          </div>
        </div>
      )}
    </section>
  );
}
