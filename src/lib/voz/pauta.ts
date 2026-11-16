// Monta a pauta da ligação de validação a partir das histórias que o painel está lendo
// (o mapa e o diário da onda ativa), em vez de um roteiro fixo da Onda 30.

export interface VoiceValidationItem {
  id: string;
  category: "JOB_STORY" | "GUARDRAILS" | "STORY_MAP";
  categoryLabel: string;
  code: string;
  title: string;
  spokenScript: string;
  gherkinDetailScript: string;
  summaryPoints: string[];
  status: "PENDING" | "VALIDATED" | "NEEDS_CHANGE";
  userVoiceNote?: string;
}

export interface CenarioParaPauta {
  given: string;
  when: string;
  then: string;
  status: string;
}

export interface HistoriaParaPauta {
  code: string;
  title: string;
  gherkinScenarios: CenarioParaPauta[];
}

const ORDINAIS = [
  "Primeiro",
  "Segundo",
  "Terceiro",
  "Quarto",
  "Quinto",
  "Sexto",
  "Sétimo",
  "Oitavo",
  "Nono",
  "Décimo",
];

function ordinal(indice: number): string {
  return ORDINAIS[indice] ? `${ORDINAIS[indice]} ponto` : `Ponto ${indice + 1}`;
}

function frase(texto: string): string {
  const limpo = texto.replace(/\s+/g, " ").trim().replace(/[.;,]+$/, "");
  return limpo ? `${limpo}.` : "";
}

export function cenarioFalado(cenario: CenarioParaPauta): string {
  const partes = [
    cenario.given && `Dado ${cenario.given}`,
    cenario.when && `quando ${cenario.when}`,
    cenario.then && `então ${cenario.then}`,
  ].filter(Boolean);
  return frase(partes.join(", "));
}

function codigoCurto(code: string): string {
  return code.split(" ")[0];
}

export function montarPautaDaOnda(
  historias: HistoriaParaPauta[],
  limites: string[],
  rotuloDaOnda: string,
): VoiceValidationItem[] {
  const pauta: VoiceValidationItem[] = [];

  if (limites.length > 0) {
    const resumo = limites.slice(0, 4).map(frase).join(" ");
    pauta.push({
      id: "v-limites",
      category: "GUARDRAILS",
      categoryLabel: "É / Não é / Faz / Não faz",
      code: "LIMITES",
      title: `O que a ${rotuloDaOnda} não faz`,
      spokenScript: `${ordinal(0)}, os limites da ${rotuloDaOnda}. ${resumo} Você aprova esses limites?`,
      gherkinDetailScript: limites.map(frase).join(" "),
      summaryPoints: limites.slice(0, 3),
      status: "PENDING",
    });
  }

  for (const historia of historias) {
    const indice = pauta.length;
    const total = historia.gherkinScenarios.length;
    const semTeste = historia.gherkinScenarios.filter((c) => c.status === "MANUAL").length;
    const avisoSemTeste =
      semTeste > 0
        ? ` ${semTeste} ${semTeste === 1 ? "deles depende" : "deles dependem"} de conferência na mão, sem teste automático.`
        : "";
    const primeiros = historia.gherkinScenarios.slice(0, 3);
    pauta.push({
      id: `v-${codigoCurto(historia.code)}`,
      category: "STORY_MAP",
      categoryLabel: `Story Map · ${codigoCurto(historia.code)}`,
      code: historia.code,
      title: historia.title,
      spokenScript: `${ordinal(indice)}, história ${historia.code}: ${frase(historia.title)} São ${total} ${total === 1 ? "cenário" : "cenários"}.${avisoSemTeste} Está aprovada, ou quer que eu leia os cenários?`,
      gherkinDetailScript:
        primeiros.length > 0
          ? `Os cenários principais: ${primeiros.map(cenarioFalado).join(" ")}`
          : "Essa história ainda não tem cenários escritos no mapa.",
      summaryPoints: primeiros.map((c) => cenarioFalado(c)),
      status: "PENDING",
    });
  }

  return pauta;
}

export function chaveDaPauta(pauta: VoiceValidationItem[]): string {
  return pauta.map((item) => `${item.id}:${item.spokenScript}`).join("|");
}
