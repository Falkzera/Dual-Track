// As regras do Sequenciador de Ondas (Paulo Caroli), iguais às do Rust (rules.rs), para o
// modo navegador. Antes esta cópia aceitava 4 funcionalidades por onda (o Rust aceita 3),
// usava teto de esforço 10 (o Rust usa 5) e nunca dizia qual regra caiu: a mesma onda
// passava no navegador e reprovava no app.

import type { WaveFeature } from "../types";

export interface WaveValidationOutput {
  is_valid: boolean;
  feature_count: number;
  red_count: number;
  total_effort: number;
  total_business_value: number;
  total_ux_value: number;
  rule_max_3_features: boolean;
  rule_max_1_red: boolean;
  rule_max_effort_5: boolean;
  rule_positive_value: boolean;
  rule_traceability_linked: boolean;
  violations: string[];
}

export const ESFORCO_MAXIMO_PADRAO = 5;

export function validarOndaLocal(features: WaveFeature[], maxEffort = ESFORCO_MAXIMO_PADRAO): WaveValidationOutput {
  const feature_count = features.length;
  const red_count = features.filter((f) => f.confidence === "RED").length;
  const total_effort = features.reduce((soma, f) => soma + f.effort, 0);
  const total_business_value = features.reduce((soma, f) => soma + f.businessValue, 0);
  const total_ux_value = features.reduce((soma, f) => soma + f.uxValue, 0);

  const rule_max_3_features = feature_count <= 3;
  const rule_max_1_red = red_count <= 1;
  const rule_max_effort_5 = total_effort <= maxEffort;
  const rule_positive_value = feature_count === 0 || (total_business_value > 0 && total_ux_value > 0);
  const rule_traceability_linked = features.every((f) => f.opportunityNodeId?.trim().length > 0);

  const violations: string[] = [];
  if (!rule_max_3_features)
    violations.push(`Regra 1 violada: N(O_i) = ${feature_count} (máximo permitido é 3 funcionalidades por onda).`);
  if (!rule_max_1_red)
    violations.push(`Regra 2 violada: N_vermelho(O_i) = ${red_count} (máximo 1 funcionalidade de alto risco por onda).`);
  if (!rule_max_effort_5)
    violations.push(`Regra 3 violada: Soma de esforço = ${total_effort} (limite máximo por onda é ${maxEffort}).`);
  if (!rule_positive_value)
    violations.push("Regra 4 violada: Toda onda deve entregar valor de negócio > 0 e valor de UX > 0.");
  if (!rule_traceability_linked)
    violations.push("Bloqueio de Rastreabilidade: Funcionalidade sem vínculo com uma Oportunidade da Árvore.");

  return {
    is_valid: violations.length === 0,
    feature_count,
    red_count,
    total_effort,
    total_business_value,
    total_ux_value,
    rule_max_3_features,
    rule_max_1_red,
    rule_max_effort_5,
    rule_positive_value,
    rule_traceability_linked,
    violations,
  };
}
