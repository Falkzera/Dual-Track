import { useEffect, useRef, useState } from "react";
import { classificarResposta } from "../../lib/voz/intencao";
import { criarLocutor, type Locutor } from "../../lib/voz/locutor";
import { chaveDaPauta, type VoiceValidationItem } from "../../lib/voz/pauta";
import { construtorDoReconhecedor, type Reconhecedor } from "../../lib/voz/reconhecedor";

export const LOCAL_TTS_URL = "http://127.0.0.1:5219";

export interface LocalVoxStatus {
  ready: boolean;
  generating: boolean;
  current_text: string;
  model: string;
  voice_name: string;
  voice_ref: string;
  sample_rate: number;
  cached_count: number;
  total_agenda: number;
}

export interface FalaDoLog {
  speaker: "IA" | "VOCÊ";
  text: string;
  time: string;
}

const RESPOSTA_APROVADO = "Perfeito, ponto validado! Indo para o próximo item da pauta.";
const RESPOSTA_AJUSTE = "Anotei o ajuste solicitado nesse ponto. Vamos para o próximo item.";
const PEDIDO_DE_REPETICAO =
  "Não entendi bem. Você aprova esse ponto, quer ajustar alguma coisa, ou quer que eu detalhe?";

function agora(): string {
  return new Date().toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function useLigacaoDeValidacao(pauta: VoiceValidationItem[], rotuloDaOnda: string) {
  const [agenda, setAgenda] = useState<VoiceValidationItem[]>(pauta);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [inCall, setInCall] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [isListeningUser, setIsListeningUser] = useState(false);
  const [voiceRate, setVoiceRate] = useState(1.05);
  const [muted, setMuted] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [liveSubtitle, setLiveSubtitle] = useState(pauta[0]?.spokenScript ?? "");
  const [userTranscript, setUserTranscript] = useState("");
  const [callHistory, setCallHistory] = useState<FalaDoLog[]>([]);
  const [voxStatus, setVoxStatus] = useState<LocalVoxStatus | null>(null);
  const [sttIndisponivel, setSttIndisponivel] = useState(false);
  const [avisoDeVoz, setAvisoDeVoz] = useState<string | null>(null);

  const locutorRef = useRef<Locutor | null>(null);
  if (!locutorRef.current) locutorRef.current = criarLocutor((url) => new Audio(url));
  const sinteseRef = useRef<AbortController | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const recognitionRef = useRef<Reconhecedor | null>(null);
  const montadoRef = useRef(true);
  const inCallRef = useRef(false);
  const mutedRef = useRef(false);
  const agendaRef = useRef(agenda);
  agendaRef.current = agenda;
  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;
  const voiceRateRef = useRef(voiceRate);
  voiceRateRef.current = voiceRate;

  // A pauta acompanha as histórias lidas do mapa, mas não é trocada no meio de uma ligação
  // nem depois de o dono já ter decidido algum ponto.
  const chave = chaveDaPauta(pauta);
  useEffect(() => {
    if (inCallRef.current) return;
    if (!agendaRef.current.every((item) => item.status === "PENDING")) return;
    setAgenda(pauta);
    setCurrentIndex(0);
    setLiveSubtitle(pauta[0]?.spokenScript ?? "");
    // Pede ao servidor de voz para já gerar as falas da pauta, se ele souber fazer isso.
    const textos = [...pauta.map((item) => item.spokenScript), RESPOSTA_APROVADO, RESPOSTA_AJUSTE];
    fetch(`${LOCAL_TTS_URL}/prewarm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texts: textos }),
    }).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  useEffect(() => {
    let cancelado = false;
    async function consultar() {
      try {
        const resposta = await fetch(`${LOCAL_TTS_URL}/status`);
        if (resposta.ok && !cancelado) setVoxStatus(await resposta.json());
      } catch {
        if (!cancelado) setVoxStatus(null);
      }
    }
    consultar();
    const timer = setInterval(consultar, 4000);
    return () => {
      cancelado = true;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!inCall) return;
    const timer = setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [inCall]);

  useEffect(() => {
    locutorRef.current?.ajustarTaxa(voiceRate);
  }, [voiceRate]);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
      inCallRef.current = false;
      pararReconhecimento();
      pararFala();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function liberarBlob() {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }

  function pararFala() {
    sinteseRef.current?.abort();
    sinteseRef.current = null;
    locutorRef.current?.parar();
    liberarBlob();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setIsAiSpeaking(false);
    setIsSynthesizing(false);
  }

  function pararReconhecimento() {
    const reconhecedor = recognitionRef.current;
    recognitionRef.current = null;
    if (reconhecedor) {
      reconhecedor.onstart = null;
      reconhecedor.onresult = null;
      reconhecedor.onerror = null;
      reconhecedor.onend = null;
      try {
        if (reconhecedor.abort) reconhecedor.abort();
        else reconhecedor.stop();
      } catch {
        // o reconhecedor já estava parado
      }
    }
    setIsListeningUser(false);
  }

  function registrar(speaker: FalaDoLog["speaker"], text: string) {
    setCallHistory((anterior) => [...anterior.slice(-40), { speaker, text, time: agora() }]);
  }

  async function speakText(text: string, onDone?: () => void) {
    pararFala();
    const locutor = locutorRef.current!;
    const fala = locutor.novaFala();
    setLiveSubtitle(text);
    registrar("IA", text);

    if (mutedRef.current) {
      onDone?.();
      return;
    }

    const controle = new AbortController();
    sinteseRef.current = controle;
    try {
      setIsSynthesizing(true);
      const resposta = await fetch(`${LOCAL_TTS_URL}/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal: controle.signal,
      });
      if (!resposta.ok) throw new Error(`servidor de voz respondeu ${resposta.status}`);
      const wav = await resposta.blob();
      if (!locutor.ehAtual(fala)) return;
      const url = URL.createObjectURL(wav);
      blobUrlRef.current = url;
      setIsSynthesizing(false);
      setIsAiSpeaking(true);
      setAvisoDeVoz(null);
      await locutor.tocar(fala, url, voiceRateRef.current, () => {
        setIsAiSpeaking(false);
        onDone?.();
      });
    } catch {
      if (!locutor.ehAtual(fala)) return;
      setIsSynthesizing(false);
      setIsAiSpeaking(false);
      setAvisoDeVoz("O servidor de voz local não respondeu. A fala ficou só na legenda.");
      onDone?.();
    }
  }

  function startListeningMicrophone() {
    const Construtor = construtorDoReconhecedor();
    if (!Construtor) {
      setSttIndisponivel(true);
      setIsListeningUser(false);
      return;
    }
    pararReconhecimento();
    try {
      const reconhecedor = new Construtor();
      reconhecedor.lang = "pt-BR";
      reconhecedor.continuous = false;
      reconhecedor.interimResults = true;
      reconhecedor.onstart = () => {
        setIsListeningUser(true);
        setUserTranscript("Ouvindo microfone...");
      };
      reconhecedor.onresult = (evento) => {
        let transcricao = "";
        for (let i = evento.resultIndex; i < evento.results.length; i++) {
          transcricao += evento.results[i][0].transcript;
        }
        setUserTranscript(transcricao);
        const ultimo = evento.results[evento.results.length - 1];
        if (ultimo?.isFinal && transcricao.trim()) {
          pararReconhecimento();
          handleUserSpokenResponse(transcricao.trim());
        }
      };
      reconhecedor.onerror = (evento) => {
        setIsListeningUser(false);
        if (evento?.error === "not-allowed" || evento?.error === "service-not-allowed") {
          setSttIndisponivel(true);
        }
      };
      reconhecedor.onend = () => setIsListeningUser(false);
      recognitionRef.current = reconhecedor;
      reconhecedor.start();
    } catch {
      setSttIndisponivel(true);
      setIsListeningUser(false);
    }
  }

  // Só abre o microfone se a ligação continua de pé e a tela continua aberta.
  function ouvirSeNaLigacao() {
    if (inCallRef.current && montadoRef.current) startListeningMicrophone();
  }

  function handleStartCall() {
    inCallRef.current = true;
    setInCall(true);
    setCallSeconds(0);
    const item = agendaRef.current[currentIndexRef.current] ?? agendaRef.current[0];
    if (item) speakText(item.spokenScript, ouvirSeNaLigacao);
  }

  function handleEndCall() {
    inCallRef.current = false;
    setInCall(false);
    pararReconhecimento();
    pararFala();
  }

  function goToAgendaIndex(proximo: number) {
    const pautaAtual = agendaRef.current;
    const indice = Math.max(0, Math.min(pautaAtual.length - 1, proximo));
    setCurrentIndex(indice);
    currentIndexRef.current = indice;
    const item = pautaAtual[indice];
    if (!item) return;
    if (inCallRef.current) speakText(item.spokenScript, ouvirSeNaLigacao);
    else setLiveSubtitle(item.spokenScript);
  }

  function handleUserSpokenResponse(texto: string) {
    registrar("VOCÊ", texto);
    const indice = currentIndexRef.current;
    const pautaAtual = agendaRef.current;
    const item = pautaAtual[indice];
    if (!item) return;

    const intencao = classificarResposta(texto);
    if (intencao === "detalhar") {
      speakText(item.gherkinDetailScript, ouvirSeNaLigacao);
      return;
    }
    if (intencao === "incerta") {
      speakText(PEDIDO_DE_REPETICAO, ouvirSeNaLigacao);
      return;
    }

    const status = intencao === "aprovar" ? "VALIDATED" : "NEEDS_CHANGE";
    const atualizada = pautaAtual.map((it, i) =>
      i === indice ? { ...it, status, userVoiceNote: texto } : it,
    ) as VoiceValidationItem[];
    agendaRef.current = atualizada;
    setAgenda(atualizada);

    const temProximo = indice < atualizada.length - 1;
    let resposta = intencao === "aprovar" ? RESPOSTA_APROVADO : RESPOSTA_AJUSTE;
    if (!temProximo) {
      const aprovados = atualizada.filter((it) => it.status === "VALIDATED").length;
      const ajustes = atualizada.filter((it) => it.status === "NEEDS_CHANGE").length;
      resposta = `Fechamos a pauta da ${rotuloDaOnda}: ${aprovados} ${aprovados === 1 ? "ponto aprovado" : "pontos aprovados"} e ${ajustes} com ajuste.`;
    }
    speakText(resposta, () => {
      if (temProximo) goToAgendaIndex(indice + 1);
    });
  }

  function alternarMudo() {
    const proximo = !mutedRef.current;
    mutedRef.current = proximo;
    setMuted(proximo);
    if (proximo) pararFala();
  }

  async function tocarAmostraOriginal() {
    pararFala();
    const locutor = locutorRef.current!;
    const fala = locutor.novaFala();
    setIsAiSpeaking(true);
    const tocou = await locutor.tocar(fala, `${LOCAL_TTS_URL}/ref-audio`, voiceRateRef.current, () =>
      setIsAiSpeaking(false),
    );
    if (!tocou) setIsAiSpeaking(false);
  }

  function selecionarItem(indice: number) {
    setCurrentIndex(indice);
    currentIndexRef.current = indice;
    const item = agendaRef.current[indice];
    if (item) speakText(item.spokenScript, ouvirSeNaLigacao);
  }

  function decisoesEmMarkdown(): string {
    const linhas = agendaRef.current.map((item) => {
      const estado =
        item.status === "VALIDATED" ? "aprovado" : item.status === "NEEDS_CHANGE" ? "AJUSTAR" : "pendente";
      const nota = item.userVoiceNote ? ` (fala do dono: "${item.userVoiceNote}")` : "";
      return `- ${item.code}, ${item.title}: ${estado}${nota}`;
    });
    return [`Decisões da ligação de validação da ${rotuloDaOnda}:`, ...linhas].join("\n");
  }

  return {
    agenda,
    currentIndex,
    currentItem: agenda[currentIndex] ?? agenda[0],
    inCall,
    isAiSpeaking,
    isSynthesizing,
    isListeningUser,
    voiceRate,
    setVoiceRate,
    muted,
    callSeconds,
    liveSubtitle,
    userTranscript,
    callHistory,
    voxStatus,
    sttIndisponivel,
    avisoDeVoz,
    validatedCount: agenda.filter((item) => item.status === "VALIDATED").length,
    changesCount: agenda.filter((item) => item.status === "NEEDS_CHANGE").length,
    speakText,
    ouvirSeNaLigacao,
    startListeningMicrophone,
    stopListeningMicrophone: pararReconhecimento,
    handleStartCall,
    handleEndCall,
    goToAgendaIndex,
    handleUserSpokenResponse,
    alternarMudo,
    tocarAmostraOriginal,
    selecionarItem,
    decisoesEmMarkdown,
  };
}

export type LigacaoDeValidacao = ReturnType<typeof useLigacaoDeValidacao>;
