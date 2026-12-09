> **Estado:** em validação; a 0.5, com o UC26, revisado pelo agente revisor em 09/12/2026, a validar pelo dono, e a 0.6, com o UC12 incluído pelo Kanban, revisada pelo agente revisor em 09/12/2026, a validar pelo dono · **Versão:** 0.6 · **Data:** 09/12/2026 · **Origem:** as atividades Acompanhar a entrega e Por baixo do story map (C01, C03 a C05, C12, C27), os cartões C46 a C48, da onda 15, o C49, da 16, e o C57, da 18, o README e o código na `main` (e301239)

# Diagrama de casos de uso · Acompanhar a entrega

A visão de desenvolvimento: o dono vê onde cada história está, confere o que ela entregou, os testes e o código, tudo lido do diário, do mapa e do git, e o projeto sem diário pelo andamento do git e pelo quadro de construção.

```mermaid
flowchart LR
  dono["«ator»<br/>Dono do projeto"]
  git["«ator»<br/>Git"]
  workflow["«ator»<br/>Workflow das ondas"]
  orbstack["«ator»<br/>OrbStack"]
  subgraph sistema["Dual-Track · Acompanhar a entrega"]
    uc20(["UC20 Conferir uma história"])
    uc19(["UC19 Acompanhar o Kanban do projeto"])
    uc22(["UC22 Ler o código da história"])
    uc23(["UC23 Ler a onda da worktree"])
    uc21(["UC21 Acompanhar os testes"])
    uc24(["UC24 Ler o andamento do git"])
    uc26(["UC26 Ler o quadro de construção"])
    uc12(["UC12 Acompanhar as sessões do projeto"])
  end
  dono --- uc20
  dono --- uc19
  dono --- uc22
  dono --- uc21
  uc20 -.->|"«extend» o dono escolhe um cartão"| uc19
  uc19 -.->|"«include»"| uc23
  uc22 -.->|"«include»"| uc23
  uc19 -.->|"«include»"| uc24
  uc19 -.->|"«include»"| uc26
  uc19 -.->|"«include»"| uc12
  uc23 --- workflow
  uc23 --- git
  uc22 --- git
  uc24 --- git
  uc21 --- workflow
  uc21 --- orbstack
```

| ID | Caso de uso | Ator | Prioridade | Documento |
|---|---|---|---|---|
| UC19 | Acompanhar o Kanban do projeto | Dono do projeto | Essencial | [UC19](UC19-acompanhar-o-kanban-do-projeto.md) |
| UC20 | Conferir uma história | Dono do projeto | Essencial | [UC20](UC20-conferir-uma-historia.md) |
| UC21 | Acompanhar os testes | Dono do projeto, OrbStack, Workflow das ondas | Importante | [UC21](UC21-acompanhar-os-testes.md) |
| UC22 | Ler o código da história | Dono do projeto, Git | Importante | [UC22](UC22-ler-o-codigo-da-historia.md) |
| UC23 | Ler a onda da worktree | (incluído) Git, Workflow das ondas | Essencial | [UC23](UC23-ler-a-onda-da-worktree.md) |
| UC24 | Ler o andamento do git | (incluído) Git | Essencial | [UC24](UC24-ler-o-andamento-do-git.md) |
| UC26 | Ler o quadro de construção | (incluído) | Importante | [UC26](UC26-ler-o-quadro-de-construcao.md) |
| UC12 | Acompanhar as sessões do projeto | (incluído) Dono do projeto, Claude Code | Essencial | [UC12](UC12-acompanhar-as-sessoes-do-projeto.md), do diagrama Orquestrar as sessões |

## Pontos a validar

- **Ler a onda** é um caso incluído com vida própria pela dica do slide 79: o Kanban e o código precisam dele. Ele é o "ler a onda" da atividade Por baixo do story map.
- **Conferir uma história** é extend do Kanban: o dono **pode** abrir o inspetor de um cartão, e o Kanban vale sem ele.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor: o Dono ligado ao UC20, e os casos reordenados para o «include» não ficar em cima da linha do Git |
| 0.3 | 09/12/2026 | Onda 15: o UC24, incluído pelo Kanban e pelo diagnóstico (UC03, no diagrama Começar) |
| 0.4 | 09/12/2026 | Revisão do agente revisor: os cartões C46 a C48 na origem |
| 0.5 | 09/12/2026 | Onda 16 (H16.1): o UC26, incluído pelo Kanban |
| 0.6 | 09/12/2026 | Onda 18 (H18.1): o UC12, incluído pelo Kanban, que mostra cada sessão no cartão da tarefa em que ela trabalha |
