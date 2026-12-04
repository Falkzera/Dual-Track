#!/usr/bin/env python3
"""
Servidor Local de Voz IA do Dual-Track Studio
Motor: VoxCPM2 2B 8-bit (mlx-community/VoxCPM2-8bit via MLX Apple Silicon)
Voz de referência: <caminho>.wav e <caminho>.txt (a fala do áudio), fora do repositório.
O caminho vem de DUAL_TRACK_VOZ ou, sem ela, de ~/.config/dual-track/voz/narradora.
"""

import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

# Garante execução dentro do venv ~/.venvs/mlx-audio
VENV_PYTHON = os.path.expanduser("~/.venvs/mlx-audio/bin/python")
if os.path.exists(VENV_PYTHON) and os.path.realpath(sys.executable) != os.path.realpath(VENV_PYTHON):
    os.execv(VENV_PYTHON, [VENV_PYTHON, *sys.argv])

import mlx.core as mx
import numpy as np
from mlx_audio.audio_io import write as audio_write
from mlx_audio.tts.utils import load_model

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tts_texto import caminho_da_voz, host_permitido, origem_permitida, preparar_texto_para_locucao  # noqa: E402

PORT = 5219
VOXCPM2_MODEL_ID = "mlx-community/VoxCPM2-8bit"
VOZ_DE_REFERENCIA = caminho_da_voz(os.environ, os.path.expanduser("~"))
if not (VOZ_DE_REFERENCIA.with_suffix(".wav").is_file() and VOZ_DE_REFERENCIA.with_suffix(".txt").is_file()):
    sys.exit(
        f"[VoxCPM2] Falta a voz de referência: {VOZ_DE_REFERENCIA}.wav e {VOZ_DE_REFERENCIA}.txt "
        "(a fala do áudio). Aponte DUAL_TRACK_VOZ para outro caminho, sem a extensão."
    )
REF_WAV = str(VOZ_DE_REFERENCIA.with_suffix(".wav"))
REF_TXT = VOZ_DE_REFERENCIA.with_suffix(".txt").read_text(encoding="utf-8").strip()

PROJECT_ROOT = Path(__file__).resolve().parent.parent
# O cache ficava em public/tts-cache, e o Vite copiava os 14 MB de WAV para dentro do app.
CACHE_DIR = PROJECT_ROOT / ".cache" / "tts"
CACHE_DIR.mkdir(parents=True, exist_ok=True)
CACHE_ANTIGO = PROJECT_ROOT / "public" / "tts-cache"
if CACHE_ANTIGO.is_dir():
    for antigo in CACHE_ANTIGO.glob("narradora-*.wav"):
        destino_novo = CACHE_DIR / antigo.name
        if not destino_novo.exists():
            antigo.replace(destino_novo)

TEXTO_MAXIMO = 1200
PREWARM_MAXIMO = 40

# Estado Global do Modelo (Com Lock para Thread-Safety no MLX)
MODEL_LOCK = threading.Lock()
MODEL_INSTANCE = None
MODEL_READY = False
CURRENTLY_GENERATING = False
CURRENT_TEXT = ""

def text_hash(texto: str) -> str:
    norm = preparar_texto_para_locucao(texto)
    return hashlib.sha256(norm.encode("utf-8")).hexdigest()[:20]


def get_cached_wav(texto: str) -> Path:
    h = text_hash(texto)
    return CACHE_DIR / f"narradora-{h}.wav"


def ensure_model_loaded():
    global MODEL_INSTANCE, MODEL_READY
    if MODEL_INSTANCE is None:
        print(f"[VoxCPM2] Carregando {VOXCPM2_MODEL_ID} e voz {REF_WAV}...", flush=True)
        t0 = time.time()
        MODEL_INSTANCE = load_model(VOXCPM2_MODEL_ID)
        MODEL_READY = True
        print(f"[VoxCPM2] Modelo pronto em {time.time() - t0:.2f}s!", flush=True)
    return MODEL_INSTANCE


