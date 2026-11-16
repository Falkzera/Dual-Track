import { describe, expect, it, vi } from "vitest";
import { criarLocutor, type ElementoDeAudio } from "./locutor";

// Imita o elemento <audio> do navegador no ponto que importa: limpar a fonte de um áudio
// dispara `error` de forma assíncrona, lendo o handler que estiver no elemento nessa hora.
class AudioDeMentira implements ElementoDeAudio {
  playbackRate = 1;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  pausado = false;
  constructor(public url: string) {}
  async play() {}
  pause() {
    this.pausado = true;
  }
  removeAttribute() {
    queueMicrotask(() => this.onerror?.());
  }
  load() {
    queueMicrotask(() => this.onerror?.());
  }
  terminarSozinho() {
    this.onended?.();
  }
}

async function esvaziarFila() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

function montar() {
  const criados: AudioDeMentira[] = [];
  const locutor = criarLocutor((url) => {
    const audio = new AudioDeMentira(url);
    criados.push(audio);
    return audio;
  });
  return { locutor, criados };
}

describe("a fala da narradora", () => {
  it("dado a narradora falando, quando desligo a ligação, então o quando-terminar não roda (o microfone não reabre)", async () => {
    const { locutor } = montar();
    const reabrirMicrofone = vi.fn();
    const fala = locutor.novaFala();
    await locutor.tocar(fala, "blob:1", 1, reabrirMicrofone);

    locutor.parar();
    await esvaziarFila();

    expect(reabrirMicrofone).not.toHaveBeenCalled();
  });

  it("dado uma fala tocando, quando começa outra, então só o callback da nova vale", async () => {
    const { locutor, criados } = montar();
    const proximoItem = vi.fn();
    const ouvir = vi.fn();
    const primeira = locutor.novaFala();
    await locutor.tocar(primeira, "blob:1", 1, proximoItem);

    const segunda = locutor.novaFala();
    await locutor.tocar(segunda, "blob:2", 1, ouvir);
    await esvaziarFila();
    criados[0].terminarSozinho();
    expect(proximoItem).not.toHaveBeenCalled();

    criados[1].terminarSozinho();
    expect(ouvir).toHaveBeenCalledTimes(1);
  });

  it("dado a fala que termina normalmente, então o callback roda uma vez só", async () => {
    const { locutor, criados } = montar();
    const aoTerminar = vi.fn();
    const fala = locutor.novaFala();
    await locutor.tocar(fala, "blob:1", 1.25, aoTerminar);

    criados[0].terminarSozinho();
    criados[0].terminarSozinho();
    criados[0].onerror?.();

    expect(aoTerminar).toHaveBeenCalledTimes(1);
    expect(criados[0].playbackRate).toBe(1.25);
  });

  it("dado a síntese que volta depois de desligar, então nada toca", async () => {
    const { locutor, criados } = montar();
    const fala = locutor.novaFala();
    locutor.parar();

    const tocou = await locutor.tocar(fala, "blob:atrasado", 1, vi.fn());

    expect(tocou).toBe(false);
    expect(criados).toHaveLength(0);
    expect(locutor.ehAtual(fala)).toBe(false);
  });

  it("dado o navegador que recusa tocar, então o fluxo segue pelo callback", async () => {
    const aoTerminar = vi.fn();
    const locutor = criarLocutor((url) => {
      const audio = new AudioDeMentira(url);
      audio.play = () => Promise.reject(new Error("NotAllowedError"));
      return audio;
    });
    const fala = locutor.novaFala();

    const tocou = await locutor.tocar(fala, "blob:1", 1, aoTerminar);

    expect(tocou).toBe(false);
    expect(aoTerminar).toHaveBeenCalledTimes(1);
  });
});
