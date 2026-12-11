# Dual-Track · o produto

Para quem é, que problema resolve, o que é e o que não é, que premissas faltam testar e como se mede se deu certo. O Dual-Track recomenda este documento a todo projeto que acompanha, e este é o dele. Cada conversa com o dono atualiza o arquivo, com a data.

| Data | O que mudou |
|---|---|
| 2026-11-17 | Primeira versão, montada a partir das falas do dono nas conversas de 2026-11-16 e 2026-11-17, do discovery antigo da pasta `.orchestrator/` (apagada depois; o git guarda, em `git show 198e6ca:.orchestrator/`), do README, do roteiro e do histórico do git. Tudo o que não tem fala do dono está marcado como suposição ou proposta |
| 2026-11-26 | O dono ampliou o objetivo para a gestão completa do uso da IA nos projetos, com a revisão de engenharia e a de segurança ligadas a cada história (F16, F17). Entraram a O6, a C9, a S7, as P7 e P8, o rigor do próprio Dual-Track, as RN-08 e RN-09 e uma métrica. Na mesma conversa, o dono decidiu que o Dual-Track lança os agentes de cada cartão (F18, C10) e pôs a onda 11 na frente da 10 (F19). A visão e as regras novas são proposta |
| 2026-12-04 | O dono decidiu abrir o código para receber contribuições (F20), sob a licença MIT (F21), o que responde a D1. O backlog fica no mapa, e as issues são a porta de entrada de quem contribui (F22), o que responde a D6. Entraram a C11 e a C12, a letra do rigor subiu para D pelo gatilho que ela mesma previa, e a P6 ganhou como testar |

**Evidência de hoje: uma pessoa, o próprio dono (n=1).** O Dual-Track nasceu para o uso dele, em vários projetos ao mesmo tempo. Ninguém mais foi ouvido.

## Visão (proposta, a confirmar pelo dono)

Para quem desenvolve com agentes de IA em vários projetos e worktrees ao mesmo tempo e se perde entre os terminais, o Dual-Track é um app de desktop local que abre a pasta de um projeto e acompanha tudo dele, os requisitos (do problema ao cartão com esforço e valor) e o desenvolvimento (as sessões, os agentes, o Kanban, os testes e o código). Diferente das ferramentas que só orquestram agentes, ele parte do método de engenharia de software, deixa o dono corrigir o que a IA sugeriu e só dá a história por pronta quando os cenários dela passaram.

Desde 2026-11-26 (F16, F17), a proposta vai além de acompanhar. O Dual-Track passa a gerir o uso da IA no projeto, do requisito ao merge. Ele mostra o rigor que o projeto pede, o que falta para cada história ir a um agente (Definition of Ready) e para ela ficar pronta (Definition of Done), e o que a revisão de engenharia e a de segurança acharam nela, sempre lido de evidência (o mapa, o diário, o git) e nunca inventado. O Dual-Track lança o agente de cada cartão numa worktree própria (F18), o agente constrói, e o dono decide o que entra na onda e aceita o merge.

## Para quem

A proto-persona é o próprio dono, por enquanto. O uso por outras pessoas é uma dúvida aberta (D1).

- **Contexto.** Orquestra várias sessões do Claude Code ao mesmo tempo, em projetos e worktrees diferentes, cada uma num terminal. Usa o mesmo método em todos os projetos (o produto, o mapa de histórias com ondas e Gherkin, teste primeiro, revisão independente).
- **Objetivo.** Decidir o que construir e conferir o que os agentes entregaram, sem ler log de terminal.
- **Dor.** Perde a visão do todo entre os terminais e não sabe em que pé cada projeto está (F1, F6).
- **Fala.** "ainda me sinto muito perdido" (F6).

## Job stories

| | Job story | Origem |
|---|---|---|
| J1 | Quando abro um projeto já feito ou em andamento, quero ver o que ele tem e o que falta para ser acompanhado, para seguir o método sem montar tudo à mão | F2, F10, F12 |
| J2 | Quando a IA sugere os cartões, quero ver de onde cada um veio e corrigir o que não concordo, para que o mapa seja meu | F11, F13 |
| J3 | Quando tenho várias sessões do Claude rodando, quero saber qual espera por mim e o que cada agente faz, para ninguém ficar parado | F4, F8 |
| J4 | Quando os agentes entregam as histórias, quero ver no Kanban onde cada uma está e o que ela mexeu, para validar sem ler o log | F0, F2, F7 |

