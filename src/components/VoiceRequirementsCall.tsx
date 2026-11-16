import { Cpu, PhoneCall, PhoneOff, Play, Radio, Volume2, VolumeX } from "lucide-react";
import type { VoiceValidationItem } from "../lib/voz/pauta";
import { PalcoDaLigacao } from "./voz/PalcoDaLigacao";
import { PautaDaLigacao } from "./voz/PautaDaLigacao";
import { useLigacaoDeValidacao } from "./voz/useLigacaoDeValidacao";

export type { VoiceValidationItem } from "../lib/voz/pauta";

interface VoiceRequirementsCallProps {
  pauta: VoiceValidationItem[];
  rotuloDaOnda: string;
  onOpenStoryInKanban?: (storyCode: string) => void;
  onEnviarDecisoes?: (markdown: string) => void;
}

export function VoiceRequirementsCall({
  pauta,
  rotuloDaOnda,
  onOpenStoryInKanban,
  onEnviarDecisoes,
}: VoiceRequirementsCallProps) {
  const ligacao = useLigacaoDeValidacao(pauta, rotuloDaOnda);
  const { voxStatus, inCall, isAiSpeaking, isSynthesizing, isListeningUser } = ligacao;
  const mins = String(Math.floor(ligacao.callSeconds / 60)).padStart(2, "0");
  const secs = String(ligacao.callSeconds % 60).padStart(2, "0");

  return (
    <div className="flex flex-col h-full bg-[#0b0c0f] text-zinc-200 select-none rounded-lg border border-[#1a1e28] overflow-hidden">
      {/* Motor de voz local (VoxCPM2-8bit) */}
      <div className="px-4 py-2 bg-[#0e1118] border-b border-[#1b202c] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2.5">
          <span
            className={`w-2 h-2 rounded-full ${
              voxStatus?.ready ? "bg-emerald-400 animate-pulse" : "bg-amber-400 animate-ping"
            }`}
          />
          <Cpu className="w-3.5 h-3.5 text-indigo-400" />
          <span className="font-semibold text-zinc-100">Motor Local: VoxCPM2 2B 8-bit (MLX Apple Silicon)</span>
          <span className="text-zinc-600">·</span>
          <span className="font-mono text-[11px] text-emerald-300">
            {voxStatus ? `Voz: ${voxStatus.voice_name}` : "Servidor de voz desligado (porta 5219)"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {voxStatus && (
            <span className="px-2 py-0.5 rounded bg-[#141822] border border-[#222838] font-mono text-[10px] text-zinc-300">
              {voxStatus.generating
                ? `Pré-gerando na GPU (${voxStatus.cached_count}/${voxStatus.total_agenda})...`
                : `Cache 48kHz: ${voxStatus.cached_count}/${voxStatus.total_agenda} prontos`}
            </span>
          )}

          <button
            type="button"
            onClick={ligacao.tocarAmostraOriginal}
            className="px-2.5 py-0.5 rounded bg-[#161b26] hover:bg-[#1e2534] border border-[#262d40] text-indigo-300 text-[11px] font-medium flex items-center gap-1.5 cursor-pointer transition"
            title="Tocar a amostra de referência da voz"
          >
            <Play className="w-3 h-3 fill-indigo-400 text-indigo-400" />
            <span>Ouvir Matriz (narradora.wav)</span>
          </button>
        </div>
      </div>

      {/* Controles da ligação */}
      <div className="px-4 py-3 bg-[#111318] border-b border-[#1f2430] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center border relative ${
              inCall
                ? isAiSpeaking || isSynthesizing
                  ? "bg-indigo-500/20 border-indigo-400 text-indigo-300"
                  : isListeningUser
                    ? "bg-amber-500/20 border-amber-400 text-amber-300"
                    : "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                : "bg-[#161920] border-[#262b38] text-zinc-400"
            }`}
          >
            <PhoneCall className="w-4 h-4" />
            {inCall && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-zinc-100">
                Ligação com a Narradora (Agente PO · {rotuloDaOnda})
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {ligacao.validatedCount}/{ligacao.agenda.length} validados
              </span>
              {ligacao.changesCount > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  {ligacao.changesCount} c/ ajuste
                </span>
              )}
            </div>
            <div className="text-[11px] text-zinc-400 flex items-center gap-2 mt-0.5">
              {isSynthesizing ? (
                <span className="text-amber-300 font-mono flex items-center gap-1.5">
                  <Radio className="w-3 h-3 animate-spin" />
                  Gerando a voz da Narradora na GPU (VoxCPM2 MLX)...
                </span>
              ) : inCall ? (
                <>
                  <span className="font-mono text-emerald-400 font-medium">
                    ● LIGAÇÃO ATIVA ({mins}:{secs})
                  </span>
                  <span>•</span>
                  <span>
                    {isAiSpeaking
                      ? "Narradora falando..."
                      : isListeningUser
                        ? "Microfone aberto: diga 'Aprovado', 'Ajustar...' ou 'Ler cenários'"
                        : "Pronta para sua resposta"}
                  </span>
                </>
              ) : (
                <span>Clique em um item da pauta ou em Iniciar Ligação para ouvir a Narradora.</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-[#0b0c0f] border border-[#1f2430] rounded-md px-2 py-1 text-[11px]">
            <span className="text-zinc-500">Ritmo:</span>
            {[1.0, 1.05, 1.15, 1.25].map((ritmo) => (
              <button
                key={ritmo}
                type="button"
                onClick={() => ligacao.setVoiceRate(ritmo)}
                className={`px-1.5 py-0.5 rounded font-mono cursor-pointer ${
                  ligacao.voiceRate === ritmo
                    ? "bg-indigo-500/20 text-indigo-300 font-semibold"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {ritmo}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={ligacao.alternarMudo}
            className="p-1.5 rounded-md bg-[#0b0c0f] border border-[#1f2430] text-zinc-300 hover:border-zinc-700 cursor-pointer"
            title={ligacao.muted ? "Ativar som da Narradora" : "Mutar voz da Narradora"}
          >
            {ligacao.muted ? (
              <VolumeX className="w-3.5 h-3.5 text-red-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            )}
          </button>

          {!inCall ? (
            <button
              type="button"
              onClick={ligacao.handleStartCall}
              disabled={ligacao.agenda.length === 0}
              className="px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Iniciar Ligação (Voz Narradora)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={ligacao.handleEndCall}
              className="px-3 py-1.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <PhoneOff className="w-3.5 h-3.5" />
              <span>
                Encerrar ({mins}:{secs})
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 grid grid-cols-12 overflow-hidden">
        <PautaDaLigacao ligacao={ligacao} rotuloDaOnda={rotuloDaOnda} />
        <PalcoDaLigacao
          ligacao={ligacao}
          onOpenStoryInKanban={onOpenStoryInKanban}
          onEnviarDecisoes={onEnviarDecisoes}
        />
      </div>
    </div>
  );
}
