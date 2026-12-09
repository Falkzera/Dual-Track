> **Estado:** rascunho, revisado pelo agente revisor em 09/12/2026, a validar pelo dono · **Versão:** 0.2 · **Data:** 09/12/2026 · **Origem:** C53, F23, F27, F28 e F29, a história H17.1 do mapa · **Diagrama:** [Decidir o que construir](diagrama-decidir-o-que-construir.md)

# UC25 · Ver a UML do projeto

- **Identificação:** UC25
- **Caso de uso:** Ver a UML do projeto
- **Breve descrição:** O dono vê, na visão de Requisitos, a UML do projeto aberto: os documentos em Markdown dentro de `docs/` com um diagrama Mermaid ou a ficha de um caso de uso, agrupados por tipo, com o estado de validação e a versão de cada um, a imagem que o projeto gerou de cada diagrama e o documento legível. O painel não gera imagem nem desenha o Mermaid: mostra o que o projeto já tem.
- **Ator:** Dono do projeto
- **Prioridade:** Essencial
- **Pré-Condições:** um projeto aberto (UC01), com a pasta lida escolhida (UC02).
- **Pós-Condições:** o dono leu a UML do projeto; nada muda no projeto.
- **Pontos de extensão:** nenhum
- **Sequência Típica de Eventos (Fluxo Básico):**

| Ação do ator | Resposta do sistema |
|---|---|
| 1. Este caso de uso começa quando o Dono do projeto abre a aba UML na visão de Requisitos. | 2. O sistema procura, na pasta lida, os Markdown dentro de `docs/`, em qualquer subpasta, com um diagrama Mermaid ou a ficha de um caso de uso, sem seguir link simbólico e com os mesmos limites de fundura, de arquivos e de tamanho da contagem do diagnóstico (UC03). |
| | 3. De cada documento, o sistema tira o título, que é o primeiro título `#`; o estado e a versão, da linha de cabeçalho `**Estado:**` e `**Versão:**` do começo, a que começa com `>` ou `**`, fora de crases; o tipo, pelo título e pelo primeiro diagrama, depois do cabeçalho do Mermaid (casos de uso, ficha, classes, objetos, sequência, arquitetura ou outros); e as imagens. Cada bloco Mermaid tem a imagem dele ou nenhuma: a que o documento cita, ou a da pasta `imagens/` mais perto dele, com o nome do arquivo (`<nome>.png` ou `<nome>-1.png` para um diagrama só, `<nome>-1.png`, `<nome>-2.png` e assim por diante para vários), o PNG antes do SVG. As outras imagens que o documento cita aparecem depois. A ficha é a que tem a "Sequência Típica de Eventos" como título, item ou célula de tabela, e não só a frase num texto. |
| | 4. O sistema mostra os documentos por tipo, cada um com o estado, a versão e quantos diagramas estão sem imagem, e no topo quantos estão validados, em validação, em rascunho, com outro estado e sem estado. Enquanto a aba está aberta, relê a lista a cada 10 s, uma leitura de cada vez. |
| 5. O Dono do projeto escolhe um documento. | 6. O sistema mostra o título, o estado e a versão, as imagens na ordem e, embaixo, o documento legível, com os títulos, as tabelas, as listas e os blocos de código formatados. |
| 7. O Dono do projeto lê o documento e escolhe outro, e o fluxo volta ao passo 6, ou sai da aba. | |

- **Sequências Alternativas (Fluxos Alternativos):**

**2a. Não há nenhum documento de UML em `docs/`:**
1. O sistema mostra que não achou UML em `docs/` e lembra que o diagnóstico (UC03) diz o que falta.
2. O caso termina.

**2b. A leitura para no limite de arquivos:**
1. O topo diz "pelo menos" antes do número de documentos.
2. O fluxo segue no passo 3.

**3a. O documento não tem a linha de estado no começo:**
1. O documento aparece com o estado "sem estado", nunca como validado (RNF-04).
2. O fluxo segue no passo 3, no documento seguinte.

**3b. O link de imagem sai do projeto, passa por um link simbólico que aponta para fora dele, não é de imagem ou passa do tamanho máximo:**
1. A imagem não entra no documento e não é lida (RN-18).
2. O fluxo segue no passo 3.

**3c. A linha de estado diz que uma parte foi validada e outra está em validação ou a validar, como "validado na versão 0.2; a 0.4 está em validação":**
1. O documento aparece "em validação", porque a versão de agora ainda não foi validada, e o texto inteiro da linha fica à vista ao passar o mouse (RNF-04).
2. O fluxo segue no passo 3, no documento seguinte.

**3d. A linha de estado diz validado, mas cita uma versão que não é a do documento, ou segue com outra frase depois de um ";":**
1. O documento aparece "outro", com o texto inteiro da linha à vista, e nunca como validado (RNF-04).
2. O fluxo segue no passo 3, no documento seguinte.

**6a. Um diagrama do documento não tem imagem:**
1. O sistema mostra as imagens dos outros, o aviso de quais diagramas estão sem imagem e que o painel ainda não os desenha (C55), e deixa aberto o texto do Mermaid deles; o Mermaid do diagrama com imagem fica recolhido.
2. O fluxo segue no passo 7.

**6b. O Dono do projeto pede "Abrir o .md":**
1. O sistema abre o arquivo na aba Código, na primeira linha.
2. O caso termina.

**6c. O Dono do projeto clica numa imagem, ou num link de imagem do documento:**
1. O sistema abre a imagem no tamanho real, numa janela com rolagem. Ela é lida de novo quando o projeto a gera de novo.
2. O fluxo segue no passo 7, quando o dono fecha a janela.

- **Requisitos Não-Funcionais Específicos:**
  - A lista e cada imagem são lidas por comandos assíncronos, fora da thread principal (RNF-01), e a releitura nunca empilha (RNF-02).
  - O painel só lê o projeto observado: a imagem precisa estar dentro dele, depois de resolvido todo link simbólico (RNF-03, RN-18).
  - O estado que não se sabe aparece como "sem estado" (RNF-04), e o painel não chama a rede (RNF-10).

## Pontos a validar

- **O tipo pelo título e pelo diagrama.** "Objetos" e "classes" saem do título do documento, porque o Mermaid desenha os dois com o mesmo `classDiagram`. Um projeto que dê outro nome aos documentos cai em "outros".
- **A imagem pela pasta `imagens/`.** A convenção veio do projeto real construído pelo método, que gera a imagem de cada diagrama por um script (F29). Ela vira a recomendação do método para a UML ou fica como uma das variações que o painel reconhece?
- **A prioridade** foi proposta pelo $$$ e pelo ♥♥♥ do C53, que o dono ainda não confirmou.

## Histórico

| Versão | Data | O que mudou |
|---|---|---|
| 0.1 | 09/12/2026 | Primeira versão, da história H17.1 (C53) |
| 0.2 | 09/12/2026 | Revisão do agente revisor e decisões do desenvolvimento, a validar pelo dono: a imagem por diagrama, e não por documento (3 e 6a); a ficha pela estrutura (3); a linha de estado só no cabeçalho e o validado de outra versão como outro (3d); o tipo arquitetura, o estado outro e os sem imagem na lista (4); e o link de imagem na janela (6c) |
