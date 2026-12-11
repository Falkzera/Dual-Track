# Documentação UML · Dual-Track Studio

O Dual-Track foi construído antes desta documentação. O pacote saiu do código e dos documentos que já existiam, no caminho de documentar um sistema que já existe, com os casos de uso e a ficha de cada um no padrão do processo unificado ágil do Wazlawick. Ele serve de contrato a quem constrói e testa as próximas ondas e de base para reavaliar o que o código faz contra o que o dono pediu. As ondas que ainda não têm código (a 10 e da 11 em diante) ganham os casos de uso delas antes do código.

**Modo de validação deste projeto:** revisor e depois humana, o padrão do método quando o dono não escolhe outro. Um agente revisor, que não escreveu nada, confere a forma e a coerência, e o dono valida o negócio e responde aos pontos a validar.

## Quadro de validação

A primeira rodada do agente revisor, em 07/12/2026, não reprovou nenhum documento das etapas A e B e reprovou só o de objetos, na C. Os ajustes de todos estão aplicados e registrados no histórico de cada um. A rodada da onda 15, em 09/12/2026, pediu ajustes na UC24 e nas fichas que a onda muda, e o dono decidiu o comportamento de cada ponto. Os ajustes também estão aplicados. Falta a validação do dono, que fecha o negócio: os pontos a validar de cada documento e a lista de reavaliação abaixo.

| Etapa | Documento | Estado | Validado por e quando |
|---|---|---|---|
| A | [Documento de requisitos](requisitos.md) | em validação, revisado pelo agente revisor em 07/12/2026 | |
| A | [Diagrama · Começar](casos-de-uso/diagrama-comecar.md) | em validação, revisado pelo agente revisor em 07/12/2026 | |
| A | [Diagrama · Decidir o que construir](casos-de-uso/diagrama-decidir-o-que-construir.md) | em validação, revisado pelo agente revisor em 07/12/2026 | |
| A | [Diagrama · Orquestrar as sessões](casos-de-uso/diagrama-orquestrar-as-sessoes.md) | em validação, revisado pelo agente revisor em 07/12/2026 | |
| A | [Diagrama · Conversar com o agente](casos-de-uso/diagrama-conversar-com-o-agente.md) | em validação, revisado pelo agente revisor em 07/12/2026 | |
| A | [Diagrama · Acompanhar a entrega](casos-de-uso/diagrama-acompanhar-a-entrega.md) | em validação, revisado pelo agente revisor em 07/12/2026 | |
| B | As 23 fichas, UC01 a UC23 (tabela abaixo) | em validação, revisado pelo agente revisor em 07/12/2026 | |
| B | Onda 15, de 09/12/2026: a UC24 nova (0.2) e as versões novas da UC02 (0.5), da UC03 (0.4), da UC04 (0.3), da UC19 (0.4) e da UC20 (0.3), do documento de requisitos (0.4), dos diagramas Começar (0.5) e Acompanhar a entrega (0.4) e dos objetos (0.4, só as referências à UC19) | em validação, revisado pelo agente revisor em 09/12/2026 | |
| B | Onda 17, de 09/12/2026 (H17.1): a UC25 nova (0.2) e as versões novas da UC03 (0.5), do documento de requisitos e do diagrama Decidir o que construir (0.3) | revisado pelo agente revisor em 09/12/2026, a validar pelo dono | |
| B | Onda 16, de 09/12/2026 (H16.1): a UC26 nova (0.1) e as versões novas da UC19 (0.5), do documento de requisitos (0.6) e do diagrama Acompanhar a entrega (0.5) | em validação, revisado pelo agente revisor em 09/12/2026 | |
| B | Onda 16, de 09/12/2026 (H16.2): a UC27 nova (0.1) e as versões novas da UC26 (0.2), do documento de requisitos (0.7) e do diagrama Orquestrar as sessões (0.2) | em validação, revisado pelo agente revisor em 09/12/2026 | |
| B | Onda 16, de 09/12/2026 (H16.3): a UC28 nova (0.1) e as versões novas da UC03 (0.6), do documento de requisitos (0.8) e do diagrama Começar (0.6) | em validação, revisado pelo agente revisor em 09/12/2026 | |
| B | Onda 16, de 09/12/2026 (H16.4): a UC29 nova (0.1) e as versões novas da UC27 (0.2), do documento de requisitos (0.9) e do diagrama Orquestrar as sessões (0.3) | em validação, revisado pelo agente revisor em 09/12/2026 | |
| B | Onda 18, de 09/12/2026 (H18.1): as versões novas da UC12 (0.3), da UC13 (0.2), da UC14 (0.2) e da UC19 (0.6), do documento de requisitos (0.10, com a RN-23), dos diagramas Acompanhar a entrega (0.6) e Orquestrar as sessões (0.4), com o UC12 incluído pelo Kanban, e dos objetos (0.5) | revisada pelo agente revisor em 09/12/2026; a parte das sessões desfeita a pedido do dono na H18.3, e as três raias da UC19 a validar pelo dono | |
| B | Onda 18, de 10/12/2026 (H18.3): as versões novas da UC12 (0.4), da UC13 (0.3), da UC14 (0.3), da UC19 (0.7) e da UC22 (0.3), do documento de requisitos (0.12, com a RN-23 do destaque), dos diagramas Acompanhar a entrega (0.7) e Orquestrar as sessões (0.5), sem o UC12 incluído pelo Kanban, e dos objetos (0.6) | revisada pelo agente revisor em 10/12/2026, a validar pelo dono | |
| C | [Classes · os requisitos e a entrega](classes.md) | em validação, revisado pelo agente revisor em 07/12/2026 | |
| C | [Classes · as sessões e o terminal](classes-sessoes-e-terminal.md) | em validação, revisado pelo agente revisor em 07/12/2026 | |
| C | [Objetos](objetos.md) | em validação, revisado pelo agente revisor em 07/12/2026 | |
| D | Sequência | não feita | O pedido de 07/12/2026 foi de casos de uso, classes e objetos. A sequência vem quando um caso essencial confundir, a começar pelo UC09 e pelo UC23 |

