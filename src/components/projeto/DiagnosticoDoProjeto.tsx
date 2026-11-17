// O diagnóstico do projeto aberto: o que ele já tem para ser acompanhado e o que falta, com o
// botão que deixa no terminal o pedido para o Claude ler o projeto e montar o que falta.

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, CircleDashed, Sparkles } from "lucide-react";
import { temMarkdownNaRaiz, type Projeto, type WorktreeEntry } from "../../services/tauriBridge";
import { diagnosticar, pedidoDoDiagnostico } from "../../lib/diagnostico";
import { useDocumentosDoProjeto } from "../requisitos/useDocumentosDoProjeto";
import { Janela } from "./Janela";

interface Props {
  projeto: Projeto;
  repoPath: string | null;
  worktrees: WorktreeEntry[];
  onFechar: () => void;
  onMontarComOClaude: (pedido: string) => void;
}

export function DiagnosticoDoProjeto({ projeto, repoPath, worktrees, onFechar, onMontarComOClaude }: Props) {
  const { produto, mapa, lido } = useDocumentosDoProjeto(repoPath);
  const [temClaudeMd, setTemClaudeMd] = useState(false);
  useEffect(() => {
    void temMarkdownNaRaiz("CLAUDE.md", repoPath).then(setTemClaudeMd);
  }, [repoPath]);

  const atual = worktrees.find((w) => w.path === repoPath);
  const itens = useMemo(
    () =>
      diagnosticar({
        nome: projeto.nome,
        worktrees: worktrees.filter((w) => w.branch || w.head).length,
        branch: atual?.branch ?? "",
        temClaudeMd,
        produto,
        mapa,
      }),
    [projeto.nome, worktrees, atual?.branch, temClaudeMd, produto, mapa]
  );
  const prontos = itens.filter((i) => i.ok).length;

  return (
    <Janela
      titulo={`Diagnóstico de ${projeto.nome}`}
      onFechar={onFechar}
      rodape={
        <>
          <p className="text-[11px] text-zinc-500 leading-snug mr-auto">
            O pedido fica pronto no terminal. Confira e aperte Enter: o Claude lê o projeto e mostra o plano antes de escrever.
          </p>
          <button
            type="button"
            onClick={() => onMontarComOClaude(pedidoDoDiagnostico(projeto.nome, itens))}
            className="shrink-0 h-8 px-3 rounded-md flex items-center gap-1.5 text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-500 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {prontos === itens.length ? "Pedir ao Claude para conferir" : "Montar o que falta com o Claude"}
          </button>
        </>
      }
    >
      <p className="text-xs text-zinc-400 leading-relaxed">
        {lido ? `${prontos} de ${itens.length} prontos` : "Lendo os documentos..."}
        <span className="text-zinc-600"> · {atual?.name ?? projeto.nome}</span>
      </p>
      <ul className="mt-3 space-y-1">
        {itens.map((i) => (
          <li key={i.id} className="flex items-start gap-2.5 rounded-md px-2 py-1.5 hover:bg-elevado">
            {i.ok ? (
              <CheckCircle2 className="w-4 h-4 mt-px shrink-0 text-emerald-400" />
            ) : (
              <CircleDashed className="w-4 h-4 mt-px shrink-0 text-amber-400" />
            )}
            <div className="min-w-0">
              <div className="text-xs text-zinc-200">{i.rotulo}</div>
              <div className="text-[11px] text-zinc-500 leading-snug">{i.detalhe}</div>
            </div>
          </li>
        ))}
      </ul>
    </Janela>
  );
}
