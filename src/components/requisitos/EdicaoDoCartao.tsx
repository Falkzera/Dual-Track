// A edição de um cartão do mapa, ou um cartão novo quando não vem cartão: o que é, a atividade,
// a onda, o esforço, os dois valores e a confiança (que é a cor do cartão). Mostra a conta da
// onda depois da mudança e grava no mapa só as linhas que mudam, conferindo antes que o arquivo
// não mudou desde a leitura.

import { useMemo, useState, type ReactNode } from "react";
import type { CartaoRevisado, Doc } from "../../lib/requisitos/quadro";
import { revisaoDoMapa } from "../../lib/requisitos/quadro";
import { confiancaEmPartes, contaDaOnda, criarCartao, editarCartao, type Edicao } from "../../lib/requisitos/cartao";
import { gravarSeNaoMudou } from "../../services/documentos";
import { COR_DO_POSTIT } from "./nos";

interface Props {
  /** Sem cartão, o formulário cria um novo. */
  cartao?: CartaoRevisado;
  mapa: Doc;
  repoPath: string | null;
  atividades: string[];
  ondas: string[];
  onCancelar: () => void;
  onSalvo: (codigo: string) => void;
}

const CORES = [
  { id: "verde", rotulo: "Verde, sabemos fazer", cor: COR_DO_POSTIT.verde },
  { id: "amarela", rotulo: "Amarela, uma dúvida a tirar", cor: COR_DO_POSTIT.amarelo },
  { id: "vermelha", rotulo: "Vermelha, incerteza grande", cor: COR_DO_POSTIT.vermelho },
] as const;

function Escala({ simbolo, valor, onMudar }: { simbolo: string; valor: string; onMudar: (v: string) => void }) {
  return (
    <div className="inline-flex rounded-md border border-borda overflow-hidden">
      {[1, 2, 3].map((n) => {
        const v = simbolo.repeat(n);
        return (
          <button
            key={v}
            type="button"
            onClick={() => onMudar(v)}
            className={`px-2.5 py-1 font-mono text-[11px] cursor-pointer ${valor === v ? "bg-indigo-600 text-white" : "text-zinc-400 hover:bg-elevado"}`}
          >
            {v}
          </button>
        );
      })}
    </div>
  );
}

function Campo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="block text-[10px] font-medium uppercase tracking-wider text-zinc-500">{rotulo}</span>
      {children}
    </label>
  );
}

const entrada = "w-full rounded-md border border-borda bg-fundo px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500";

