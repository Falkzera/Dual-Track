import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from tts_texto import extenso, host_permitido, origem_permitida, preparar_texto_para_locucao  # noqa: E402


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


if __name__ == "__main__":
    unittest.main()
