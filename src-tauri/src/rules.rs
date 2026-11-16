use crate::models::{
    GuardrailCheckResult, InterviewBiasLintResult, WaveFeatureInput, WaveValidationResult,
};

/// Valida as 4 regras matemáticas do Sequenciador de Ondas (Paulo Caroli)
/// + a Regra de Ouro de Rastreabilidade (Teresa Torres).
pub fn validate_wave(features: &[WaveFeatureInput], max_effort: u32) -> WaveValidationResult {
    let feature_count = features.len();
    let red_count = features
        .iter()
        .filter(|f| f.confidence.eq_ignore_ascii_case("RED"))
        .count();
    let total_effort: u32 = features.iter().map(|f| f.effort).sum();
    let total_business_value: u32 = features.iter().map(|f| f.business_value).sum();
    let total_ux_value: u32 = features.iter().map(|f| f.ux_value).sum();

    let rule_max_3_features = feature_count <= 3;
    let rule_max_1_red = red_count <= 1;
    let rule_max_effort_5 = total_effort <= max_effort;
    let rule_positive_value =
        feature_count == 0 || (total_business_value > 0 && total_ux_value > 0);
    let rule_traceability_linked = features.iter().all(|f| {
        f.opportunity_node_id
            .as_ref()
            .map(|id| !id.trim().is_empty())
            .unwrap_or(false)
    });

    let mut violations = Vec::new();
    if !rule_max_3_features {
        violations.push(format!(
            "Regra 1 violada: N(O_i) = {} (máximo permitido é 3 funcionalidades por onda).",
            feature_count
        ));
    }
    if !rule_max_1_red {
        violations.push(format!(
            "Regra 2 violada: N_vermelho(O_i) = {} (máximo 1 funcionalidade de alto risco por onda).",
            red_count
        ));
    }
    if !rule_max_effort_5 {
        violations.push(format!(
            "Regra 3 violada: Soma de esforço = {} (limite máximo por onda é {}).",
            total_effort, max_effort
        ));
    }
    if !rule_positive_value {
        violations.push(
            "Regra 4 violada: Toda onda deve entregar valor de negócio > 0 e valor de UX > 0."
                .to_string(),
        );
    }
    if !rule_traceability_linked {
        violations.push(
            "Bloqueio de Rastreabilidade: Funcionalidade sem vínculo com uma Oportunidade da Árvore."
                .to_string(),
        );
    }

    let is_valid = rule_max_3_features
        && rule_max_1_red
        && rule_max_effort_5
        && rule_positive_value
        && rule_traceability_linked;

    WaveValidationResult {
        is_valid,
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
    }
}

/// Linter de Vieses de Entrevista (Continuous Discovery - Teresa Torres).
/// Alerta sobre perguntas hipotéticas/futuras ou indutivas.
pub fn lint_interview_question(question: &str) -> InterviewBiasLintResult {
    let lower = question.to_lowercase();
    let triggers = [
        "você usaria",
        "voce usaria",
        "você compraria",
        "voce compraria",
        "você gostaria",
        "voce gostaria",
        "acha que seria bom",
        "no futuro",
        "se existisse um app",
        "quanto você pagaria",
    ];

    let detected: Vec<String> = triggers
        .iter()
        .filter(|t| lower.contains(**t))
        .map(|t| t.to_string())
        .collect();

    if detected.is_empty() {
        InterviewBiasLintResult {
            has_bias: false,
            detected_triggers: vec![],
            warning_message: None,
            suggested_rewrite: None,
        }
    } else {
        InterviewBiasLintResult {
            has_bias: true,
            detected_triggers: detected,
            warning_message: Some(
                "Viés detectado: perguntas sobre o futuro ou opiniões hipotéticas geram falsos positivos."
                    .to_string(),
            ),
            suggested_rewrite: Some(
                "Conte sobre a última vez em que você passou por essa situação: o que aconteceu e como tentou resolver?"
                    .to_string(),
            ),
        }
    }
}

