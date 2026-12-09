// O tutorial: o caminho de quem abre o Dual-Track pela primeira vez, um passo por vez. Abre
// sozinho na primeira vez e fica no menu do projeto e nas boas-vindas.

import { useState } from "react";
import { BookOpen, FolderOpen, Kanban, ShieldCheck, Stethoscope, SquareTerminal } from "lucide-react";
import { Janela } from "./Janela";

const PASSOS = [
  {
    icone: FolderOpen,
    titulo: "Abra a pasta do projeto",
    texto: [
      "Como no VS Code, escolha a pasta de um projeto, novo, em andamento ou já pronto. Uma subpasta ou uma worktree abre o repositório inteiro.",
      "O Dual-Track acha sozinho o git, as branches, as worktrees e as sessões do Claude que rodam no projeto, e passa a acompanhar tudo. Os projetos abertos ficam no menu do canto esquerdo do topo.",
    ],
  },
  {
    icone: Stethoscope,
    titulo: "Faça o diagnóstico",
    texto: [
      "O diagnóstico diz o que o projeto já tem para ser acompanhado (o CLAUDE.md, o documento de produto, o mapa de histórias, as ondas, o story map e os cenários) e o que falta.",
      "Montar o que falta com o Claude deixa o pedido pronto no terminal. O Claude lê o código, os testes e o histórico do git, mostra o plano e escreve os documentos. O valor de negócio e o valor para quem usa são seus, e ele pergunta antes de fechar.",
    ],
  },
  {
    icone: BookOpen,
    titulo: "Os requisitos",
    texto: [
      "O Diamante mostra em que fase cada parte do discovery está. O Quadro mostra a oficina (matriz CSD, falas, persona, oportunidades e premissas) e o Story map mostra as atividades de quem usa, com uma onda por linha.",
      "Clique num cartão do story map para ver o que ele é, de onde veio e as histórias com os cenários, e para mudar o esforço, os valores, a confiança e a onda, ou apagar. Novo cartão cria um. Clique numa fonte, como F1b ou O3, para ver o trecho de onde ela saiu, e no arquivo:linha para abrir o documento ali.",
    ],
  },
  {
    icone: Kanban,
    titulo: "O desenvolvimento",
    texto: [
      "O Kanban junta as histórias de todas as worktrees, da fila do mapa até a feita, e mostra no cartão de cada tarefa o Claude que trabalha nela, com a árvore dos agentes e o passo de cada um. Um clique na sessão abre o detalhe dela ao lado.",
      "Testes mostra a fila e o resultado de cada teste. Código mostra a árvore de arquivos e o que mudou em cada um.",
    ],
  },
  {
    icone: SquareTerminal,
    titulo: "O terminal e os avisos",
    texto: [
      "O terminal (⌘`) é seu e roda na worktree que o painel lê. É por ele que o Claude trabalha no projeto.",
      "O sino mostra as sessões que esperam você, e o macOS avisa quando uma passa a esperar ou termina. A engrenagem tem o tema claro ou escuro e os avisos.",
    ],
  },
  {
    icone: ShieldCheck,
    titulo: "O que o painel faz e não faz",
    texto: [
      "O painel lê o projeto e não muda código. Ele só grava o mapa de histórias quando você salva, cria ou apaga um cartão na tela, e só se o arquivo não mudou desde a leitura.",
      "O que ele não sabe aparece como pendente ou desconhecido, nunca como pronto. A história só fica feita quando o mapa e o git dizem.",
    ],
  },
];

export function ComoUsar({ onFechar }: { onFechar: () => void }) {
  const [passo, setPasso] = useState(0);
  const atual = PASSOS[passo];
  const Icone = atual.icone;
  const ultimo = passo === PASSOS.length - 1;

  return (
    <Janela
      titulo="Como usar o Dual-Track"
      onFechar={onFechar}
      largura="max-w-lg"
      rodape={
        <>
          <div className="flex items-center gap-1.5 mr-auto">
            {PASSOS.map((p, i) => (
              <button
                key={p.titulo}
                type="button"
                onClick={() => setPasso(i)}
                title={p.titulo}
                className={`h-1.5 rounded-full cursor-pointer transition-all ${i === passo ? "w-5 bg-indigo-500" : "w-1.5 bg-borda-forte hover:bg-zinc-500"}`}
              />
            ))}
          </div>
          {passo > 0 && (
            <button
              type="button"
              onClick={() => setPasso((p) => p - 1)}
              className="h-8 px-3 rounded-md text-xs text-zinc-400 hover:text-zinc-200 hover:bg-elevado cursor-pointer"
            >
              Voltar
            </button>
          )}
          <button
            type="button"
            onClick={() => (ultimo ? onFechar() : setPasso((p) => p + 1))}
            className="h-8 px-3 rounded-md text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-500 cursor-pointer"
          >
            {ultimo ? "Começar" : "Próximo"}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-4 pt-1 min-h-[180px]">
        <div className="shrink-0 w-10 h-10 rounded-lg bg-elevado flex items-center justify-center">
          <Icone className="w-5 h-5 text-indigo-400" />
        </div>
        <div className="space-y-2.5">
          <div className="text-[11px] text-zinc-500">
            Passo {passo + 1} de {PASSOS.length}
          </div>
          <h3 className="text-base font-semibold text-zinc-100">{atual.titulo}</h3>
          {atual.texto.map((t) => (
            <p key={t} className="text-[13px] text-zinc-300 leading-relaxed">
              {t}
            </p>
          ))}
        </div>
      </div>
    </Janela>
  );
}
