// O documento da UML legível (UC25): os títulos, as tabelas, as listas e os blocos de código do
// Markdown, montados em React, sem HTML de fora. O link para outro arquivo do projeto abre ele na
// aba Código; o endereço da internet fica só como texto, porque o painel não chama a rede.

import { Fragment, useContext } from "react";
import { blocosDoMarkdown, caminhoDoLink, pedacosDaLinha, type Bloco } from "../../../lib/uml/markdown";
import { AbrirNoDocumento } from "../Referencias";

function Linha({ texto, documento }: { texto: string; documento: string }) {
  const abrir = useContext(AbrirNoDocumento);
  return (
    <>
      {pedacosDaLinha(texto).map((p, i) => {
        if (p.tipo === "negrito") return <strong key={i} className="font-semibold text-zinc-100">{p.texto}</strong>;
        if (p.tipo === "codigo") return <code key={i} className="px-1 rounded bg-elevado font-mono text-[0.92em]">{p.texto}</code>;
        if (p.tipo === "texto") return <Fragment key={i}>{p.texto}</Fragment>;
        const caminho = caminhoDoLink(documento, p.alvo);
        if (!caminho || !abrir) return <span key={i} title={p.alvo} className="underline decoration-dotted">{p.texto || p.alvo}</span>;
        return (
          <button key={i} type="button" title={caminho} onClick={() => abrir(caminho, 1)} className="text-indigo-300 hover:underline cursor-pointer">
            {p.texto || caminho}
          </button>
        );
      })}
    </>
  );
}

const TITULOS = ["text-base", "text-sm", "text-[13px]", "text-xs", "text-xs", "text-xs"];

function BlocoNaTela({ bloco, documento, mermaidRecolhido }: { bloco: Bloco; documento: string; mermaidRecolhido: boolean }) {
  switch (bloco.tipo) {
    case "titulo":
      return <p className={`${TITULOS[bloco.nivel - 1]} font-semibold text-zinc-100 pt-2`}><Linha texto={bloco.texto} documento={documento} /></p>;
    case "paragrafo":
      return <p className="leading-relaxed"><Linha texto={bloco.texto} documento={documento} /></p>;
    case "citacao":
      return <p className="text-[11px] text-zinc-500 border-l-2 border-borda pl-2 leading-snug"><Linha texto={bloco.texto} documento={documento} /></p>;
    case "regua":
      return <hr className="border-borda" />;
    case "lista": {
      const Lista = bloco.ordenada ? "ol" : "ul";
      return (
        <Lista className={`${bloco.ordenada ? "list-decimal" : "list-disc"} pl-5 space-y-0.5`}>
          {bloco.itens.map((item, i) => <li key={i}><Linha texto={item} documento={documento} /></li>)}
        </Lista>
      );
    }
    case "tabela":
      return (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr>{bloco.cabecalho.map((c, i) => <th key={i} className="border border-borda px-2 py-1 text-left font-semibold text-zinc-200 bg-elevado"><Linha texto={c} documento={documento} /></th>)}</tr>
            </thead>
            <tbody>
              {bloco.linhas.map((linha, i) => (
                <tr key={i}>{linha.map((c, j) => <td key={j} className="border border-borda px-2 py-1 align-top"><Linha texto={c} documento={documento} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "codigo": {
      const codigo = <pre className="p-2 rounded bg-elevado font-mono text-[11px] overflow-x-auto whitespace-pre">{bloco.texto}</pre>;
      if (bloco.linguagem !== "mermaid" || !mermaidRecolhido) return codigo;
      return (
        <details>
          <summary className="text-[11px] text-zinc-500 cursor-pointer">O Mermaid, a fonte da imagem</summary>
          {codigo}
        </details>
      );
    }
  }
}

interface Props {
  texto: string;
  /** O caminho do documento, para resolver os links relativos. */
  documento: string;
  /** Com a imagem na tela, o Mermaid fica recolhido. */
  mermaidRecolhido: boolean;
}

export function MarkdownNaTela({ texto, documento, mermaidRecolhido }: Props) {
  const blocos = blocosDoMarkdown(texto);
  // O primeiro título já está no cabeçalho do documento.
  const primeiro = blocos.findIndex((b) => b.tipo === "titulo" && b.nivel === 1);
  return (
    <div className="space-y-2 text-xs text-zinc-300 select-text">
      {blocos.map((b, i) => (i === primeiro ? null : <BlocoNaTela key={i} bloco={b} documento={documento} mermaidRecolhido={mermaidRecolhido} />))}
    </div>
  );
}
