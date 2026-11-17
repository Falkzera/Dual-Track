import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";
import { Bell, Bot, RotateCcw, Sparkles, TerminalSquare } from "lucide-react";
import {
  abrirTerminal,
  escreverNoTerminal,
  fecharTerminal,
  gravarContextoDoAgente,
  isTauriEnvironment,
  redimensionarTerminal,
} from "../services/tauriBridge";
import { temaDoTerminal } from "../lib/aparencia";
import { useTemaDaTela } from "./painel/useAjustes";

export interface TerminalIntegradoHandle {
  /**
   * Cola o texto no terminal como colagem segura (bracketed paste): o programa recebe o
   * texto inteiro sem executar linha nenhuma, e a pessoa revisa e envia. Escrever cru, como
   * antes, fazia o shell rodar cada linha das decisões como comando.
   */
  colar(texto: string): void;
}

interface TerminalIntegradoProps {
  ref?: Ref<TerminalIntegradoHandle>;
  repoPath: string | null;
  visivel: boolean;
  /** O `<project_context>` da história selecionada, para o Claude receber ao abrir. */
  montarContexto: () => Promise<string>;
  rotuloDoContexto: string;
  onAtencao?: (mensagem: string) => void;
}

function aspasSimples(texto: string): string {
  return `'${texto.replace(/'/g, `'\\''`)}'`;
}

export function TerminalIntegrado({
  ref,
  repoPath,
  visivel,
  montarContexto,
  rotuloDoContexto,
  onAtencao,
}: TerminalIntegradoProps) {
  const caixaRef = useRef<HTMLDivElement | null>(null);
  const termRef = useRef<Terminal | null>(null);
  const ajusteRef = useRef<FitAddon | null>(null);
  const idRef = useRef<number | null>(null);
  // Texto à espera de poder ser colado com segurança (o shell ainda abrindo, ou o programa
  // ainda sem a colagem segura ligada).
  const pendenteRef = useRef("");
  const esperaRef = useRef<number | null>(null);
  // O shell só nasce quando a gaveta é aberta pela primeira vez.
  const [ativado, setAtivado] = useState(false);
  const [pastaDaSessao, setPastaDaSessao] = useState<string | null>(null);
  const [estado, setEstado] = useState<"abrindo" | "aberto" | "fechado" | "indisponivel">("abrindo");
  const [geracao, setGeracao] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const tema = useTemaDaTela();
  const temaRef = useRef(tema);
  temaRef.current = tema;
  const onAtencaoRef = useRef(onAtencao);
  onAtencaoRef.current = onAtencao;

  function tentarColar(): boolean {
    const term = termRef.current;
    if (!term || idRef.current === null || !pendenteRef.current) return false;
    // Só cola quando o programa ligou a colagem segura (o zsh e o Claude Code ligam).
    if (!term.modes.bracketedPasteMode) return false;
    term.paste(pendenteRef.current);
    pendenteRef.current = "";
    term.focus();
    return true;
  }

  function pararEspera() {
    if (esperaRef.current !== null) {
      window.clearInterval(esperaRef.current);
      esperaRef.current = null;
    }
  }

  useImperativeHandle(ref, () => ({
    colar(texto: string) {
      pendenteRef.current = texto;
      if (tentarColar()) return;
      pararEspera();
      const inicio = Date.now();
      esperaRef.current = window.setInterval(() => {
        if (tentarColar()) {
          pararEspera();
        } else if (Date.now() - inicio > 8000) {
          pararEspera();
          const resto = pendenteRef.current;
          pendenteRef.current = "";
          if (resto) {
            navigator.clipboard?.writeText(resto).catch(() => undefined);
            setErro("O terminal não aceitou colagem segura; as decisões foram copiadas para colar no Claude.");
          }
        }
      }, 150);
    },
  }));

  useEffect(() => pararEspera, []);

  useEffect(() => {
    if (visivel) setAtivado(true);
  }, [visivel]);

  // Abre um shell de login na worktree. Reabre quando a pessoa pede (geracao).
  useEffect(() => {
    if (!isTauriEnvironment()) {
      setEstado("indisponivel");
      return;
    }
    if (!ativado) return;
    const caixa = caixaRef.current;
    if (!caixa) return;
    let cancelado = false;
    const term = new Terminal({
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
      fontSize: 12,
      cursorBlink: true,
      scrollback: 5000,
      allowProposedApi: true,
      theme: temaDoTerminal(temaRef.current),
    });
    const ajuste = new FitAddon();
    term.loadAddon(ajuste);
    term.open(caixa);
    termRef.current = term;
    ajusteRef.current = ajuste;
    if (caixa.offsetParent !== null) ajuste.fit();

    // O Codex avisa por OSC 9 e o Claude Code pelo sino quando espera a pessoa.
    const osc = term.parser.registerOscHandler(9, (dados) => {
      onAtencaoRef.current?.(dados || "O agente pediu sua atenção no terminal.");
      return false;
    });
    const sino = term.onBell(() => onAtencaoRef.current?.("O agente tocou o sino no terminal."));

    setEstado("abrindo");
    setErro(null);
    abrirTerminal(repoPath, term.cols, term.rows, (bytes) => {
      // Bloco que chega depois de a tela desmontar (o StrictMode monta duas vezes) é ignorado.
      if (cancelado) return;
      term.write(bytes);
      if (new TextDecoder().decode(bytes.slice(-40)).includes("[sessão encerrada]")) setEstado("fechado");
    })
      .then((id) => {
        if (cancelado) {
          fecharTerminal(id).catch(() => undefined);
          return;
        }
        idRef.current = id;
        setPastaDaSessao(repoPath);
        setEstado("aberto");
        term.focus();
      })
      .catch((e) => {
        if (cancelado) return;
        setErro(String(e));
        setEstado("fechado");
      });

    const entrada = term.onData((dados) => {
      if (idRef.current !== null) escreverNoTerminal(idRef.current, dados).catch(() => undefined);
    });
    const tamanho = term.onResize(({ cols, rows }) => {
      if (idRef.current !== null) redimensionarTerminal(idRef.current, cols, rows).catch(() => undefined);
    });
    const observador = new ResizeObserver(() => {
      if (caixa.offsetParent !== null) ajuste.fit();
    });
    observador.observe(caixa);

    return () => {
      cancelado = true;
      observador.disconnect();
      entrada.dispose();
      tamanho.dispose();
      osc.dispose();
      sino.dispose();
      if (idRef.current !== null) fecharTerminal(idRef.current).catch(() => undefined);
      idRef.current = null;
      term.dispose();
      termRef.current = null;
    };
    // A sessão fica na pasta em que abriu; trocar de worktree não mata um Claude rodando.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geracao, ativado]);

  // O tema troca com o terminal aberto, sem matar o shell.
  useEffect(() => {
    if (termRef.current) termRef.current.options.theme = temaDoTerminal(tema);
  }, [tema]);

  useEffect(() => {
    if (visivel && ajusteRef.current && caixaRef.current?.offsetParent !== null) {
      ajusteRef.current.fit();
      termRef.current?.focus();
    }
  }, [visivel]);

  async function iniciar(comando: string) {
    if (idRef.current === null) return;
    await escreverNoTerminal(idRef.current, `${comando}\r`);
    termRef.current?.focus();
  }

  async function abrirClaudeComContexto() {
    try {
      const caminho = await gravarContextoDoAgente(await montarContexto());
      await iniciar(`claude --append-system-prompt-file ${aspasSimples(caminho)}`);
    } catch (e) {
      setErro(`Não gravou o contexto: ${String(e)}`);
    }
  }

  const outraPasta = pastaDaSessao !== null && repoPath !== null && pastaDaSessao !== repoPath;

  if (estado === "indisponivel") {
    return (
      <div className="flex-1 p-4 text-xs text-zinc-400">
        O terminal integrado precisa da janela do Tauri (o navegador não abre um shell).
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="h-8 px-2 border-b border-borda flex items-center justify-between gap-2 shrink-0 text-[11px]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={abrirClaudeComContexto}
            disabled={estado !== "aberto"}
            title={`Abre o Claude Code com o contexto (${rotuloDoContexto}) via --append-system-prompt-file`}
            className="px-2 py-0.5 rounded bg-indigo-600/80 hover:bg-indigo-500 disabled:opacity-40 text-white flex items-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3 h-3" />
            <span>Claude com contexto</span>
          </button>
          <button
            type="button"
            onClick={() => iniciar("codex")}
            disabled={estado !== "aberto"}
            title="Abre o Codex CLI (lê o AGENTS.md do repositório)"
            className="px-2 py-0.5 rounded bg-elevado hover:bg-ativo border border-borda-forte disabled:opacity-40 text-zinc-200 flex items-center gap-1 cursor-pointer"
          >
            <Bot className="w-3 h-3" />
            <span>Codex</span>
          </button>
          <button
            type="button"
            onClick={() => iniciar("agy")}
            disabled={estado !== "aberto"}
            title="Abre o Antigravity CLI (substituto do Gemini CLI; lê GEMINI.md e AGENTS.md)"
            className="px-2 py-0.5 rounded bg-elevado hover:bg-ativo border border-borda-forte disabled:opacity-40 text-zinc-200 flex items-center gap-1 cursor-pointer"
          >
            <TerminalSquare className="w-3 h-3" />
            <span>agy</span>
          </button>
        </div>
        <div className="flex items-center gap-2 min-w-0">
          {outraPasta && (
            <span className="text-amber-300 truncate" title={pastaDaSessao ?? ""}>
              <Bell className="w-3 h-3 inline mr-1" />
              sessão aberta em outra worktree
            </span>
          )}
          {erro && <span className="text-rose-300 truncate" title={erro}>{erro}</span>}
          <span className="font-mono text-zinc-500">
            {estado === "aberto" ? "shell ativo" : estado === "abrindo" ? "abrindo..." : "encerrado"}
          </span>
          <button
            type="button"
            onClick={() => setGeracao((g) => g + 1)}
            title="Fecha esta sessão e abre um shell novo na worktree selecionada"
            className="p-1 rounded hover:bg-elevado text-zinc-400 hover:text-zinc-200 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>
      <div ref={caixaRef} className="flex-1 min-h-0 px-2 py-1 bg-fundo" />
    </div>
  );
}