## Falas do dono

As falas literais, com a grafia de quem escreveu. O trecho cortado está marcado com [...].

### Discovery antigo (sem data)

- **F0** "Quero digitar meu prompt como em um terminal Ghost, mas ter os botões para ver a engenharia de requisitos, as ondas e o Kanban com o agente puxando o card e eu conseguindo entrar nele até o nível da pasta do projeto." (registrada como citação no discovery da pasta `.orchestrator/`, sem a conversa de origem)

### 2026-11-16

- **F1** "compreenda esse projeto por favor. ele está muito bugado, estou sem compreender e nao estou ocnseguindo acompanhar corretamente"
- **F2** "eu ter um aplicativo (launcher), onde eu abro, vinculo uma pasta de projeto (estilo vscode por exemplo), onde todo esse repositório vai ser raspado, principalmente os documentos .md, para entender as regras do projeto, regras de negocio [...] para ter as duas visões: visão da engenharia de requisitos, historias de usuarios, diamantes que abre e fecha, hisory map, etc etc etc. e a segunda parte é a parte de fato do desenvolvimento: conseguir ver na pratica os agentes pegando as features do backlog, e movendo no kanban, tudo bem interativo"
- **F3** "utilize react-flow"
- **F4** "as personalizações de tela achei legal, e a ideia do claude dos agentes, notificacao quando espera uma resposta, orquetração de diversas telas (nao só uma mesma sessão)"
- **F5** "ta ruim de entender, fica varias e varias sessoes, está estranho isso"
- **F6** "n to entendend. so tem isso no kanban. n to entendendo nao"

### 2026-11-17

- **F7** "o hsitory map está ruim. nao vejo aquela parte de E, $ e coração. [...] cliquei aqui nessa parte do kanban, onde vejo as tasks? sub tasks? [...] ainda me sinto muito perdido."
- **F8** "ainda acho que a tela está muito poluida, tem muita informação. [...] eu posso ver a sessão assim como o vagents mostra [...] gostaria de um botao de settings, para configurar algumas coisas, tais como thema dark e white, e tudo mais. quero algo mais minimalista"
- **F9** "precisamos melhorar a ui ux do sistema. construir também um tutorial de utilização."
- **F10** "eu quero abrir a pasta do projeto por exemplo, estilo como faz o vscode, e a partir disso, com a pasta localizada e identificada, automaticamente eu conseguir trackear tudo, o git, as branchs, os worktree, tudo em desenvolvimento"
- **F11** "C09 som. tipo, está muito muito generico, eu gostaria de clicar nesse card e ter uma detlhamento melhor [...] que eu tivesse tbm a opção de editar e modificar as features das ondas, modificar os cartoes o esforço, valor de negocio e valor para quem usa por exemplo, modificar as cores. pois tudo aqui é sugestão da IA"
- **F12** "o objetivo memso é tipo, eu pegar um projeto aleatorio ja feito ou em desenvolvimneto, consegui abrir a pasta dele a partir do dual track, o dual track fazer o diagnostico e a leitura ( a partir da IA que o usuario tiver, no meu caso o claude code) [...] seguir os principios do desenvolvimento de software e ajustar a parte do acompanhamento de projetos construindo os documentos necessários"
- **F13** "fonte briefing f1b, ao clicar, eu queria de fato trackear esse arquivo e pegar a parte do trecho em que fala isso, ou seja, deixar tudo bem conectado!!!"
- **F14** "estou vendo que falta o proprio dual track, seguir a suas proprias recomendações de desenvolvimentos, engenharia de requisitos e tudo mais"
- **F15** "tem como aprimorarmos isso com um fork do vscode? na parte do código? na aba do código no caso? pra ficar de fato bem bacana? e na parte do terminal, um fork do ghostty?"

### 2026-11-26

Nas falas deste dia, o que está entre colchetes substitui o nome de um guia pessoal do dono pelo assunto dele.