## Os casos de uso

| ID | Caso de uso | Assunto | Ator | Prioridade |
|---|---|---|---|---|
| UC01 | [Abrir um projeto](casos-de-uso/UC01-abrir-um-projeto.md) | Começar | Dono do projeto | Essencial |
| UC02 | [Escolher a worktree lida](casos-de-uso/UC02-escolher-a-worktree-lida.md) | Começar | Dono do projeto | Importante |
| UC03 | [Diagnosticar o projeto](casos-de-uso/UC03-diagnosticar-o-projeto.md) | Começar | Dono do projeto | Essencial |
| UC04 | [Pedir ao agente os documentos que faltam](casos-de-uso/UC04-pedir-ao-agente-os-documentos-que-faltam.md) | Começar | Dono do projeto | Importante |
| UC05 | [Aprender a usar o painel](casos-de-uso/UC05-aprender-a-usar-o-painel.md) | Começar | Dono do projeto | Desejável |
| UC06 | [Ajustar a tela](casos-de-uso/UC06-ajustar-a-tela.md) | Começar | Dono do projeto | Desejável |
| UC07 | [Consultar os requisitos no quadro](casos-de-uso/UC07-consultar-os-requisitos-no-quadro.md) | Decidir o que construir | Dono do projeto | Importante |
| UC08 | [Consultar o story map](casos-de-uso/UC08-consultar-o-story-map.md) | Decidir o que construir | Dono do projeto | Importante |
| UC09 | [Manter um cartão do mapa](casos-de-uso/UC09-manter-um-cartao-do-mapa.md) | Decidir o que construir | Dono do projeto | Essencial |
| UC10 | [Ir à fonte de uma referência](casos-de-uso/UC10-ir-a-fonte-de-uma-referencia.md) | Decidir o que construir | Dono do projeto | Importante |
| UC11 | [Validar as histórias por ligação](casos-de-uso/UC11-validar-as-historias-por-ligacao.md) | Decidir o que construir | Dono do projeto | Desejável |
| UC12 | [Acompanhar as sessões do projeto](casos-de-uso/UC12-acompanhar-as-sessoes-do-projeto.md) | Orquestrar as sessões | Dono do projeto | Essencial |
| UC13 | [Arrumar uma sessão](casos-de-uso/UC13-arrumar-uma-sessao.md) | Orquestrar as sessões | Dono do projeto | Importante |
| UC14 | [Retomar uma sessão encerrada](casos-de-uso/UC14-retomar-uma-sessao-encerrada.md) | Orquestrar as sessões | Dono do projeto | Importante |
| UC15 | [Avisar a sessão que espera ou termina](casos-de-uso/UC15-avisar-a-sessao-que-espera-ou-termina.md) | Orquestrar as sessões | Relógio | Essencial |
| UC16 | [Conversar com o agente no terminal](casos-de-uso/UC16-conversar-com-o-agente-no-terminal.md) | Conversar com o agente | Dono do projeto | Essencial |
| UC17 | [Rodar uma leitura rápida](casos-de-uso/UC17-rodar-uma-leitura-rapida.md) | Conversar com o agente | Dono do projeto | Importante |
| UC18 | [Manter os limites do agente](casos-de-uso/UC18-manter-os-limites-do-agente.md) | Conversar com o agente | Dono do projeto | Importante |
| UC19 | [Acompanhar o Kanban do projeto](casos-de-uso/UC19-acompanhar-o-kanban-do-projeto.md) | Acompanhar a entrega | Dono do projeto | Essencial |
| UC20 | [Conferir uma história](casos-de-uso/UC20-conferir-uma-historia.md) | Acompanhar a entrega | Dono do projeto | Essencial |
| UC21 | [Acompanhar os testes](casos-de-uso/UC21-acompanhar-os-testes.md) | Acompanhar a entrega | Dono do projeto | Importante |
| UC22 | [Ler o código da história](casos-de-uso/UC22-ler-o-codigo-da-historia.md) | Acompanhar a entrega | Dono do projeto | Importante |
| UC23 | [Ler a onda da worktree](casos-de-uso/UC23-ler-a-onda-da-worktree.md) | Acompanhar a entrega | (incluído) | Essencial |
| UC24 | [Ler o andamento do git](casos-de-uso/UC24-ler-o-andamento-do-git.md) | Acompanhar a entrega | (incluído) | Essencial |
| UC25 | [Ver a UML do projeto](casos-de-uso/UC25-ver-a-uml-do-projeto.md) | Decidir o que construir | Dono do projeto | Essencial |
| UC26 | [Ler o quadro de construção](casos-de-uso/UC26-ler-o-quadro-de-construcao.md) | Acompanhar a entrega | (incluído) | Importante |
| UC27 | [Ver o que espera o dono](casos-de-uso/UC27-ver-o-que-espera-o-dono.md) | Orquestrar as sessões | Dono do projeto | Importante |
| UC28 | [Apontar o formato do projeto](casos-de-uso/UC28-apontar-o-formato-do-projeto.md) | Começar | Dono do projeto | Importante |
| UC29 | [Responder uma pergunta do quadro](casos-de-uso/UC29-responder-uma-pergunta-do-quadro.md) | Orquestrar as sessões | Dono do projeto | Importante |