def synthesize_to_cache(texto: str) -> Path:
    global CURRENTLY_GENERATING, CURRENT_TEXT
    destino = get_cached_wav(texto)
    if destino.exists() and destino.stat().st_size > 1000:
        return destino

    texto_falado = preparar_texto_para_locucao(texto)

    with MODEL_LOCK:
        if destino.exists() and destino.stat().st_size > 1000:
            return destino

        CURRENTLY_GENERATING = True
        CURRENT_TEXT = texto[:80]
        try:
            model = ensure_model_loaded()
            with tempfile.TemporaryDirectory() as tmp:
                mx.random.seed(0)
                r = list(
                    model.generate(
                        text=texto_falado,
                        ref_audio=REF_WAV,
                        prompt_audio=REF_WAV,
                        prompt_text=REF_TXT,
                    )
                )
                raw_wav = f"{tmp}/raw.wav"
                audio_write(
                    raw_wav,
                    np.concatenate([np.array(x.audio) for x in r]),
                    r[0].sample_rate,
                )

                # Pós-processamento da voz de referência (-16 LUFS, 48kHz, apara silêncio)
                apara = "silenceremove=start_periods=1:start_threshold=-45dB,areverse," * 2
                filtro = f"aresample=48000,aformat=channel_layouts=mono,{apara}loudnorm=I=-16:TP=-1.5"
                tmp_out = f"{tmp}/final.wav"
                subprocess.run(
                    [
                        "ffmpeg", "-y", "-v", "error",
                        "-i", raw_wav,
                        "-af", filtro,
                        "-ar", "48000",
                        tmp_out,
                    ],
                    check=True,
                )
                Path(tmp_out).replace(destino)
                mx.clear_cache()
        finally:
            CURRENTLY_GENERATING = False
            CURRENT_TEXT = ""

    return destino


# As respostas fixas da ligação. A pauta muda com a onda: o app manda os textos dela por
# POST /prewarm quando abre a aba de voz.
PREWARM_TEXTS = [
    "Perfeito, ponto validado! Indo para o próximo item da pauta.",
    "Anotei o ajuste solicitado nesse ponto. Vamos para o próximo item.",
    "Não entendi bem. Você aprova esse ponto, quer ajustar alguma coisa, ou quer que eu detalhe?",
]
PREWARM_LOCK = threading.Lock()
PREWARM_FILA = []


def prewarm_textos(textos):
    """Gera em segundo plano o que ainda não está no cache, um texto por vez."""
    global PREWARM_TEXTS
    novos = [t.strip()[:TEXTO_MAXIMO] for t in textos if isinstance(t, str) and t.strip()][:PREWARM_MAXIMO]
    with PREWARM_LOCK:
        PREWARM_TEXTS = list(dict.fromkeys(novos + PREWARM_TEXTS))[:PREWARM_MAXIMO]
        ja_rodando = bool(PREWARM_FILA)
        PREWARM_FILA.extend(t for t in novos if not get_cached_wav(t).exists())
    if ja_rodando:
        return

    def trabalhar():
        while True:
            with PREWARM_LOCK:
                if not PREWARM_FILA:
                    return
                texto = PREWARM_FILA.pop(0)
            try:
                synthesize_to_cache(texto)
            except Exception as e:  # um texto ruim não para a fila
                print(f"[VoxCPM2 Prewarm Erro] {e}", flush=True)

    threading.Thread(target=trabalhar, daemon=True).start()


def background_prewarm():
    try:
        with MODEL_LOCK:
            ensure_model_loaded()
        for idx, txt in enumerate(PREWARM_TEXTS):
            destino = get_cached_wav(txt)
            if not destino.exists():
                t0 = time.time()
                print(f"[VoxCPM2 Prewarm] Gerando item {idx + 1}/{len(PREWARM_TEXTS)}...", flush=True)
                synthesize_to_cache(txt)
                print(f"[VoxCPM2 Prewarm] Item {idx + 1} pronto em {time.time() - t0:.1f}s!", flush=True)
        print("[VoxCPM2 Prewarm] Respostas fixas da ligação em cache.", flush=True)
    except Exception as e:
        print(f"[VoxCPM2 Prewarm Erro] {e}", flush=True)


class TTSRequestHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def _send_cors(self):
        origem = self.headers.get("Origin")
        if origem and origem_permitida(origem):
            self.send_header("Access-Control-Allow-Origin", origem)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _origem_recusada(self):
        if host_permitido(self.headers.get("Host")) and origem_permitida(self.headers.get("Origin")):
            return False
        self.send_response(403)
        self.end_headers()
        return True

    def _ler_json(self):
        tipo = (self.headers.get("Content-Type") or "").split(";")[0].strip().lower()
        if tipo != "application/json":
            return None
        tamanho = int(self.headers.get("Content-Length", "0") or 0)
        if tamanho <= 0 or tamanho > 256 * 1024:
            return None
        try:
            return json.loads(self.rfile.read(tamanho).decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            return None

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors()
        self.end_headers()

    def do_GET(self):
        if self._origem_recusada():
            return
        if self.path == "/status":
            cached_count = sum(1 for t in PREWARM_TEXTS if get_cached_wav(t).exists())
            payload = {
                "ready": MODEL_READY,
                "generating": CURRENTLY_GENERATING,
                "current_text": CURRENT_TEXT,
                "model": VOXCPM2_MODEL_ID,
                "voice_name": "Narradora (voz de referência)",
                "voice_ref": REF_WAV,
                "sample_rate": 48000,
                "cached_count": cached_count,
                "total_agenda": len(PREWARM_TEXTS),
            }
            data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self._send_cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        if self.path == "/ref-audio":
            wav_bytes = Path(REF_WAV).read_bytes()
            self.send_response(200)
            self._send_cors()
            self.send_header("Content-Type", "audio/wav")
            self.send_header("Content-Length", str(len(wav_bytes)))
            self.end_headers()
            self.wfile.write(wav_bytes)
            return

        self.send_response(404)
        self._send_cors()
        self.end_headers()

    def do_POST(self):
        if self._origem_recusada():
            return
        if self.path == "/prewarm":
            body = self._ler_json()
            textos = body.get("texts") if isinstance(body, dict) else None
            if not isinstance(textos, list):
                self.send_response(400)
                self._send_cors()
                self.end_headers()
                return
            prewarm_textos(textos)
            self.send_response(202)
            self._send_cors()
            self.end_headers()
            return

        if self.path == "/tts":
            body = self._ler_json()
            text = (body.get("text") or "").strip() if isinstance(body, dict) else ""
            if not text or len(text) > TEXTO_MAXIMO:
                self.send_response(400)
                self._send_cors()
                self.end_headers()
                return

            try:
                wav_path = synthesize_to_cache(text)
                wav_bytes = wav_path.read_bytes()
                self.send_response(200)
                self._send_cors()
                self.send_header("Content-Type", "audio/wav")
                self.send_header("Content-Length", str(len(wav_bytes)))
                self.send_header("X-Voice-Engine", "VoxCPM2-8bit-Narradora")
                self.end_headers()
                self.wfile.write(wav_bytes)
            except Exception as e:
                err = json.dumps({"error": str(e)}).encode("utf-8")
                self.send_response(500)
                self._send_cors()
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(err)
            return

        self.send_response(404)
        self._send_cors()
        self.end_headers()


if __name__ == "__main__":
    threading.Thread(target=background_prewarm, daemon=True).start()
    server = ThreadingHTTPServer(("127.0.0.1", PORT), TTSRequestHandler)
    print(f"[VoxCPM2 Server] Rodando em http://127.0.0.1:{PORT} (Voz: {REF_WAV})", flush=True)
    server.serve_forever()