- **F16** "um software que realize uma gestão completa de projetos, guiando os requisitos e também o desenvolvimento!"
- **F17** "queria interligar tbm os conceitos de [segurança] e [code review]. pois o objetivo é ter um software para gerenciar a utilização da IA nos projetos! um desenvolvimento completo pela IA."
- **F18** "a primeira!" (resposta à pergunta se o Dual-Track passa a lançar os agentes de cada cartão ou continua deixando o comando no terminal à espera do Enter)
- **F19** "sim" (resposta à pergunta se a onda 11 passa na frente da onda 10)

### 2026-12-04

- **F20** "Meu objetivo é que esse projeto seja open source, mas siga as diretrizes da engenharia de software e tudo mais. [...] A ideia é que eu receba contribuições e melhorias de outros engenheiros de software e profissionais de tecnologia"
- **F21** "MIT" (resposta à pergunta sobre a licença, entre MIT, Apache-2.0 e GPL-3.0)
- **F22** "Híbrido" (resposta à pergunta de onde fica o backlog quando outras pessoas contribuírem: issues para bug, dúvida e proposta, e o mapa como o backlog do produto, que o app continua lendo)

### 2026-12-09

Nas falas deste dia, o que está entre colchetes substitui o nome de um projeto pessoal do dono e o de um guia pessoal dele pelo que eles são.

- **F23** "no dualtrack já é possível visualizar os diagramas e tudo mais? [...] para eu ver se o sistema já está mostarndo corretamente os diagramas de uso, casos de uso, diagramas de classe, objeto, etc"
- **F24** "eu pedi pro [projeto real], construir o projeto todo baseado na [guia do método]. então, temos um case verdadeiro! [...] a ideia é que o dual track consiga pegar tudo que está em andamento, o que foi finalizado, etc etc!"
- **F25** "quero que o dual track seja realmente flexivel em relacao ao formato de desenvolvimento e tudo mais, entnede? inclusive até pegando esse mapa de construção por exemplo, e colocando no kanban e acompanhando o desenvolvimento"
- **F26** "sim, passa a 15 na frente e abre o PR e pode seguir o desenvolvimento" (resposta à pergunta se a onda 15 passa na frente da 11)
- **F27** "os diagramas ja estao em png e tbm em arquivo .md [...] mas eu abri a pasta [do projeto real] e queria que tudo desse projeto fosse trackeado. como isso seria possivel?"
- **F28** "sim, pode começar pela UML e seguir pra 16" (resposta à proposta de mostrar a UML na tela pelas imagens que o projeto já gera, antes da onda 16)
- **F29** "veja como o projeto [real] montou os diagramas! os png! achei MUITO BOM no formato tanto .md quanto no PNG, gostei demais, ficou muito legivel para mim!"
- **F30** "vi que tem alguns pontos esperando com perguntas para mim. poderiamos ter algum canal, onde eu vejo a pergunta e consiga "responder" por ali mesmo! ai sim seria muito bacana!" (olhando o cartão de uma tarefa com perguntas esperando por ele)
- **F31** "eu estou gostando muito! da parte de sessão! porém a parte de kanban que achei que seria muito massa, nao está sendo tanto. em vez de termos duas telas, kanban e sessões, podemos unificar em uma unica tela? chamando apenas de Kanban? [...] sobre essa tela para o projeto [real], porque nao está preenchido? se [ele] seguiu [o método]?" (olhando o Diamante vazio do projeto real) e, sobre fazer primeiro a tela única e depois o Diamante, "sim, pode seguir nessa ordem"
- **F32** "veja, melhor deixar separado mesmo por favor, como estava! a ideia do kanban é ficar algum tipo de destaque para o que está sendo realmente feito, assim como temos o destaque na parte da sessao! ai sim ia ficar bacana" (depois de usar a tela única da H18.1) e, perguntado, as três raias ficam, e o destaque é o ponto e a borda do cartão, como nas sessões

## Problema declarado

Quem orquestra agentes em vários projetos precisa ver, num lugar só, o que cada projeto decidiu construir e o que os agentes estão entregando, porque entre vários terminais a pessoa perde em que pé cada projeto está e quem espera por ela.

**Como poderíamos**
- levar um projeto qualquer, com ou sem documentos, ao método em poucos minutos?
- deixar o dono corrigir o que a IA sugeriu sem sair da tela?
- mostrar só o que importa agora, sem poluir a tela?
- dar por pronta só a história que passou pela revisão e pela auditoria que o rigor dela pede?

## Árvore de oportunidades

