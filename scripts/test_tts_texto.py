import os
import sys
import unittest
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from tts_texto import arquivos_da_voz, caminho_da_voz, extenso, host_permitido, origem_permitida, preparar_texto_para_locucao  # noqa: E402


class TestTextoDaNarradora(unittest.TestCase):
    def test_historia_de_qualquer_onda_e_lida_como_numero(self):
        # Antes só 30.1 a 30.4 e C85 a C89 estavam na lista; a onda 31 virava "trinta e um.dois".
        self.assertEqual(
            preparar_texto_para_locucao("História 31.2, cartão C93, oportunidade O4"),
            "História trinta e um ponto dois, cartão cê noventa e três, oportunidade ó quatro",
        )

    def test_unidades(self):
        self.assertEqual(preparar_texto_para_locucao("8s"), "oito segundos")
        self.assertEqual(preparar_texto_para_locucao("70%"), "setenta por cento")
        self.assertEqual(preparar_texto_para_locucao("15KB"), "quinze kilobytes")
        self.assertEqual(preparar_texto_para_locucao("45fps"), "quarenta e cinco quadros por segundo")
        self.assertEqual(preparar_texto_para_locucao("RNF-30c"), "érre êne éfe trinta c")

    def test_extenso(self):
        self.assertEqual(extenso(1500), "mil e quinhentos")
        self.assertEqual(extenso(1234), "mil duzentos e trinta e quatro")
        self.assertEqual(extenso(100), "cem")


class TestOrigem(unittest.TestCase):
    def test_so_o_app_pede_fala(self):
        self.assertTrue(origem_permitida(None))
        self.assertTrue(origem_permitida("tauri://localhost"))
        self.assertTrue(origem_permitida("http://localhost:1420"))
        self.assertFalse(origem_permitida("https://site-qualquer.com"))
        self.assertFalse(origem_permitida("null"))

    def test_host_de_outro_dominio_e_recusado(self):
        self.assertTrue(host_permitido("127.0.0.1:5219"))
        self.assertTrue(host_permitido("localhost:5219"))
        self.assertFalse(host_permitido("ataque.exemplo.com:5219"))
        self.assertFalse(host_permitido(None))



class TestVozDeReferencia(unittest.TestCase):
    # A voz de referência ficava num caminho fixo da máquina de quem escreveu o servidor,
    # e o servidor quebrava ao subir em qualquer outra máquina.
    def test_a_variavel_de_ambiente_escolhe_a_voz(self):
        self.assertEqual(
            caminho_da_voz({"DUAL_TRACK_VOZ": "/vozes/minha"}, "/home/ana"),
            Path("/vozes/minha"),
        )

    def test_sem_variavel_a_voz_fica_na_pasta_de_configuracao(self):
        self.assertEqual(caminho_da_voz({}, "/home/ana"), Path("/home/ana/.config/dual-track/voz/narradora"))
        self.assertEqual(caminho_da_voz({"DUAL_TRACK_VOZ": "  "}, "/home/ana"), Path("/home/ana/.config/dual-track/voz/narradora"))

    def test_o_caminho_vale_com_ou_sem_extensao_e_com_til(self):
        self.assertEqual(caminho_da_voz({"DUAL_TRACK_VOZ": "/vozes/minha.wav"}, "/home/ana"), Path("/vozes/minha"))
        self.assertEqual(caminho_da_voz({"DUAL_TRACK_VOZ": "~/vozes/minha.txt"}, "/home/ana"), Path("/home/ana/vozes/minha"))
        self.assertEqual(caminho_da_voz({"DUAL_TRACK_VOZ": "/vozes/minha.WAV"}, "/home/ana"), Path("/vozes/minha"))

    def test_o_ponto_no_nome_da_voz_fica_no_nome(self):
        # Com with_suffix, "ana.silva" virava "ana.wav", e o servidor procurava o arquivo errado.
        self.assertEqual(
            arquivos_da_voz(caminho_da_voz({"DUAL_TRACK_VOZ": "/vozes/ana.silva"}, "/home/ana")),
            (Path("/vozes/ana.silva.wav"), Path("/vozes/ana.silva.txt")),
        )
        self.assertEqual(
            arquivos_da_voz(Path("/vozes/voz-1.2")),
            (Path("/vozes/voz-1.2.wav"), Path("/vozes/voz-1.2.txt")),
        )


if __name__ == "__main__":
    unittest.main()
