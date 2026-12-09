// O documento da UML legível (UC25): os títulos, as tabelas, as listas e os blocos de código do
// Markdown, montados em React, sem HTML de fora. O link para outro arquivo do projeto abre ele na
// aba Código, e o link de imagem abre a imagem numa janela; o endereço da internet fica só como
// texto, porque o painel não chama a rede.

import { createContext, Fragment, useContext } from "react";
import { blocosDoMarkdown, caminhoDoLink, eImagem, pedacosDaLinha, type Bloco } from "../../../lib/uml/markdown";
import { AbrirNoDocumento } from "../Referencias";

const AbrirImagem = createContext<((caminho: string) => void) | null>(null);

function Linha({ texto, documento }: { texto: string; documento: string }) {
  const abrirNoCodigo = useContext(AbrirNoDocumento);
  const abrirImagem = useContext(AbrirImagem);
  return (
    <>
      {pedacosDaLinha(texto).map((p, i) => {
        if (p.tipo === "negrito") return <strong key={i} className="font-semibold text-zinc-100">{p.texto}</strong>;
        if (p.tipo === "codigo") return <code key={i} className="px-1 rounded bg-elevado font-mono text-[0.92em]">{p.texto}</code>;
        if (p.tipo === "texto") return <Fragment key={i}>{p.texto}</Fragment>;
        const caminho = caminhoDoLink(documento, p.alvo);
        const abrir = caminho && eImagem(caminho) ? (abrirImagem ? (c: string) => abrirImagem(c) : null) : abrirNoCodigo;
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
  /** Se cada bloco Mermaid, na ordem, tem a imagem na tela: o que tem fica recolhido. */
  diagramaTemImagem: boolean[];
  /** Sem ele, o link de imagem fica como texto. */
  onAbrirImagem?: (caminho: string) => void;
}

export function MarkdownNaTela({ texto, documento, diagramaTemImagem, onAbrirImagem }: Props) {
  const blocos = blocosDoMarkdown(texto);
  // O primeiro título já está no cabeçalho do documento.
  const primeiro = blocos.findIndex((b) => b.tipo === "titulo" && b.nivel === 1);
  let diagrama = 0;
  return (
    <AbrirImagem.Provider value={onAbrirImagem ?? null}>
      <div className="space-y-2 text-xs text-zinc-300 select-text">
        {blocos.map((b, i) => {
          const recolhido = b.tipo === "codigo" && b.linguagem === "mermaid" && diagramaTemImagem[diagrama++] === true;
          return i === primeiro ? null : <BlocoNaTela key={i} bloco={b} documento={documento} mermaidRecolhido={recolhido} />;
        })}
      </div>
    </AbrirImagem.Provider>
  );
}
