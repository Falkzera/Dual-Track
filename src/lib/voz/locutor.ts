// Controle de uma fala por vez da narradora.
// Bug que isto conserta: ao desligar a ligação (ou trocar de item, ou sair da aba) o
// áudio era parado com `src = ""`, o navegador disparava `error` nesse elemento e o
// `onerror` chamava o "quando terminar" da fala interrompida. Esse callback reabria o
// microfone depois de desligar, ou pulava um item da pauta a mais.
// Cada fala ganha um número. Parar ou começar outra fala invalida o número anterior, e o
// callback de uma fala inválida não roda, venha do `ended`, do `error` ou da síntese.

type Ouvinte = ((...args: never[]) => unknown) | null;

export interface ElementoDeAudio {
  playbackRate: number;
  onended: Ouvinte;
  onerror: Ouvinte;
  play(): Promise<void>;
  pause(): void;
  removeAttribute(nome: string): void;
  load(): void;
}

export type FabricaDeAudio = (url: string) => ElementoDeAudio;

export interface Locutor {
  /** Começa uma fala nova e invalida qualquer outra em andamento. Devolve o número dela. */
  novaFala(): number;
  /** Diz se a fala ainda é a atual (não foi parada nem substituída). */
  ehAtual(fala: number): boolean;
  /** Toca a URL como parte da fala. `aoTerminar` roda uma vez, só se a fala ainda valer. */
  tocar(fala: number, url: string, taxa: number, aoTerminar?: () => void): Promise<boolean>;
  /** Para o que estiver tocando sem chamar nenhum callback. */
  parar(): void;
  /** Ajusta a velocidade do áudio em andamento. */
  ajustarTaxa(taxa: number): void;
}

export function criarLocutor(fabrica: FabricaDeAudio): Locutor {
  let atual = 0;
  let audio: ElementoDeAudio | null = null;

  function soltarAudio() {
    if (!audio) return;
    const elemento = audio;
    audio = null;
    elemento.onended = null;
    elemento.onerror = null;
    elemento.pause();
    elemento.removeAttribute("src");
    elemento.load();
  }

  return {
    novaFala() {
      soltarAudio();
      atual += 1;
      return atual;
    },
    ehAtual(fala) {
      return fala === atual;
    },
    async tocar(fala, url, taxa, aoTerminar) {
      if (fala !== atual) return false;
      soltarAudio();
      const elemento = fabrica(url);
      elemento.playbackRate = taxa;
      let terminou = false;
      const terminar = () => {
        if (terminou || fala !== atual) return;
        terminou = true;
        if (audio === elemento) audio = null;
        aoTerminar?.();
      };
      elemento.onended = terminar;
      elemento.onerror = terminar;
      audio = elemento;
      try {
        await elemento.play();
        return true;
      } catch {
        terminar();
        return false;
      }
    },
    parar() {
      atual += 1;
      soltarAudio();
    },
    ajustarTaxa(taxa) {
      if (audio) audio.playbackRate = taxa;
    },
  };
}