/// Separa o texto da regra dos termos que ela barra sozinha, escritos no fim como
/// `[bloqueia: termo1, termo2]`. Sem esse sufixo a regra só entra no contexto do agente
/// (a não ser que caia numa das famílias conhecidas abaixo). Antes, uma regra nova
/// digitada na tela aparecia como "Bloqueio Ativo" mas nunca barrava nada.
pub fn termos_que_a_regra_bloqueia(regra: &str) -> (String, Vec<String>) {
    // `to_ascii_lowercase` mantém as posições em bytes iguais às do texto original.
    let baixo = regra.to_ascii_lowercase();
    if let Some(inicio) = baixo.find("[bloqueia:") {
        if let Some(fim_rel) = baixo[inicio..].find(']') {
            let dentro = &regra[inicio + "[bloqueia:".len()..inicio + fim_rel];
            let termos = dentro
                .split(',')
                .map(|t| t.trim().to_lowercase())
                .filter(|t| !t.is_empty())
                .collect();
            let texto = format!("{}{}", &regra[..inicio], &regra[inicio + fim_rel + 1..]);
            return (texto.trim().to_string(), termos);
        }
    }
    (regra.trim().to_string(), Vec::new())
}

/// Compila o pacote <project_context> (Discovery-as-Code) e verifica se o comando/prompt
/// viola alguma restrição negativa da lista "Não Faz" da Lean Inception.
pub fn compile_context_and_check_guardrails(
    prompt_or_cmd: &str,
    product_vision: &str,
    persona_name: &str,
    opportunity_title: &str,
    does_not_list: &[String],
    active_gherkin: &str,
) -> GuardrailCheckResult {
    let guardrails_xml = does_not_list
        .iter()
        .map(|r| format!("    - PROIBIDO: {}", termos_que_a_regra_bloqueia(r).0))
        .collect::<Vec<_>>()
        .join("\n");

    let compiled_context_xml = format!(
        "<project_context>\n  <product_vision>{}</product_vision>\n  <strict_negative_scope_guardrails>\n{}\n  </strict_negative_scope_guardrails>\n  <traceability_lineage>\n    <persona name=\"{}\" />\n    <opportunity>{}</opportunity>\n  </traceability_lineage>\n  <executable_specification_gherkin>\n    {}\n  </executable_specification_gherkin>\n</project_context>",
        product_vision, guardrails_xml, persona_name, opportunity_title, active_gherkin
    );

    let lower_prompt = prompt_or_cmd.to_lowercase();
    let mut violated_rule = None;

    for rule in does_not_list {
        let (_, termos) = termos_que_a_regra_bloqueia(rule);
        if termos.iter().any(|t| lower_prompt.contains(t.as_str())) {
            violated_rule = Some(rule.clone());
            break;
        }
        let lower_rule = rule.to_lowercase();
        if (lower_rule.contains("pagamento") || lower_rule.contains("nota fiscal"))
            && (lower_prompt.contains("pagamento")
                || lower_prompt.contains("stripe")
                || lower_prompt.contains("checkout")
                || lower_prompt.contains("faturamento")
                || lower_prompt.contains("nota fiscal"))
        {
            violated_rule = Some(rule.clone());
            break;
        }
        if lower_rule.contains("gabarito oficial")
            && (lower_prompt.contains("alterar gabarito")
                || lower_prompt.contains("mudar gabarito")
                || lower_prompt.contains("sobrescrever gabarito"))
        {
            violated_rule = Some(rule.clone());
            break;
        }
        if (lower_rule.contains("não toca a api") || lower_rule.contains("banco nem o schema"))
            && (lower_prompt.contains("migration")
                || lower_prompt.contains("alter table")
                || lower_prompt.contains("apps/api")
                || lower_prompt.contains("packages/schema"))
        {
            violated_rule = Some(rule.clone());
            break;
        }
        if lower_rule.contains("sem vermelho") && lower_prompt.contains("vermelho") {
            violated_rule = Some(rule.clone());
            break;
        }
    }

    GuardrailCheckResult {
        blocked: violated_rule.is_some(),
        violated_rule,
        compiled_context_xml,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_wave_sequencer_valid_mvp_slice() {
        let features = vec![
            WaveFeatureInput {
                id: "F01".into(),
                title: "Filtro OAB + Questões Erradas".into(),
                effort: 2,
                business_value: 3,
                ux_value: 3,
                confidence: "GREEN".into(),
                opportunity_node_id: Some("OPP-01".into()),
            },
            WaveFeatureInput {
                id: "F02".into(),
                title: "Comentários IA por Alternativa".into(),
                effort: 3,
                business_value: 3,
                ux_value: 3,
                confidence: "YELLOW".into(),
                opportunity_node_id: Some("OPP-02".into()),
            },
        ];

        let res = validate_wave(&features, 5);
        assert!(res.is_valid);
        assert_eq!(res.total_effort, 5);
        assert!(res.violations.is_empty());
    }

    #[test]
    fn test_wave_sequencer_detects_caroli_violations() {
        let features = vec![
            WaveFeatureInput {
                id: "F1".into(),
                title: "A".into(),
                effort: 3,
                business_value: 2,
                ux_value: 2,
                confidence: "RED".into(),
                opportunity_node_id: Some("OPP-1".into()),
            },
            WaveFeatureInput {
                id: "F2".into(),
                title: "B".into(),
                effort: 3,
                business_value: 2,
                ux_value: 2,
                confidence: "RED".into(),
                opportunity_node_id: None, // Sem oportunidade vinculada!
            },
        ];

        let res = validate_wave(&features, 5);
        assert!(!res.is_valid);
        assert!(!res.rule_max_1_red);
        assert!(!res.rule_max_effort_5);
        assert!(!res.rule_traceability_linked);
    }

    #[test]
    fn test_interview_bias_linter() {
        let biased = lint_interview_question("Você usaria um aplicativo que comenta questões?");
        assert!(biased.has_bias);
        assert!(biased.suggested_rewrite.is_some());

        let unbiased = lint_interview_question(
            "Conte a última vez que você errou uma questão na prova da OAB e não entendeu o motivo.",
        );
        assert!(!unbiased.has_bias);
    }

    #[test]
    fn test_guardrail_blocks_forbidden_payment_scope() {
        let does_not = vec![
            "Não processa pagamentos nem emite NF no MVP".to_string(),
            "Não altera gabarito oficial da banca".to_string(),
        ];
        let check = compile_context_and_check_guardrails(
            "claude 'Criar tabela de pagamento Stripe e checkout'",
            "Visão Falcão Questões",
            "Lucas Concurseiro",
            "Reduzir tempo pós-erro",
            &does_not,
            "Dado que Lucas respondeu a questão...",
        );
        assert!(check.blocked);
        assert!(check.compiled_context_xml.contains("<project_context>"));
    }

    #[test]
    fn regra_nova_com_termos_explicitos_bloqueia_e_sem_eles_so_vai_para_o_contexto() {
        let regras = vec![
            "Não usa biblioteca de animação externa [bloqueia: framer-motion, gsap]".to_string(),
            "Não muda o tom de voz da marca".to_string(),
        ];
        let barrado = compile_context_and_check_guardrails("pnpm add gsap", "", "", "", &regras, "");
        assert!(barrado.blocked);
        assert_eq!(barrado.violated_rule.as_deref(), Some(regras[0].as_str()));
        assert!(barrado.compiled_context_xml.contains("PROIBIDO: Não usa biblioteca de animação externa\n"));
        assert!(!barrado.compiled_context_xml.contains("[bloqueia"));

        let livre = compile_context_and_check_guardrails("git log --oneline", "", "", "", &regras, "");
        assert!(!livre.blocked);
        assert_eq!(termos_que_a_regra_bloqueia(&regras[1]).1.len(), 0);
    }
}
