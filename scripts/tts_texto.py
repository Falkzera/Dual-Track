"""
O texto que a narradora fala, quem pode pedir fala ao servidor de voz e onde está a voz de referência.
Fica separado do servidor (que carrega o modelo) para ser testado sem MLX:
    python3 scripts/test_tts_texto.py
"""

import re
from pathlib import Path

UNID = [
    "zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove",
    "dez", "onze", "doze", "treze", "catorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove",
]
DEZENA = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"]
CENTENA = [
    "", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos",
    "seiscentos", "setecentos", "oitocentos", "novecentos",
]


def extenso(n: int) -> str:
    if n < 0:
        return "menos " + extenso(-n)
    if n < 20:
        return UNID[n]
    if n < 100:
        return DEZENA[n // 10] + ("" if n % 10 == 0 else " e " + UNID[n % 10])
    if n < 1000:
        return "cem" if n == 100 else CENTENA[n // 100] + ("" if n % 100 == 0 else " e " + extenso(n % 100))
    if n < 10000:
        mil, r = ("mil" if n < 2000 else extenso(n // 1000) + " mil"), n % 1000
        return mil if r == 0 else mil + (" e " if r < 100 or r % 100 == 0 else " ") + extenso(r)
    return str(n)


# Palavras que a voz lê melhor escritas como se falam.
PRONUNCIA = {
    "GUARDRAILS": "guard-rêils",
    "WebGL": "uéb gê éle",
    "PWA": "pê dábbliu á",
    "Job Story": "djób istóri",
    "Job": "djób",
    "Gherkin": "guérkin",
    "MuroDeChamas": "Muro de Chamas",
    "useContagem": "use Contagem",
    "docs/00-produto.md": "documento de produto",
    "docs/02-mapa-de-historias.md": "mapa de histórias",
    "/conta/preferencias": "conta preferências",
    ">=": "maior ou igual a",
}


def preparar_texto_para_locucao(texto: str) -> str:
    """
    Adapta códigos e números para a fala em português: o número da história (31.2), o
    cartão (C93), a oportunidade (O3), o requisito não funcional (RNF-30a), porcentagem,
    segundos, kilobytes e quadros por segundo. Antes isso era uma lista fixa da Onda 30.
    """
    t = texto.strip()
    for escrito, falado in PRONUNCIA.items():
        t = t.replace(escrito, falado)

    t = re.sub(r"\b(\d{1,3})\.(\d{1,3})\b", lambda m: f"{extenso(int(m.group(1)))} ponto {extenso(int(m.group(2)))}", t)
    t = re.sub(r"\bRNF-(\d{1,3})([a-z])?\b", lambda m: f"érre êne éfe {extenso(int(m.group(1)))}" + (f" {m.group(2)}" if m.group(2) else ""), t)
    t = re.sub(r"\bJOB-(\d{1,3})\b", lambda m: f"djób {extenso(int(m.group(1)))}", t)
    t = re.sub(r"\bC(\d{1,3})\b", lambda m: f"cê {extenso(int(m.group(1)))}", t)
    t = re.sub(r"\bO(\d{1,2})\b", lambda m: f"ó {extenso(int(m.group(1)))}", t)
    t = re.sub(r"\b(\d{1,3})%", lambda m: f"{extenso(int(m.group(1)))} por cento", t)
    t = re.sub(r"\b(\d{1,4})\s?KB\b", lambda m: f"{extenso(int(m.group(1)))} kilobytes", t)
    t = re.sub(r"\b(\d{1,3})\s?fps\b", lambda m: f"{extenso(int(m.group(1)))} quadros por segundo", t)
    t = re.sub(r"\b(\d{1,4})s\b", lambda m: f"{extenso(int(m.group(1)))} segundos", t)
    t = re.sub(r"\b(\d{1,4})\b", lambda m: extenso(int(m.group(1))), t)
    return " ".join(t.split())


# Só o próprio app (Tauri ou o Vite do modo dev) pode pedir fala. Antes o servidor
# respondia a qualquer origem: qualquer página aberta no navegador podia gastar a GPU
# gerando voz e baixar a amostra de referência da voz clonada.
ORIGENS_PERMITIDAS = {
    "http://localhost:1420",
    "http://127.0.0.1:1420",
    "tauri://localhost",
    "http://tauri.localhost",
    "https://tauri.localhost",
}


def origem_permitida(origem):
    """Sem cabeçalho Origin (curl, o próprio Python) é chamada local e passa."""
    return origem is None or origem in ORIGENS_PERMITIDAS


HOSTS_PERMITIDOS = {"127.0.0.1:5219", "localhost:5219"}


def host_permitido(host):
    """
    O Host precisa ser o do próprio servidor. Uma página que troca o DNS do domínio dela
    para 127.0.0.1 (DNS rebinding) faz pedidos "da mesma origem", sem cabeçalho Origin,
    mas com o Host do domínio dela.
    """
    return host is not None and host.strip().lower() in HOSTS_PERMITIDOS


def caminho_da_voz(ambiente, home: str) -> Path:
    """A voz de referência, sem extensão: o servidor lê `<caminho>.wav` e `<caminho>.txt` (a fala do áudio).

    Vem de DUAL_TRACK_VOZ ou, sem ela, de ~/.config/dual-track/voz/narradora. Nunca de um caminho fixo,
    porque a voz é de quem usa o app e não entra no repositório.
    """
    escolhida = (ambiente.get("DUAL_TRACK_VOZ") or "").strip()
    if not escolhida:
        return Path(home) / ".config" / "dual-track" / "voz" / "narradora"
    if escolhida == "~" or escolhida.startswith("~/"):
        escolhida = home + escolhida[1:]
    caminho = Path(escolhida)
    return caminho.with_suffix("") if caminho.suffix.lower() in (".wav", ".txt") else caminho


def arquivos_da_voz(caminho: Path):
    """O áudio e a fala da voz de referência. O ponto do nome fica no nome ("ana.silva" vira "ana.silva.wav")."""
    return caminho.with_name(caminho.name + ".wav"), caminho.with_name(caminho.name + ".txt")