**Resultado para o dono.** Acompanhar de ponta a ponta um projeto feito com agentes, do requisito ao código, sem se sentir perdido (F1, F6, F7). A meta e a forma de medir estão em "Métricas".

| | Oportunidade | Soluções | Fonte |
|---|---|---|---|
| O1 | Não dá para ver de uma vez o que o projeto tem e o que falta | Abrir a pasta como no VS Code, o diagnóstico com o Claude, o tutorial | F2, F10, F12 |
| O2 | Os requisitos que a IA sugere ficam sem dono e sem rastro | O cartão detalhado e editável, as referências com o trecho, abrir na linha da referência, criar e apagar cartão | F11, F13 |
| O3 | Várias sessões e agentes ao mesmo tempo, sem saber quem espera | O aviso, as sessões em cartões com a árvore dos agentes, o destaque no Kanban da tarefa em que uma sessão trabalha agora, o mapa das sessões, as abas de terminal | F4, F5, F8, F31, F32 |
| O4 | A entrega dos agentes é difícil de conferir | O Kanban do projeto, a fila de testes, o código por história | F0, F2, F6, F7 |
| O5 | A tela poluída esconde o que importa | A tela enxuta, o tema claro e escuro, os ajustes | F8, F9 |
| O6 | A IA entrega rápido o que ninguém conferiu | O rigor do projeto, a Definition of Ready à vista, a trilha conferida no diff, o raio-x, os achados da revisão e da segurança por história, o desvio do plano, as cercas do agente valendo | F16, F17 |
| O7 | O projeto que segue o método num formato diferente do que o painel espera aparece vazio nele | Os leitores por fonte, o Kanban pelo git e pelos PRs, o quadro de construção no Kanban, o mapa e a UML em qualquer formato do método, o diagnóstico pelo que reconheceu | F12, F23, F24, F25 |

## Matriz CSD

### Certezas

| | Certeza | Fonte |
|---|---|---|
| C1 | O dono quer abrir a pasta de um projeto e acompanhar tudo dele (git, branches, worktrees, sessões) | F2, F10 |
| C2 | O painel tem duas visões do mesmo projeto, a dos requisitos e a do desenvolvimento | F2 |
| C3 | O dono usa o Claude Code, com várias sessões ao mesmo tempo | F4, F12 |
| C4 | O que a IA sugere no mapa (cartões, esforço, valores, cor) tem de ser editável pelo dono | F11 |
| C5 | A tela é minimalista, com tema claro e escuro | F8, F9 |
| C6 | Cada fonte de um requisito leva ao trecho de onde ele veio | F13 |
| C7 | Projeto já feito ou em andamento entra pelo diagnóstico, feito pela IA que a pessoa já usa | F12 |
| C8 | O quadro dos requisitos é desenhado com o React Flow | F3 |
| C9 | O dono quer gerir o uso da IA no projeto inteiro, do requisito ao merge, com a revisão de engenharia e a de segurança ligadas a cada história | F16, F17 |
| C10 | O Dual-Track lança os agentes de cada cartão, e não só deixa o comando no terminal. A regra 2 do CLAUDE.md muda junto com o cartão que construir isso (C31) | F18 |
| C11 | O código é aberto, sob a licença MIT, e recebe contribuições de outras pessoas | F20, F21 |
| C12 | O backlog do produto continua no mapa, que o app lê. As issues são a porta de entrada de quem contribui, e a proposta aceita vira cartão com o número da issue | F22 |
| C13 | Um projeto real construído pelo método se organizou de outro jeito: uma worktree por tarefa, um quadro de tarefas fora do git (dono, notas, tarefa largada, diário de eventos, perguntas ao dono e achados de um supervisor), títulos numerados no mapa, cenários em lista e a UML em Mermaid. Aberto no painel em 2026-12-09, mostrou o Kanban vazio, o story map vazio, nenhum cenário e os oito frames como falta | F24, leitura do projeto em 2026-12-09 |
| C14 | O painel se adapta ao formato do projeto, e não o contrário. Ele lê o andamento de onde o projeto já registra (o diário da onda, um quadro de tarefas, os PRs, o git) e mostra de que fonte veio cada estado | F25 |

### Suposições