export function EdicaoDoCartao({ cartao, mapa, repoPath, atividades, ondas, onCancelar, onSalvo }: Props) {
  const partes = confiancaEmPartes(cartao?.confianca ?? "verde");
  const [cor, setCor] = useState<string>(partes.cor);
  const [nota, setNota] = useState(partes.nota);
  const [campos, setCampos] = useState({
    oQueE: cartao?.oQueE ?? "",
    atividade: cartao?.atividade ?? atividades[0] ?? "",
    onda: cartao?.onda ?? "",
    esforco: cartao?.esforco ?? "E",
    valor: cartao?.valor ?? "$",
    amor: cartao?.amor ?? "♥",
    origem: "",
  });
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState("");
  const mudar = (parte: Partial<typeof campos>) => setCampos((c) => ({ ...c, ...parte }));

  const edicao: Edicao & { origem: string } = { ...campos, confianca: nota.trim() ? `${cor}, ${nota.trim()}` : cor };
  const previa = useMemo(
    () => (cartao ? { ...editarCartao(mapa.texto, cartao.codigo, edicao), codigo: cartao.codigo } : criarCartao(mapa.texto, edicao)),
    [mapa.texto, cartao, JSON.stringify(edicao)] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const conta = useMemo(() => contaDaOnda([...revisaoDoMapa({ arquivo: "", texto: previa.texto }).values()], edicao.onda), [previa.texto, edicao.onda]);
  const mudou = previa.texto !== mapa.texto && (cartao !== undefined || Boolean(campos.oQueE.trim() && campos.onda.trim()));

  async function salvar() {
    setGravando(true);
    setErro("");
    try {
      if (!(await gravarSeNaoMudou(mapa, previa.texto, repoPath))) {
        setErro("O mapa mudou no disco desde a leitura, talvez por um agente. Em alguns segundos a tela relê o arquivo, e aí é só salvar de novo.");
        return;
      }
      onSalvo(previa.codigo);
    } catch (e) {
      setErro(String(e));
    } finally {
      setGravando(false);
    }
  }

  return (
    <div className="space-y-4">
      <Campo rotulo="O que é">
        <textarea
          rows={3}
          autoFocus={!cartao}
          value={campos.oQueE}
          onChange={(e) => mudar({ oQueE: e.target.value })}
          placeholder={cartao ? undefined : "O nome curto e um ponto, depois o que ele faz. Ex.: Atalho para abrir a pasta. Um botão no topo"}
          className={`${entrada} resize-y leading-relaxed`}
        />
      </Campo>

      {!cartao && (
        <Campo rotulo="De onde vem (as oportunidades e as falas)">
          <input value={campos.origem} onChange={(e) => mudar({ origem: e.target.value })} placeholder="Ex.: O1, F10" className={entrada} />
        </Campo>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Atividade">
          <select value={campos.atividade} onChange={(e) => mudar({ atividade: e.target.value })} className={entrada}>
            {[...new Set([...(cartao ? [cartao.atividade] : []), ...atividades])].map((a) => (
              <option key={a} value={a} style={{ backgroundColor: "var(--painel)" }}>
                {a}
              </option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="Onda">
          <input list="ondas-do-mapa" value={campos.onda} onChange={(e) => mudar({ onda: e.target.value })} className={entrada} />
          <datalist id="ondas-do-mapa">
            {ondas.map((o) => (
              <option key={o} value={o} />
            ))}
          </datalist>
        </Campo>
      </div>

      <div className="flex flex-wrap gap-4">
        <Campo rotulo="Esforço">
          <Escala simbolo="E" valor={campos.esforco} onMudar={(esforco) => mudar({ esforco })} />
        </Campo>
        <Campo rotulo="Valor de negócio">
          <Escala simbolo="$" valor={campos.valor} onMudar={(valor) => mudar({ valor })} />
        </Campo>
        <Campo rotulo="Valor para quem usa">
          <Escala simbolo="♥" valor={campos.amor} onMudar={(amor) => mudar({ amor })} />
        </Campo>
      </div>

      <div className="space-y-1.5">
        <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Confiança (a cor do cartão)</span>
        <div className="flex flex-wrap gap-2">
          {CORES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCor(c.id)}
              className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] cursor-pointer ${
                cor === c.id ? "border-indigo-500 text-zinc-100" : "border-borda text-zinc-400 hover:bg-elevado"
              }`}
            >
              <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: c.cor }} />
              {c.rotulo}
            </button>
          ))}
        </div>
        <input value={nota} onChange={(e) => setNota(e.target.value)} placeholder="O porquê, se houver dúvida (opcional)" className={entrada} />
      </div>

      <div className={`rounded-md px-3 py-2 text-[11px] leading-relaxed ${conta.problemas.length ? "bg-amber-500/10 text-amber-300" : "bg-elevado text-zinc-400"}`}>
        Onda {edicao.onda || "?"} com a mudança: {conta.cartoes.join(", ") || "nenhum cartão"} · esforço {conta.esforco} · {conta.valor} $ ·{" "}
        {conta.amor} ♥ · {conta.confianca || "sem cartões"}.{" "}
        {conta.problemas.length
          ? `Fora das regras do sequenciador: ${conta.problemas.join("; ")}. Dá para salvar assim mesmo.`
          : "Dentro das regras do sequenciador."}
        {previa.avisos.map((a) => (
          <div key={a} className="text-amber-300">
            {a}
          </div>
        ))}
      </div>

      {erro && <p className="text-[11px] text-red-300">{erro}</p>}

      <div className="flex items-center gap-2">
        <span className="text-[10px] text-zinc-500 truncate">
          Grava em {mapa.arquivo}: {cartao ? "a linha do cartão" : `a linha do ${previa.codigo}`}, o story map e a conta da onda.
        </span>
        <button type="button" onClick={onCancelar} className="ml-auto px-3 py-1.5 rounded-md text-xs text-zinc-400 hover:bg-elevado cursor-pointer">
          Cancelar
        </button>
        <button
          type="button"
          disabled={!mudou || gravando}
          onClick={() => void salvar()}
          className="px-3 py-1.5 rounded-md text-xs font-medium bg-indigo-600 text-white disabled:opacity-40 cursor-pointer disabled:cursor-default"
        >
          {gravando ? "Gravando..." : cartao ? "Salvar no mapa" : "Criar no mapa"}
        </button>
      </div>
    </div>
  );
}
