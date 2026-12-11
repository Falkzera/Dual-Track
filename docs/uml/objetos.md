> **Estado:** em validação; a 0.4 revisada pelo agente revisor em 07/12/2026, a 0.5, com a sessão no cartão da tarefa, desfeita a pedido do dono, e a 0.6, com o destaque no cartão da tarefa, revisada pelo agente revisor em 10/12/2026, a validar pelo dono · **Versão:** 0.6 · **Data:** 10/12/2026 · **Origem:** as [classes](classes.md), as [classes das sessões](classes-sessoes-e-terminal.md) e as fichas UC19, UC23, UC12, UC13 e UC15

# Diagrama de objetos · Duas situações do projeto fictício "loja"

Os dados são fictícios, com a pasta `/p/loja` dos testes do repositório.

## 1. A história 3.1 está em construção na worktree da onda 3

O dono abre o Kanban (UC19, fluxo básico), que inclui a leitura da onda (UC23). No mapa, a história está escrita como `### H3.1 · Pôr um item no carrinho (C07) · trilha leve`, e o painel tira o "H" do id para casar com os passos do diário.

```mermaid
classDiagram
  direction LR
  class loja["loja : Projeto"]
  loja : nome = "loja"
  loja : raiz = "/p/loja"
  class wt3["wt3 : Worktree"]
  wt3 : caminho = "/p/loja-onda-3"
  wt3 : branch = "feat/onda-3"
  class d3["d3 : Diario"]
  d3 : pasta = "coverage/onda-3"
  class p1["p1 : Passo"]
  p1 : nome = "3.1-1-teste"
  p1 : fase = 1
  p1 : papel = "teste"
  p1 : inicioSha = "a1b2c3d"
  p1 : terminado = true
  p1 : shaDepois = "b2c3d4e"
  class p2["p2 : Passo"]
  p2 : nome = "3.1-2-construcao"
  p2 : fase = 2
  p2 : papel = "construcao"
  p2 : inicioSha = "b2c3d4e"
  p2 : terminado = false
  p2 : /emAndamento = true
  class o3["o3 : Onda"]
  o3 : numero = 3
  o3 : titulo = "O carrinho"
  o3 : estado = "agora"
  o3 : /esforco = 3
  o3 : /valor = 4
  o3 : /amor = 5
  o3 : /confianca = "verdes"
  class c07["c07 : Cartao"]
  c07 : codigo = "C07"
  c07 : esforco = "E"
  c07 : valor = "$$"
  c07 : amor = "♥♥♥"
  c07 : confianca = VERDE
  class c08["c08 : Cartao"]
  c08 : codigo = "C08"
  c08 : esforco = "EE"
  c08 : valor = "$$"
  c08 : amor = "♥♥"
  c08 : confianca = VERDE
  class h31["h31 : Historia"]
  h31 : id = "3.1"
  h31 : titulo = "Pôr um item no carrinho"
  h31 : trilha = LEVE
  h31 : /coluna = CONSTRUCAO
  class cen1["cen1 : Cenario"]
  cen1 : nome = "o item entra no carrinho"
  cen1 : /estado = FALHOU
  class r1["r1 : RegistroDoCenario"]
  r1 : estado = VERMELHO
  r1 : motivo = "o teste veio antes do código"
  class cen2["cen2 : Cenario"]
  cen2 : nome = "o carrinho cheio avisa"
  cen2 : /estado = CONFERIR_NA_MAO
  class r2["r2 : RegistroDoCenario"]
  r2 : estado = SEM_TESTE
  r2 : motivo = "o aviso é visual e se confere na tela"
  loja -- wt3
  wt3 -- d3
  d3 -- o3
  d3 -- p1
  d3 -- p2
  p1 -- h31
  p2 -- h31
  p1 -- r1
  r1 -- cen1
  p1 -- r2
  r2 -- cen2
  h31 -- cen1
  h31 -- cen2
  h31 -- c07
  o3 -- h31
  o3 -- c07
  o3 -- c08
```

### A conferência

- **A coluna.** O `p2` começou e não terminou, então é o passo em andamento, da fase 2, e a história fica em Construção (RN-14). O `p1`, da fase 1, já terminou, e o `p2` começou no commit em que o `p1` parou.
- **Os cenários.** Só o passo de teste registra cenários. O `r1` diz `vermelho`, e o `cen1` fica FALHOU porque a construção (`p2`) ainda não gravou a suíte verde; quando gravar, ele passa a PASSOU. O `r2` diz `sem-teste`, e o `cen2` fica CONFERIR_NA_MAO, mesmo depois da suíte verde (RN-02). Se o `p1` não tivesse registrado o `cen2`, ele não apareceria no inspetor, porque a história já tem um cenário registrado (R12 da [lista de reavaliação](README.md)). Só a história sem nenhum registro mostra os cenários do mapa como pendentes.
- **A conta da onda 3** (RN-04). São 2 cartões (até 3). O esforço é E + EE = 1 + 2 = 3 (até 5). O valor é $$ + $$ = 2 + 2 = 4 (pelo menos 4). O valor para quem usa é ♥♥♥ + ♥♥ = 3 + 2 = 5 (pelo menos 4). Nenhum vermelho (no máximo 1) e nenhum amarelo (nunca 3 amarelos ou vermelhos juntos), e a confiança da onda é "verdes". Nenhuma regra quebrada.
- **A onda e o cartão sem história.** A onda 3 está marcada "agora" no mapa, e o `c08` ainda não virou história, então ele vai para a fila do Kanban (UC19, passo 5). No mapa com a seção "As ondas por tema", uma onda que não estivesse "agora" nem "em seguida" não entraria na fila. Sem essa seção, entra toda onda que a tabela não dá como feita (UC19, 5a).

