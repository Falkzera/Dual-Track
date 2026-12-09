> **Estado:** em validação; a 0.5 revisada pelo agente revisor em 09/12/2026, e a 0.6, com o UC28, revisado pelo agente revisor em 09/12/2026, a validar pelo dono · **Versão:** 0.6 · **Data:** 09/12/2026 · **Origem:** a atividade Começar do story map (C15 a C18), o C10, da atividade Por baixo, os cartões C46 a C48, da onda 15, o C51, da 16, o README e o código na `main` (e301239)

# Diagrama de casos de uso · Começar

O que o dono faz para pôr um projeto no painel e deixar a tela do jeito dele: abrir a pasta, escolher a worktree, ver o que falta, apontar o que o painel não acha sozinho, aprender a usar e ajustar a tela.

```mermaid
flowchart LR
  macos["«ator»<br/>macOS"]
  workflow["«ator»<br/>Workflow das ondas"]
  dono["«ator»<br/>Dono do projeto"]
  git["«ator»<br/>Git"]
  subgraph sistema["Dual-Track · Começar"]
    uc02(["UC02 Escolher a worktree lida"])
    uc01(["UC01 Abrir um projeto"])
    uc03(["UC03 Diagnosticar o projeto"])
    uc04(["UC04 Pedir ao agente os documentos que faltam"])
    uc28(["UC28 Apontar o formato do projeto"])
    uc05(["UC05 Aprender a usar o painel"])
    uc06(["UC06 Ajustar a tela"])
    uc24(["UC24 Ler o andamento do git<br/>(Acompanhar a entrega)"])
  end
  workflow --- uc02
  git --- uc02
  git --- uc01
  macos --- uc01
  dono --- uc02
  dono --- uc01
  dono --- uc03
  dono --- uc04
  dono --- uc28
  dono --- uc05
  dono --- uc06
  uc01 -.->|"«include»"| uc03
  uc03 -.->|"«include»"| uc24
  uc04 -.->|"«extend» o dono pede ao Claude"| uc03
  uc28 -.->|"«extend» o painel não acha o mapa ou o quadro"| uc03
```

| ID | Caso de uso | Ator | Prioridade | Documento |
|---|---|---|---|---|
| UC01 | Abrir um projeto | Dono do projeto, macOS, Git | Essencial | [UC01](UC01-abrir-um-projeto.md) |
| UC02 | Escolher a worktree lida | Dono do projeto, Git, Workflow das ondas | Importante | [UC02](UC02-escolher-a-worktree-lida.md) |
| UC03 | Diagnosticar o projeto | Dono do projeto | Essencial | [UC03](UC03-diagnosticar-o-projeto.md) |
| UC04 | Pedir ao agente os documentos que faltam | Dono do projeto | Importante | [UC04](UC04-pedir-ao-agente-os-documentos-que-faltam.md) |
| UC28 | Apontar o formato do projeto | Dono do projeto | Importante | [UC28](UC28-apontar-o-formato-do-projeto.md) |
| UC05 | Aprender a usar o painel | Dono do projeto | Desejável | [UC05](UC05-aprender-a-usar-o-painel.md) |
| UC06 | Ajustar a tela | Dono do projeto | Desejável | [UC06](UC06-ajustar-a-tela.md) |
| UC24 | Ler o andamento do git, que mora em Acompanhar a entrega, onde se liga ao Git | (incluído) | Essencial | [UC24](UC24-ler-o-andamento-do-git.md) |

## Pontos a validar

- Abrir o projeto **inclui** o diagnóstico: toda abertura que dá certo, pela janela ou pelos recentes, abre o diagnóstico (`App.tsx`, `abrirProjeto`). O diagnóstico tem vida própria (slide 79), porque o dono também o abre pelo menu do projeto. O diagnóstico **deve** abrir a cada abertura, ou só na primeira vez de cada projeto?
- O pedido ao agente (UC04) é extend: o dono **pode** pedir, e o diagnóstico vale sem ele. O botão existe mesmo sem nada faltando, e aí pede ao Claude para conferir se os documentos batem com o código.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor: o Dono ligado ao UC04, o Git do lado dos atores para a linha não cruzar o UC04, e o C10 na atividade dele |
| 0.3 | 07/12/2026 | Segunda rodada do agente revisor: os casos e as ligações reordenados para nenhuma linha atravessar uma elipse |
| 0.4 | 09/12/2026 | Onda 15: o diagnóstico inclui o UC24 (ler o andamento do git), que mora em Acompanhar a entrega |
| 0.5 | 09/12/2026 | Revisão do agente revisor: o UC24 dentro da caixa do sistema e na tabela, e os cartões C46 a C48 na origem |
| 0.6 | 09/12/2026 | Onda 16 (H16.3): o UC28, que estende o diagnóstico quando o painel não acha o mapa ou o quadro |
