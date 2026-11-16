# 02. Personas Comportamentais (Alan Cooper) & Job Stories

## Persona 1: Falcão — Engenheiro & Arquiteto IA-First
- **Comportamento Observado:** Opera múltiplos CLIs de IA localmente (`gemini`, `claude`, `codex`), organiza conhecimento em arquivos locais estilo Obsidian e exige rigor metodológico (Engenharia de Requisitos, Lean Inception e TDD).
- **Dor Central:** Perder a visão do todo (ondas, histórias, tasks e impacto nas pastas do projeto) ao ficar preso apenas em uma tela preta de terminal.
- **Citação Representativa:** *"Quero digitar meu prompt como em um terminal Ghost, mas ter os botões para ver a engenharia de requisitos, as ondas e o Kanban com o agente puxando o card e eu conseguindo entrar nele até o nível da pasta do projeto."*

## Job Stories (JTBD)
1. **JS-01 (Terminal Orquestrado):**
   - **Quando** estou no terminal local prestes a pedir uma feature para o CLI da LLM,
   - **Quero** que o aplicativo injete automaticamente a Visão, a Persona, os cenários Gherkin e as travas do *"Não Faz"*,
   - **Para** garantir que o agente construa exatamente o escopo validado sem alucinar.
2. **JS-02 (Kanban Vivo & Drill-Down):**
   - **Quando** um ou mais agentes estão executando uma Onda de desenvolvimento,
   - **Quero** ver visualmente o agente puxando e movendo o produto no Kanban e clicar no card para descer de Feature $\rightarrow$ História $\rightarrow$ Tasks $\rightarrow$ Pastas locais e Git Diff,
   - **Para** auditar e validar o trabalho sem perder rastreabilidade.
