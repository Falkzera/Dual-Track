> **Estado:** em validação; a 0.3, com o UC25, revisada pelo agente revisor em 09/12/2026 e a validar pelo dono · **Versão:** 0.3 · **Data:** 09/12/2026 · **Origem:** a atividade Decidir o que construir do story map (C06 a C09, C11, C19 a C24 e C53), o README e o código na `main` (e301239)

# Diagrama de casos de uso · Decidir o que construir

A visão de requisitos: o dono vê o discovery do projeto, o story map e os cartões, corrige o que a IA sugeriu, vai à fonte de cada requisito, lê a UML do projeto e valida as histórias falando.

```mermaid
flowchart LR
  dono["«ator»<br/>Dono do projeto"]
  voz["«ator»<br/>Servidor de voz"]
  subgraph sistema["Dual-Track · Decidir o que construir"]
    uc10(["UC10 Ir à fonte de uma referência"])
    uc07(["UC07 Consultar os requisitos no quadro"])
    uc09(["UC09 Manter um cartão do mapa"])
    uc08(["UC08 Consultar o story map"])
    uc11(["UC11 Validar as histórias por ligação"])
    uc25(["UC25 Ver a UML do projeto"])
  end
  dono --- uc08
  dono --- uc07
  dono --- uc10
  dono --- uc09
  dono --- uc11
  dono --- uc25
  uc10 -.->|"«extend»<br/>o dono abre<br/>uma referência"| uc07
  uc10 -.->|"«extend»<br/>o dono abre<br/>uma referência"| uc09
  uc11 --- voz
```

| ID | Caso de uso | Ator | Prioridade | Documento |
|---|---|---|---|---|
| UC07 | Consultar os requisitos no quadro | Dono do projeto | Importante | [UC07](UC07-consultar-os-requisitos-no-quadro.md) |
| UC08 | Consultar o story map | Dono do projeto | Importante | [UC08](UC08-consultar-o-story-map.md) |
| UC09 | Manter um cartão do mapa | Dono do projeto | Essencial | [UC09](UC09-manter-um-cartao-do-mapa.md) |
| UC10 | Ir à fonte de uma referência | Dono do projeto | Importante | [UC10](UC10-ir-a-fonte-de-uma-referencia.md) |
| UC11 | Validar as histórias por ligação | Dono do projeto, Servidor de voz | Desejável | [UC11](UC11-validar-as-historias-por-ligacao.md) |
| UC25 | Ver a UML do projeto | Dono do projeto | Essencial | [UC25](UC25-ver-a-uml-do-projeto.md) |

## Pontos a validar

- **Manter um cartão** junta ver inteiro, editar, criar e apagar, porque o ator e a regra de gravação (RN-05) são os mesmos nos quatro. O apagar tem uma regra a mais (a confirmação quando o cartão é citado), que ficou como ramificação da ficha e não como caso próprio.
- **Ir à fonte** é extend do quadro e do cartão: o dono **pode** abrir a referência, e os dois casos valem sem ela.
- O Diamante e o Quadro ficaram num caso só (UC07), porque o objetivo é o mesmo, ver o discovery do projeto, e o Diamante leva ao frame do Quadro.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, gerada do código |
| 0.2 | 07/12/2026 | Revisão do agente revisor: o Dono ligado ao UC10, e os rótulos do extend em três linhas para não cruzar as outras |
| 0.3 | 09/12/2026 | Onda 17 (H17.1): o UC25, ver a UML do projeto |
