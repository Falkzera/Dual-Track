> **Estado:** em validação, revisado pelo agente revisor em 07/12/2026 · **Versão:** 0.1 · **Data:** 07/12/2026 · **Origem:** a atividade Orquestrar as sessões do story map (C13, C14, C25, C26), o README e o código na `main` (e301239)

# Diagrama de casos de uso · Orquestrar as sessões

Com várias sessões do Claude Code rodando no projeto, o dono vê o que cada uma faz e quem espera por ele, dá nome a elas, retoma a que fechou e é avisado sem olhar a tela.

```mermaid
flowchart LR
  dono["«ator»<br/>Dono do projeto"]
  relogio["«ator»<br/>Relógio"]
  claude["«ator»<br/>Claude Code"]
  macos["«ator»<br/>macOS"]
  subgraph sistema["Dual-Track · Orquestrar as sessões"]
    uc12(["UC12 Acompanhar as sessões do projeto"])
    uc13(["UC13 Arrumar uma sessão"])
    uc14(["UC14 Retomar uma sessão encerrada"])
    uc15(["UC15 Avisar a sessão que espera ou termina"])
  end
  relogio --- uc15
  dono --- uc15
  dono --- uc12
  dono --- uc13
  dono --- uc14
  uc12 --- claude
  uc14 --- claude
  uc15 --- macos
```

| ID | Caso de uso | Ator | Prioridade | Documento |
|---|---|---|---|---|
| UC12 | Acompanhar as sessões do projeto | Dono do projeto, Claude Code | Essencial | [UC12](UC12-acompanhar-as-sessoes-do-projeto.md) |
| UC13 | Arrumar uma sessão | Dono do projeto | Importante | [UC13](UC13-arrumar-uma-sessao.md) |
| UC14 | Retomar uma sessão encerrada | Dono do projeto, Claude Code | Importante | [UC14](UC14-retomar-uma-sessao-encerrada.md) |
| UC15 | Avisar a sessão que espera ou termina | Relógio (iniciador), Dono do projeto, macOS | Essencial | [UC15](UC15-avisar-a-sessao-que-espera-ou-termina.md) |

## Pontos a validar

- O aviso (UC15) é iniciado pelo relógio, e não pelo dono: a vigia lê as sessões a cada 2 s mesmo com a janela escondida. O dono recebe o aviso, e o macOS o mostra.
- O sino do topo, que leva à sessão que espera, ficou como entrada alternativa do UC12, e não como caso próprio.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.1 | 07/12/2026 | Revisão do agente revisor, aprovado sem ajustes |
