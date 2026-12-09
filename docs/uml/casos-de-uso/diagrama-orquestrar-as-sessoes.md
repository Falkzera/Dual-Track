> **Estado:** em validação; a 0.2, com o UC27, revisada pelo agente revisor em 09/12/2026 e a validar pelo dono, a 0.3, com o UC29, revisado pelo agente revisor em 09/12/2026, a validar pelo dono, e a 0.4, com o UC12 incluído pelo Kanban, revisada pelo agente revisor em 09/12/2026, a validar pelo dono · **Versão:** 0.4 · **Data:** 09/12/2026 · **Origem:** a atividade Orquestrar as sessões do story map (C13, C14, C25, C26, C50), o README e o código na `main` (e301239)

# Diagrama de casos de uso · Orquestrar as sessões

Com várias sessões do Claude Code rodando no projeto, o dono vê o que cada uma faz e o que espera por ele, das sessões às perguntas que os agentes deixaram no quadro de construção, dá nome a elas, retoma a que fechou e é avisado sem olhar a tela.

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
    uc27(["UC27 Ver o que espera o dono"])
    uc26(["UC26 Ler o quadro de construção"])
    uc29(["UC29 Responder uma pergunta do quadro"])
    uc19(["UC19 Acompanhar o Kanban do projeto"])
  end
  relogio --- uc15
  dono --- uc15
  dono --- uc12
  dono --- uc13
  dono --- uc14
  dono --- uc27
  uc27 -.->|"«include»"| uc26
  uc19 -.->|"«include»"| uc12
  dono --- uc29
  uc29 -.->|"«extend» o dono responde na janela"| uc27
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
| UC27 | Ver o que espera o dono | Dono do projeto | Importante | [UC27](UC27-ver-o-que-espera-o-dono.md) |
| UC29 | Responder uma pergunta do quadro | Dono do projeto | Importante | [UC29](UC29-responder-uma-pergunta-do-quadro.md) |
| UC26 | Ler o quadro de construção | (incluído) | Importante | [UC26](UC26-ler-o-quadro-de-construcao.md), do diagrama Acompanhar a entrega |
| UC19 | Acompanhar o Kanban do projeto | Dono do projeto | Essencial | [UC19](UC19-acompanhar-o-kanban-do-projeto.md), do diagrama Acompanhar a entrega |

## Pontos a validar

- O aviso (UC15) é iniciado pelo relógio, e não pelo dono: a vigia lê as sessões a cada 2 s mesmo com a janela escondida. O dono recebe o aviso, e o macOS o mostra.
- O UC12 é incluído pelo Kanban (UC19, passo 6), que mostra cada sessão no cartão da tarefa em que ela trabalha, e o dono continua ligado a ele porque o sino o começa direto. O sino do topo, que leva à sessão que espera, ficou como entrada alternativa do UC12. Com o quadro de construção, ele abre a janela do UC27, que junta as sessões, as perguntas e a supervisão.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.1 | 07/12/2026 | Revisão do agente revisor, aprovado sem ajustes |
| 0.2 | 09/12/2026 | Onda 16 (H16.2): o UC27, que inclui o UC26 |
| 0.3 | 09/12/2026 | Onda 16 (H16.4): o UC29, que estende o UC27 quando o dono responde a pergunta na janela |
| 0.4 | 09/12/2026 | Onda 18 (H18.1): o UC12, incluído pelo Kanban (UC19) |
