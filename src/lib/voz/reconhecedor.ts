// O reconhecimento de voz do WebKit/Chrome (webkitSpeechRecognition). No app do Tauri ele
// só funciona com as chaves de microfone e de reconhecimento no Info.plist; sem elas o
// WebKit devolve "not-allowed" ou "service-not-allowed", e a tela agora avisa.

// Tipos mínimos do reconhecimento de voz do navegador (não estão no lib.dom do TypeScript).
interface ResultadoDeFala {
  isFinal: boolean;
  0: { transcript: string };
}
interface EventoDeFala {
  resultIndex: number;
  results: ArrayLike<ResultadoDeFala>;
}
export interface Reconhecedor {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((evento: EventoDeFala) => void) | null;
  onerror: ((evento: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort?: () => void;
}
type ConstrutorDeReconhecedor = new () => Reconhecedor;

export function construtorDoReconhecedor(): ConstrutorDeReconhecedor | null {
  const janela = window as unknown as {
    SpeechRecognition?: ConstrutorDeReconhecedor;
    webkitSpeechRecognition?: ConstrutorDeReconhecedor;
  };
  return janela.SpeechRecognition || janela.webkitSpeechRecognition || null;
}