| | Suposição | Fonte |
|---|---|---|
| S1 | Outras pessoas que orquestram agentes têm a mesma dor | Inferência, n=1 |
| S2 | Ver o agente mover o Kanban devolve o controle a quem revisa | Discovery antigo, S-02 |
| S3 | Um projeto qualquer cabe no formato do mapa (revisão, ondas, story map) depois do diagnóstico. Refutada em 2026-12-09 pela C13: o projeto seguiu o método e não coube, e a resposta é ler o formato dele (C14) | Inferência |
| S4 | O Claude monta os documentos de um projeto existente sem inventar requisito, se o pedido mandar marcar o que é hipótese | Inferência |
| S5 | Os arquivos internos do Claude Code (o registro das sessões e os subagentes) ficam estáveis entre as versões | O vAgents lê os mesmos |
| S6 | Travar o "pronto" pelos cenários diferencia o Dual-Track das ferramentas parecidas | Estudo do roteiro, de Conductor, Vibe Kanban, Claude Squad e outras |
| S7 | Os achados da revisão de engenharia e os da segurança cabem num formato só (onde, prova, ação, severidade, lote), gravado pelo workflow no diário | Inferência |

### Dúvidas

| | Dúvida | Fonte |
|---|---|---|
| D1 | O Dual-Track é só do dono ou vira produto para outras pessoas? Respondida em 2026-12-04 pela C11. Se há público além do dono continua sendo a P6 | S1 |
| D2 | Além do Claude Code, que IAs entram no diagnóstico (Codex, Antigravity)? | F12 |
| D3 | O mapa das sessões com zoom vale o espaço, ou a grade basta? | F4, F8 |
| D4 | "Modificar as cores" quer dizer só a confiança, ou uma cor livre por cartão? | F11 |
| D5 | O limite de trabalho em andamento é de 3 histórias e 3 PRs, ou de 2 por coluna, como no discovery antigo? | Discovery antigo, D-01 |
| D6 | Quando o repositório for para o GitHub, o mapa continua no arquivo ou vai para as issues? Respondida em 2026-12-04 pela C12 | Inferência |
| D7 | O quadro de construção daquele projeto vira o formato que o método recomenda para várias sessões ao mesmo tempo, ou fica como uma das variações que o painel reconhece? | C13 |
| D8 | Quando o painel não reconhece o formato, a pessoa aponta na tela onde está cada coisa, guardado no app, ou o projeto declara isso num arquivo dele? | F25, RNF-03 |

## Premissas

As importantes e sem evidência são as primeiras a testar.

| | Premissa | Tipo | Importância | Evidência | Como testar |
|---|---|---|---|---|---|
| P1 | Abrir a pasta e acompanhar sozinho resolve o "me sinto perdido" | Desejo | Alta | Média (F1, F6, F10) | O dono abre três projetos, um deles sem documentos, e diz se achou o que procurava sem perguntar |
| P2 | O diagnóstico com o Claude monta documentos que o dono aceita com poucas correções | Factibilidade | Alta | Nenhuma | Rodar num projeto sem documentos e contar as correções do dono |
| P3 | Corrigir o cartão na tela é mais rápido que pedir ao Claude no terminal | Desejo | Média | Fraca (F11) | Contar as edições pela tela e pelo terminal em duas semanas |
| P4 | Os arquivos internos do Claude Code são estáveis o bastante para ler | Factibilidade | Alta | Média (S5) | Conferir a leitura das sessões a cada versão nova do Claude Code |
| P5 | O mapa das sessões com zoom ajuda mais que a grade | Desejo | Baixa | Nenhuma | Perguntar ao dono antes de construir (D3) |
| P6 | Há público além do dono | Viabilidade | Baixa | Nenhuma | Contar as issues, os PRs e as pessoas de fora que contribuem nos três meses depois da abertura do código (C11) |
| P7 | Ver os achados da revisão e da segurança por história, abertos no arquivo e na linha, faz o dono validar mais rápido e com menos risco | Desejo | Alta | Nenhuma | Comparar o tempo entre o PR aberto e o merge de uma onda com e sem a vista dos achados |
| P8 | Conferir o diff pelos caminhos que ele toca acerta a trilha da história sem perguntar à IA | Factibilidade | Média | Fraca (a regra já está no mapa) | Rodar a conferência nas ondas 6 a 9 e comparar com a trilha escrita em cada história |