## 2. A sessão da onda 3 espera uma permissão enquanto o workflow constrói

A vigia lê as sessões (UC15, passos 2 a 5), e o dono as vê na aba Sessões (UC12, passo 4). O Kanban destaca o cartão da tarefa em que cada uma trabalha (UC19, passo 6, RN-23).

```mermaid
classDiagram
  direction LR
  class s1["s1 : Sessao"]
  s1 : id = "a1b2"
  s1 : pasta = "/p/loja-onda-3"
  s1 : titulo = "Construir o carrinho"
  s1 : estado = ESPERANDO_VOCE
  s1 : segundosNoEstado = 5
  s1 : esperandoPor = "uma permissão"
  s1 : /quieta = false
  class arr["arr : Arrumacao"]
  arr : nome = "Carrinho"
  arr : cor = ROSA
  arr : grupo = "Pagamento"
  class wf["wf : Workflow"]
  wf : fase = "construcao"
  wf : feitos = 1
  wf : falhos = 0
  class ag["ag : AgenteDeWorkflow"]
  ag : rotulo = "construcao 3.1"
  ag : rodando = true
  class ac["ac : Acao"]
  ac : ferramenta = "Edit"
  ac : alvo = "src/carrinho.ts"
  ac : rodando = true
  class wt3["wt3 : Worktree"]
  wt3 : caminho = "/p/loja-onda-3"
  class h31["h31 : Historia"]
  h31 : id = "3.1"
  h31 : /coluna = CONSTRUCAO
  class av["av : Aviso"]
  av : tipo = ESPERANDO
  av : motivo = "Esperando uma permissão"
  class aj["aj : Ajustes"]
  aj : tema = ESCURO
  aj : avisar = true
  aj : som = false
  s1 -- wt3
  s1 -- arr
  h31 -- wt3
  s1 -- wf
  wf -- ag
  ag -- ac
  ag -- wt3
  s1 -- av
```

### A conferência

- **O aviso.** Na leitura anterior, `s1` trabalhava. Agora espera uma permissão, então gera um aviso de espera, o `av`. Não houve outro aviso de espera dela nos últimos 30 s (RN-11). Ela mudou de estado há 5 s e tem o agente do workflow rodando, então não está quieta (RN-07, que pede mais de 1 h no mesmo estado, sem trabalhar e sem agente rodando).
- **A notificação.** O `aj` tem `avisar = true`, então a notificação vai ao macOS, com o título "loja-onda-3", o nome da pasta da sessão, e o corpo "Esperando uma permissão". Como `som = false`, ela vai sem som (UC15, passo 4). O Dock passa a mostrar 1.
- **O cartão.** O cartão da `s1` mostra "Carrinho", com o título "Construir o carrinho" embaixo, em rosa, no grupo "Pagamento", antes do grupo da worktree (UC13). No Kanban, o cartão da `h31`, a única história em andamento da `wt3`, fica âmbar, com o ponto pulsando e "Esperando você", porque a `s1`, que roda na `wt3`, espera o dono (situação 1, RN-23). O destaque é derivado: não há associação entre a sessão e a história, só as duas com a worktree.
- **A árvore.** A sessão espera o dono, e o agente do workflow continua rodando em segundo plano: o `ag` edita `src/carrinho.ts`, e é esse o passo que a árvore mostra. A ação `ac` é do agente, e não da sessão.
- **O nome na notificação.** O motivo do `av` não leva o nome "Carrinho", que fica só na tela ("Fora do escopo" da H9.1).

## Pontos a validar

- Os motivos dos registros foram escritos aqui. O diário real grava o motivo que o agente de teste devolve.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 07/12/2026 | Primeira versão, com duas situações das fichas |
| 0.2 | 07/12/2026 | Revisão do agente revisor, 7 ajustes: o registro com o valor do diário, o `cen2` registrado sem teste (o cenário sem registro some do inspetor), a história ligada à onda, a onda marcada "agora", o motivo de a sessão não estar quieta, a regra dos amarelos e o título da notificação |
| 0.3 | 07/12/2026 | Segunda rodada do agente revisor, aprovado; a fila do mapa sem a seção dos temas |
| 0.4 | 09/12/2026 | Só as referências à UC19 (passo 5 e 5a), renumerada na onda 15 |
| 0.5 | 09/12/2026 | Onda 18 (H18.1): a sessão aparece no Kanban, no cartão da tarefa em que trabalha (RN-23), e a `s1`, no cartão da `h31` |
| 0.5 | 09/12/2026 | Revisão do agente revisor: o retrato concreto, com a `s1` ligada à `h31` |
| 0.6 | 10/12/2026 | Onda 18 (H18.3, F32): a `s1` aparece na aba Sessões, no grupo dela, e o cartão da `h31` fica âmbar no Kanban (RN-23); pela revisão do agente revisor, a `h31` ligada à `wt3`, e não à `s1`, porque as classes não têm associação entre a sessão e a história |
