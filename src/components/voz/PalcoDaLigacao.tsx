import { useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  Check,
  ClipboardCopy,
  MessageSquare,
  Mic,
  MicOff,
  SkipBack,
  SkipForward,
  Sparkles,
  TerminalSquare,
  Volume2,
} from "lucide-react";
import type { LigacaoDeValidacao } from "./useLigacaoDeValidacao";

interface PalcoDaLigacaoProps {
  ligacao: LigacaoDeValidacao;
  onOpenStoryInKanban?: (storyCode: string) => void;
  onEnviarDecisoes?: (markdown: string) => void;
}

export function PalcoDaLigacao({ ligacao, onOpenStoryInKanban, onEnviarDecisoes }: PalcoDaLigacaoProps) {
  const [manualInput, setManualInput] = useState("");
  const [copiado, setCopiado] = useState(false);
  const item = ligacao.currentItem;

  function handleManualSubmit(e: FormEvent) {
    e.preventDefault();
    const texto = manualInput.trim();
    if (!texto) return;
    setManualInput("");
    ligacao.handleUserSpokenResponse(texto);
  }

  async function copiarDecisoes() {
    try {
      await navigator.clipboard.writeText(ligacao.decisoesEmMarkdown());
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1500);
    } catch {
      setCopiado(false);
    }
  }

  if (!item) {
    return <div className="col-span-7 p-5 text-xs text-zinc-500">A pauta está vazia.</div>;
  }

  return (
    <div className="col-span-7 flex flex-col justify-between bg-[#0b0c0f] overflow-y-auto p-5 space-y-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#1f2430] pb-3">
          <div className="flex items-center gap-2 text-xs min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="font-mono text-indigo-400 font-semibold truncate">{item.code}</span>
            <span className="text-zinc-500">•</span>
            <span className="text-zinc-300 font-medium truncate">{item.categoryLabel}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {item.category === "STORY_MAP" && onOpenStoryInKanban && (
              <button
                type="button"
                onClick={() => onOpenStoryInKanban(item.code)}
                className="px-2 py-1 rounded bg-[#161920] border border-[#262b38] hover:border-indigo-500/50 text-[11px] font-mono text-zinc-300 flex items-center gap-1 cursor-pointer"
              >
                <span>Inspecionar Código/Tasks</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => ligacao.goToAgendaIndex(ligacao.currentIndex - 1)}
              disabled={ligacao.currentIndex === 0}
              className="p-1 rounded bg-[#161920] border border-[#262b38] text-zinc-300 disabled:opacity-35 cursor-pointer"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => ligacao.goToAgendaIndex(ligacao.currentIndex + 1)}
              disabled={ligacao.currentIndex === ligacao.agenda.length - 1}
              className="p-1 rounded bg-[#161920] border border-[#262b38] text-zinc-300 disabled:opacity-35 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#111318] border border-[#1f2430] space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
            <span className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  ligacao.isSynthesizing
                    ? "bg-amber-400 animate-ping"
                    : ligacao.isAiSpeaking
                      ? "bg-indigo-400 animate-ping"
                      : "bg-emerald-400"
                }`}
              />
              <strong className="text-zinc-200">
                {ligacao.isSynthesizing ? "GERANDO VOZ NA GPU (VoxCPM2)..." : "NARRADORA (48kHz):"}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => ligacao.speakText(item.spokenScript, ligacao.ouvirSeNaLigacao)}
              className="text-indigo-400 hover:underline cursor-pointer"
            >
              🔊 Ouvir novamente
            </button>
          </div>

          <p className="text-xs leading-relaxed text-zinc-100 select-text">“{ligacao.liveSubtitle}”</p>

          {item.summaryPoints.length > 0 && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              {item.summaryPoints.map((ponto, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-lg bg-[#0b0c0f] border border-[#1f2430] text-[11px] text-zinc-300 leading-snug"
                >
                  {ponto}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              ligacao.isListeningUser ? ligacao.stopListeningMicrophone() : ligacao.startListeningMicrophone()
            }
            className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 border cursor-pointer ${
              ligacao.isListeningUser
                ? "bg-amber-500/20 border-amber-400 text-amber-200 animate-pulse"
                : "bg-[#161920] border-[#262b38] text-zinc-200 hover:border-indigo-500/50"
            }`}
          >
            {ligacao.isListeningUser ? (
              <>
                <MicOff className="w-3.5 h-3.5 text-amber-400" />
                <span>{ligacao.userTranscript || "Ouvindo Microfone..."}</span>
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5 text-indigo-400" />
                <span>Responder pelo Microfone</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => ligacao.handleUserSpokenResponse("Aprovado, está ótimo! Pode avançar para o próximo.")}
            className="px-3 py-1.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>“Aprovado, próximo!”</span>
          </button>

          <button
            type="button"
            onClick={() => ligacao.handleUserSpokenResponse("Me explica os cenários Gherkin desse ponto")}
            className="px-3 py-1.5 rounded-md bg-[#161920] hover:bg-[#1c2029] border border-[#262b38] text-zinc-300 text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 text-sky-400" />
            <span>“Ler Cenários Gherkin”</span>
          </button>
        </div>

        {(ligacao.sttIndisponivel || ligacao.avisoDeVoz) && (
          <div className="px-3 py-2 rounded-md bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 space-y-0.5">
            {ligacao.sttIndisponivel && (
              <p>
                O reconhecimento de voz não está disponível nesta janela (ou o microfone foi negado). Responda
                pelo campo de texto abaixo.
              </p>
            )}
            {ligacao.avisoDeVoz && <p>{ligacao.avisoDeVoz}</p>}
          </div>
        )}

        <div className="space-y-1.5 pt-2">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-zinc-500">
            <span>Log da Conversa de Validação</span>
            <span className="flex items-center gap-1 normal-case">
              <button
                type="button"
                onClick={copiarDecisoes}
                className="px-1.5 py-0.5 rounded bg-[#161920] border border-[#262b38] text-zinc-300 hover:text-white flex items-center gap-1 cursor-pointer"
                title="Copia as decisões da ligação em Markdown, para colar no Claude ou no mapa"
              >
                <ClipboardCopy className="w-3 h-3" />
                <span>{copiado ? "Copiado" : "Copiar decisões"}</span>
              </button>
              {onEnviarDecisoes && (
                <button
                  type="button"
                  onClick={() => onEnviarDecisoes(ligacao.decisoesEmMarkdown())}
                  className="px-1.5 py-0.5 rounded bg-[#161920] border border-[#262b38] text-zinc-300 hover:text-white flex items-center gap-1 cursor-pointer"
                  title="Cola as decisões no terminal integrado sem executar nada; revise e envie ao Claude"
                >
                  <TerminalSquare className="w-3 h-3" />
                  <span>Colar no terminal</span>
                </button>
              )}
            </span>
          </div>
          <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
            {ligacao.callHistory.map((fala, i) => (
              <div
                key={i}
                className={`px-3 py-2 rounded-lg border text-xs flex items-start justify-between gap-3 ${
                  fala.speaker === "IA"
                    ? "bg-[#111318] border-[#1f2430] text-zinc-300"
                    : "bg-indigo-950/25 border-indigo-500/30 text-indigo-200"
                }`}
              >
                <div>
                  <span className="font-mono text-[10px] mr-2 font-semibold text-indigo-400">
                    {fala.speaker === "IA" ? "NARRADORA:" : "VOCÊ:"}
                  </span>
                  <span>{fala.text}</span>
                </div>
                <span className="font-mono text-[10px] text-zinc-500 shrink-0">{fala.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <form
        onSubmit={handleManualSubmit}
        className="flex items-center gap-2 bg-[#111318] border border-[#262b38] rounded-lg px-3 py-2"
      >
        <MessageSquare className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
        <input
          value={manualInput}
          onChange={(e) => setManualInput(e.target.value)}
          type="text"
          placeholder='Diga no microfone ou digite aqui (ex: "Aprovado" ou "Ajustar: mudar tempo de sossego para 6s")...'
          className="flex-1 bg-transparent text-xs text-zinc-100 focus:outline-none"
        />
        <button
          type="submit"
          className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium cursor-pointer"
        >
          Enviar ↵
        </button>
      </form>
    </div>
  );
}