## É, não é, faz, não faz (proposta, a confirmar pelo dono)

| É | Não é |
|---|---|
| Um app de desktop local que acompanha um projeto feito com agentes | Serviço na nuvem que guarda os arquivos do projeto |
| Duas visões do mesmo projeto, requisitos e desenvolvimento | Editor de código ou IDE |
| Um painel ligado ao git, ao registro do andamento que o projeto já usa (o diário da onda, um quadro de tarefas, os PRs) e às sessões do Claude | Kanban solto, desconectado do código e dos testes |
| | Um agente que escreve o código por conta própria |

| Faz | Não faz |
|---|---|
| Abre a pasta e acha o git, as branches, as worktrees e as sessões | Escrever código ele mesmo no projeto observado (quem escreve é o agente que ele lança, numa worktree) |
| Diagnostica o projeto e deixa no terminal o pedido para o Claude montar o que falta | Gravar documento sem a pessoa salvar na tela |
| Mostra os requisitos e deixa corrigir os cartões do mapa | Dar como pronto o que o diário e o git não dizem |
| Mostra as sessões, os agentes e quem espera, e avisa | Mandar o projeto para outro serviço além da IA que a pessoa já usa |
| Mostra o Kanban do projeto, os testes e o código de cada história | Mexer na main sem passar por worktree e aprovação humana |
| Lê o andamento e os documentos no formato que o projeto já usa (proposta, O7) | Pedir ao projeto que mude de formato para aparecer no painel |
| Mostra o rigor do projeto, o que falta para cada história ficar pronta e os achados da revisão e da segurança (proposta) | Dar como revisado ou seguro o que nenhuma revisão ou auditoria olhou |
| Lança o agente de cada cartão numa worktree própria, com o contexto da história (C10) | Lançar agente para história que não passou na Definition of Ready |

## O rigor

O rigor de um projeto vem de dois eixos. A zona diz quanto se sabe do problema e da tecnologia, e a letra diz o que um defeito põe em risco (C, conforto; D, dinheiro discricionário; E, dinheiro essencial; L, vida ou dado sensível). A letra decide que verificações cada história precisa antes do pronto.

| Eixo | O Dual-Track | Por quê |
|---|---|---|
| Zona | Complexa | Os requisitos mudam a cada conversa com o dono, e a leitura dos arquivos internos do Claude Code é incerta (P4) |
| Letra | D, desde 2026-12-04 | Era C enquanto rodava só na máquina do dono. Com o código aberto (C11), o app roda na máquina de outras pessoas, que é o gatilho que esta linha previa. Continua sem conta e sem dinheiro, mas um defeito no terminal ou na gravação atinge o projeto de quem usa, e a letra D pede uma auditoria rápida de segurança antes de cada lançamento |
| Parte mais crítica | O terminal integrado e a gravação nos documentos | O terminal roda comandos de verdade, e a gravação mexe no projeto observado. As histórias que tocam essas partes são da trilha crítica |

## Regras de negócio

