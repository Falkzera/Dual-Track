> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.1 · **Data:** 07/12/2026 · **Origem:** o cartão C02, o README (Terminal e Limites do agente) e o código na `main` (e301239)

# Diagrama de casos de uso · Conversar com o agente

A gaveta de baixo: o terminal integrado em que o dono conversa com o agente, a leitura rápida que só lê, e os limites que valem para o agente.

```mermaid
flowchart LR
  dono["«ator»<br/>Dono do projeto"]
  agente["«ator»<br/>Agente de IA"]
  claude["«ator»<br/>Claude Code"]
  subgraph sistema["Dual-Track · Conversar com o agente"]
    uc16(["UC16 Conversar com o agente no terminal"])
    uc17(["UC17 Rodar uma leitura rápida"])
    uc18(["UC18 Manter os limites do agente"])
  end
  dono --- uc16
  dono --- uc17
  dono --- uc18
  uc16 --- agente
  claude -->|"é um"| agente
```

| ID | Caso de uso | Ator | Prioridade | Documento |
|---|---|---|---|---|
| UC16 | Conversar com o agente no terminal | Dono do projeto, Agente de IA | Essencial | [UC16](UC16-conversar-com-o-agente-no-terminal.md) |
| UC17 | Rodar uma leitura rápida | Dono do projeto | Importante | [UC17](UC17-rodar-uma-leitura-rapida.md) |
| UC18 | Manter os limites do agente | Dono do projeto | Importante | [UC18](UC18-manter-os-limites-do-agente.md) |

## Pontos a validar

- O Agente de IA é o Claude Code, o Codex ou o Antigravity CLI. O Claude Code é um Agente de IA e faz mais (grava as sessões que o UC12 lê), por isso a generalização sai dele.
- Os limites (UC18) alimentam o contexto do UC16 e o bloqueio do UC17 como dado, e não como include ou extend: nenhum dos dois roda o UC18.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.1 | 07/12/2026 | Revisão do agente revisor, aprovado sem ajustes |
