// O diagnóstico do projeto aberto: o que ele já tem para ser acompanhado e o que falta, com o
// botão que deixa no terminal o pedido para o Claude ler o projeto e montar o que falta.

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, CircleDashed, CircleDot, CircleHelp, ScanEye, Sparkles } from "lucide-react";
import { temMarkdownNaRaiz, type Projeto, type WorktreeEntry } from "../../services/tauriBridge";
import { diagnosticar, pedidoDoDiagnostico, podePedir, rotuloDoPedido, type EstadoDoItem } from "../../lib/diagnostico";
import { contarUml, type UmlDoProjeto } from "../../services/uml";
import { useAndamentoDoGit } from "../painel/useAndamentoDoGit";
import { useDocumentosDoProjeto } from "../requisitos/useDocumentosDoProjeto";
import { Janela } from "./Janela";

const ICONE: Record<EstadoDoItem, { Icone: typeof CheckCircle2; cor: string }> = {
  pronto: { Icone: CheckCircle2, cor: "text-emerald-400" },
  falta: { Icone: CircleDashed, cor: "text-amber-400" },
  "noutro formato": { Icone: CircleDot, cor: "text-indigo-300" },
  reconhecido: { Icone: ScanEye, cor: "text-sky-300" },
  desconhecido: { Icone: CircleHelp, cor: "text-zinc-500" },
};

function IconeDoEstado({ estado }: { estado: EstadoDoItem }) {
  const { Icone, cor } = ICONE[estado];
  return <Icone className={`w-4 h-4 mt-px shrink-0 ${cor}`} aria-label={estado} />;
}

interface Props {
  projeto: Projeto;
  repoPath: string | null;
  worktrees: WorktreeEntry[];
  onFechar: () => void;
  onMontarComOClaude: (pedido: string) => void;
}

export function DiagnosticoDoProjeto({ projeto, repoPath, worktrees, onFechar, onMontarComOClaude }: Props) {
  const { produto, mapa, lido } = useDocumentosDoProjeto(repoPath);
  const [temClaudeMd, setTemClaudeMd] = useState<boolean | null>(null);
  useEffect(() => {
    setTemClaudeMd(null);
    let montado = true;
    void temMarkdownNaRaiz("CLAUDE.md", repoPath).then((tem) => montado && setTemClaudeMd(tem));
    return () => {
      montado = false;
    };
  }, [repoPath]);
  const andamento = useAndamentoDoGit(true, repoPath);
  const [uml, setUml] = useState<UmlDoProjeto | null>(null);
  useEffect(() => {
    setUml(null);
    let montado = true;
    void contarUml(repoPath).then((lida) => montado && setUml(lida));
    return () => {
      montado = false;
    };
  }, [repoPath]);

  const atual = worktrees.find((w) => w.path === repoPath);
  const entrada = useMemo(
    () => ({
      nome: projeto.nome,
      worktrees: worktrees.filter((w) => w.branch || w.head).length,
      branch: atual?.branch ?? "",
      temClaudeMd,
      produto,
      mapa,
      lido,
      ondas: [...new Set(worktrees.map((w) => w.wave_id).filter(Boolean))],
      andamento,
      uml,
    }),
    [projeto.nome, worktrees, atual?.branch, temClaudeMd, produto, mapa, lido, andamento, uml]
  );
  const itens = useMemo(() => diagnosticar(entrada), [entrada]);
  const pronto = podePedir(entrada);
  const contar = (estado: EstadoDoItem) => itens.filter((i) => i.estado === estado).length;
  const resumo = [
    `${contar("pronto")} de ${itens.length} prontos`,
    contar("reconhecido") ? `${contar("reconhecido")} reconhecidos` : "",
    contar("noutro formato") ? `${contar("noutro formato")} noutro formato` : "",
  ].filter(Boolean);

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
            disabled={!pronto}
            onClick={() => onMontarComOClaude(pedidoDoDiagnostico(projeto.nome, itens))}
            className="shrink-0 h-8 px-3 rounded-md flex items-center gap-1.5 text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-500 cursor-pointer disabled:opacity-50 disabled:cursor-default disabled:hover:bg-indigo-600"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {pronto ? rotuloDoPedido(itens) : "Lendo o projeto..."}
          </button>
        </>
      }
    >
      <p className="text-xs text-zinc-400 leading-relaxed">
        {pronto ? resumo.join(" · ") : "Lendo os documentos..."}
        <span className="text-zinc-600"> · {atual?.name ?? projeto.nome}</span>
      </p>
      <ul className="mt-3 space-y-1">
        {itens.map((i) => (
          <li key={i.id} className="flex items-start gap-2.5 rounded-md px-2 py-1.5 hover:bg-elevado">
            <IconeDoEstado estado={i.estado} />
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
