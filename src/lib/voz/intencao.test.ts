import { describe, expect, it } from "vitest";
import { classificarResposta } from "./intencao";

describe("a intenção da resposta na ligação", () => {
  it.each([
    "Aprovado, está ótimo! Pode avançar para o próximo.",
    "Não tenho nenhum ajuste, aprovado",
    "Não precisa mudar nada",
    "sem mudanças",
    "Está tudo certo, não muda nada",
    "aprovado o cenário",
    "Validado",
    "sim",
  ])("dado '%s', então aprova", (fala) => {
    expect(classificarResposta(fala)).toBe("aprovar");
  });

  it.each([
    "Ajustar: mudar tempo de sossego para 6s",
    "não precisa mudar a cor, mas troca o tempo",
    "pode ir, mas tira o som",
    "está errado o tempo do sossego",
    "Não.",
    "faltou o caso do iPhone",
  ])("dado '%s', então pede ajuste", (fala) => {
    expect(classificarResposta(fala)).toBe("ajustar");
  });

  it.each([
    "Me explica os cenários Gherkin desse ponto",
    "lê os cenários",
    "não entendi",
    "repete, por favor",
  ])("dado '%s', então pede detalhe", (fala) => {
    expect(classificarResposta(fala)).toBe("detalhar");
  });

  it.each(["", "hum", "é...", "ruído do ar-condicionado"])(
    "dado '%s', então não aprova sozinho e pede para repetir",
    (fala) => {
      expect(classificarResposta(fala)).toBe("incerta");
    },
  );
});