| ID | Regra | Fonte | Cenário |
|---|---|---|---|
| RN-01 | A história só fica feita quando o PR dela entrou na main | README, Kanban de seis colunas | Teste do Kanban |
| RN-02 | Cenário aprovado é o que o diário diz que passou, e o que não tem teste automático aparece como "conferir na mão" | CLAUDE.md, regra 5 | Teste da telemetria |
| RN-03 | A cor do cartão é a confiança, verde quando se sabe fazer, amarela com uma dúvida a tirar e vermelha com incerteza grande | Convenção do mapa, F11 | H8.3 |
| RN-04 | A onda tem até 3 cartões, esforço somado até 5 (E vale 1, EE vale 2, EEE vale 3), pelo menos 4 $ e 4 ♥ e no máximo 1 vermelho | Sequenciador da Lean Inception | H8.2, H8.3 |
| RN-05 | O painel grava no mapa só a edição que a pessoa salvou, só as linhas que ela muda e só se o arquivo não mudou desde a leitura; na resposta a uma pergunta do quadro, só a linha da resposta e só se a pergunta não mudou (RN-22, UC29) | CLAUDE.md, regra 2, F11 | H8.2 |
| RN-06 | Só reabre um projeto que já foi aberto pela janela de escolher pasta | Segurança da ponte com a tela | Teste do projeto aberto |
| RN-07 | A sessão sem trabalhar e sem mudar de estado há mais de 1 h fica quieta e sai do sino e do Dock | C13 | Teste das sessões |
| RN-08 | A história da trilha crítica só passa da revisão quando a revisão de engenharia e a de segurança rodaram e cada achado foi consertado ou respondido. Sem o registro delas no diário, a história aparece como "conferir na mão" (proposta) | F17, Definition of Done | Onda 12 e 13 |
| RN-09 | A história leve cujo diff toca um caminho crítico sobe de trilha, e o cartão diz qual caminho | Convenção do mapa, "A trilha de cada história" | Onda 11 |
| RN-17 | Todo estado no Kanban diz de que fonte veio (o diário da onda, o quadro de tarefas, o git, que inclui os PRs que entraram na base, e o mapa), e duas fontes que discordam aparecem as duas, sem o painel escolher uma em silêncio (proposta; as RN-10 a RN-16 vieram do mapa e do código e estão no documento de requisitos da UML, no PR #9) | F25, RNF-04 | Onda 15 |

## Requisitos não funcionais

| ID | Atributo | Requisito | Fonte | Critério mínimo | Como se verifica |
|---|---|---|---|---|---|
| RNF-01 | Desempenho | A janela não congela | CLAUDE.md, regra 3 | Todo comando do Tauri que toca disco, git ou processo é assíncrono | Revisão do código e `cargo test` |
| RNF-02 | Desempenho | A leitura periódica não empilha | CLAUDE.md, regra 4 | Toda leitura periódica tem a guarda de "já estou lendo" | Revisão do código |
| RNF-03 | Segurança | O painel só lê o projeto observado, com a exceção da RN-05 | CLAUDE.md, regra 2 | Git com `--no-optional-locks`, e toda leitura nova da aba de leitura rápida tem teste do que passa e do que é barrado | `cargo test` |
| RNF-04 | Correção | A tela não inventa estado | CLAUDE.md, regra 5 | O que não se sabe aparece como pendente, desconhecido ou "conferir na mão", nunca como verde | Testes da telemetria |
| RNF-05 | Portabilidade | Nada fixo de uma onda, de uma história ou de uma pasta | CLAUDE.md, regras 1 e 9 | Nenhum caminho de projeto ou da máquina de quem desenvolve no código, e dado de exemplo só no modo navegador e nos testes | Revisão do código |
| RNF-06 | Manutenibilidade | Arquivo pequeno | CLAUDE.md, regra 7 | Nenhum arquivo passa de 400 linhas, e os que passam estão nas dívidas | Contagem de linhas |
| RNF-07 | Confiabilidade | Bug consertado não volta | CLAUDE.md, regra 6 | Todo conserto tem um teste que falhou antes pelo motivo do bug | Revisão do PR |
| RNF-08 | Usabilidade | A tela fala a língua de quem usa | CLAUDE.md, regra 8 | Todo texto de tela em português do Brasil | Revisão da tela |
| RNF-09 | Usabilidade | A tela é enxuta e tem os dois temas | F8 | Claro, escuro ou como o macOS, guardado no aparelho, com as cores só pelos tokens do tema | Conferência das telas nos dois temas |
| RNF-10 | Privacidade | O projeto não sai da máquina | É, não é | Nenhuma chamada de rede além do servidor de voz local e da IA que a pessoa abre no terminal | Revisão do código |

## Métricas (propostas, a confirmar pelo dono)

| Hipótese | Sinal | Métrica e meta |
|---|---|---|
| O dono deixa de se sentir perdido (P1) | Sucesso na tarefa | Em duas semanas, o dono acha o estado de qualquer projeto aberto sem perguntar, e não abre um terminal só para saber se uma sessão terminou |
| O diagnóstico monta o que falta (P2) | Sucesso na tarefa | Num projeto sem documentos, uma rodada do Claude deixa o diagnóstico todo pronto, e o dono corrige menos de 1 em cada 5 cartões |
| Ninguém fica esperando (J3) | Engajamento | Nenhuma sessão espera o dono mais de 10 minutos sem que o sino ou a notificação tenham avisado |
| A IA entrega sem surpresa (P7) | Sucesso na tarefa | Nas ondas que o painel deu como verificadas, nenhum achado de revisão ou de segurança aparece depois do merge |