## Como ler os diagramas

Os diagramas estão em Mermaid, que o GitHub e o VS Code desenham. O que o Mermaid não desenha igual à UML:
- no caso de uso, o ator aparece como caixa com «ator», e a generalização como seta com o rótulo "é um";
- no objeto, o nome `objeto : Classe` não sai sublinhado;
- o atributo derivado leva `/` no nome (`/coluna`), e a operação estática sai sublinhada (`abrir`);
- as enumerações ficam num diagrama à parte em cada arquivo de classes, para não embaralhar as linhas do principal.

Nas fichas, o alternativo de um alternativo leva os dois números (o `1a.2a` do UC01 é o desvio no passo 2 do alternativo 1a).

## A lista de reavaliação

O que o código faz e nenhum documento pede, o que um documento pede e o código não faz, e a regra que está diferente entre os dois. Cada item espera a decisão do dono: corrigir o código (vira cartão ou bug com teste), corrigir o documento, ou deixar como está e registrar por quê.

| | Divergência | Tipo | Evidência | Pergunta ao dono | Decisão |
|---|---|---|---|---|---|
| R1 | O diagnóstico e o pedido ao agente não conhecem o pacote UML, que o método pede desde 05/12/2026 em software ou módulo novo. O Dual-Track recomenda aos outros projetos um método que já mudou. Na onda 15, a H15.4 mostra a UML no diagnóstico como documento, sem desenhar os diagramas (C53) nem conferir se estão validados (C54) | O método pede, o código não faz | UC03, UC04, `lib/diagnostico.ts`, H15.4 | O diagnóstico **deve** conferir o `docs/uml/` (os casos de uso, as classes e os objetos, e se estão validados), e o pedido **deve** pedir o pacote? Se sim, vira um cartão novo no mapa | pendente |
| R2 | A regra 2 do CLAUDE.md deixa o painel gravar no mapa e no produto. A tela só grava o mapa, e o Rust aceita qualquer `.md` da worktree | Regra diferente | UC09, `files.rs` (`escrever_markdown`), a dívida do roteiro | A gravação **deve** ficar só no mapa, com o Rust recusando o resto, ou o produto **deve** ganhar edição na tela? | pendente |
| R3 | Os limites do agente e o aviso dos arquivos em comum entre worktrees não têm cartão no mapa | O código faz, nenhum cartão pede | UC18, UC12 (passo 5), UC19 (passo 6) | Os dois viram cartões já feitos no mapa, ou saem do código? | pendente |
| R4 | O diagnóstico abre sozinho a cada abertura de projeto | O código faz, o documento só diz "ao abrir" | UC01 (passo 7), `App.tsx` | A cada abertura, ou só na primeira de cada projeto? | pendente |
| R5 | O Dock e o título da janela contam as sessões que esperam em todos os projetos | Regra diferente entre lugares | UC15, a dívida do roteiro | O aviso e a contagem **devem** ser só do projeto aberto? | pendente |
| R6 | Metade dos nomes do código está em inglês (`LiveStoryTelemetry`, `LiveParsedScenario`, `TestQueueRunItem`) | Regra diferente | [classes](classes.md), a regra de que o código usa os nomes do domínio | Renomear para a língua do domínio aos poucos, quando cada arquivo for mexido, ou deixar? | pendente |
| R7 | O código aceita história sem cartão, e o método liga toda história a um cartão. E os dois lados do código divergem: o Rust não reconhece `(C07, C08)`, que o TypeScript aceita | Regra diferente | [classes](classes.md), `story_map.rs`, `cartao.ts` | O mapa **deve** avisar a história sem `(Cxx)`? Uma história **pode** detalhar mais de um cartão? | pendente |
| R8 | A oportunidade da história vai vazia no contexto do agente | O documento pede, o código não faz | UC16, a dívida do roteiro | Confirmar que entra numa onda | pendente |
| R9 | As certezas do produto (C1 em diante) e os cartões (C01 em diante) dividem a letra C | Regra diferente | UC10, a dívida do roteiro | A certeza **deve** ganhar um prefixo próprio? | pendente |
| R10 | A RN-01 diz que a história fica feita quando o PR **dela** entra na `main`. O workflow abre um PR por onda, e o código usa esse | Regra diferente | RN-01 e RN-14 do [requisitos](requisitos.md), UC23 (4a), `diary.rs` | A história fica feita com o PR **(A)** da onda, como hoje, ou **(B)** dela? | pendente |
| R11 | A RN-04 do produto não tem "nunca 3 amarelos ou vermelhos juntos" nem "o cartão que depende de outro vem depois dele", que estão no mapa. O código confere a primeira e não a segunda | O mapa pede, o código faz só metade | RN-04, UC09, `cartao.ts` | A primeira entra na RN-04 do produto? O painel **deve** conferir a dependência? | pendente |
| R12 | O cenário do mapa que o diário não registrou some do inspetor quando a história já tem outros cenários registrados | O código faz, o documento não dizia | UC20 (4a), [objetos](objetos.md), `telemetry.rs` | Ele **deve (A)** aparecer como pendente, ou **(B)** continuar de fora? | pendente |
| R13 | O inspetor mostra os 12 commits recentes da worktree, e não os da história | O código faz, o documento não dizia | UC20 (passo 5), `InspetorDaHistoria.tsx` | O inspetor **deve** mostrar **(A)** os commits da história ou **(B)** os recentes, como hoje? | pendente |
| R14 | Quando a construção ou o conserto deixa a suíte verde, todo cenário registrado da história conta como passou, mesmo o que o teste registrou vermelho | O código faz, nenhum documento diz | UC20 (passo 4), `telemetry.rs`, `diary.rs` | É essa a regra? | pendente |
| R15 | A RN-07 é contada de dois jeitos: o Dock conta a espera de menos de 1 h, e o sino também exige que nenhum agente esteja rodando | Regra diferente entre lugares | UC15, `vigia.rs`, `lib/sessoes.ts` | A sessão que espera há mais de 1 h com um agente rodando **deve** contar no Dock? | pendente |
| R16 | A F18 diz que o Dual-Track lança os agentes de cada cartão. Hoje o pedido do diagnóstico e o retomar só colam o comando e esperam o Enter | O produto pede, o código ainda não faz | UC04, UC14, UC16 | Os dois continuam esperando o Enter do dono? | pendente |
| R17 | Um teste do `test_monitor.rs` usa o nome de um projeto real nos caminhos, e a escolha dos logs de teste tem um termo fixo de um projeto | O código quebra as regras 9 e 1 do CLAUDE.md | UC21, `test_monitor.rs` | Consertar num PR à parte, com o teste que prova o conserto? | pendente |
| R18 | A montagem da pauta da ligação sabe abrir com um ponto dos limites do agente, mas a tela sempre a monta com a lista de limites vazia | O código faz pela metade | UC11, `App.tsx`, `lib/voz/pauta.ts` | A ligação **deve** abrir com os limites do agente? Se sim, é um conserto pequeno, com o teste que o prova | pendente |

Os comandos `validate_wave_command` e `lint_interview_command`, sem uso na tela, também são código sem caso de uso, mas a saída deles já está decidida nas dívidas do roteiro.

## Origem

Gerada em 07/12/2026 do código na `main` (commit e301239) e dos documentos que já existiam: o `docs/produto.md` (as falas F0 a F22), o `docs/mapa-de-historias.md` (os cartões C01 a C45 e as histórias das ondas 8 e 9), o README, o CLAUDE.md, os `agent.md` e o `docs/roteiro-de-evolucao.md`. A onda 15 entrou em 09/12/2026, antes do código dela, das falas F23 a F26, dos cartões C46 a C48 e das histórias H15.1 a H15.4. Hoje as falas vão até a F26 e os cartões até o C54; os das ondas 16 e 17 (C49 a C54) ainda não têm caso de uso. Cada ficha e cada classe cita o arquivo de onde saiu, e o que foi deduzido sem prova está nos pontos a validar.
