// A caixa de resposta de uma pergunta aberta do quadro (UC29, história H16.4 do mapa): o dono
// escreve e clica em "Responder", e o painel grava a linha da resposta no fim da seção da pergunta,
// no arquivo de perguntas do projeto (RN-22). A recusa (a pergunta mudou, o arquivo não se deixa
// ler) fica embaixo, com o motivo, e o texto continua na caixa. Dando certo ou não, o quadro é
// relido, e a pergunta respondida sai das abertas.

import { useRef, useState } from "react";
import { dataDeHoje, FICA_A_SUGERIDA, podeResponder, temSugerida, type Pergunta } from "../../lib/perguntas";
import { responderPergunta } from "../../services/quadro";

interface Props {
  pergunta: Pergunta;
  repoPath: string | null;
  onReler: () => void;
}

const botao = "shrink-0 h-6 px-2 rounded border border-borda text-[11px] text-zinc-300 hover:bg-elevado cursor-pointer disabled:opacity-50 disabled:cursor-default";

export function ResponderPergunta({ pergunta, repoPath, onReler }: Props) {
  const [texto, setTexto] = useState("");
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState("");
  // Dois cliques antes de a tela mudar não gravam duas respostas.
  const emCurso = useRef(false);

  async function responder() {
    if (emCurso.current || !podeResponder(texto, false)) return;
    emCurso.current = true;
    setGravando(true);
    setErro("");
    try {
      await responderPergunta(repoPath, pergunta.secao, texto, dataDeHoje());
      setTexto("");
    } catch (e) {
      setErro(String(e));
    } finally {
      emCurso.current = false;
      setGravando(false);
      onReler();
    }
  }

  if (!pergunta.respondivel) {
    return <p className="text-[11px] text-amber-300 leading-snug">Um bloco de código desta pergunta não fecha e engole as seguintes: responda no arquivo de perguntas.</p>;
  }

  return (
    <div className="space-y-1.5 pt-1">
      <textarea
        rows={2}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="A sua resposta, gravada na pergunta, no arquivo de perguntas do projeto"
        className="w-full rounded-md border border-borda bg-fundo px-2.5 py-1.5 text-xs text-zinc-100 resize-y leading-relaxed focus:outline-none focus:border-indigo-500"
      />
      <div className="flex items-center justify-end gap-2">
        {erro && <span className="mr-auto text-[11px] text-amber-300 leading-snug">{erro}</span>}
        {temSugerida(pergunta) && (
          <button type="button" className={botao} disabled={gravando} onClick={() => setTexto(FICA_A_SUGERIDA)} title="Põe na caixa que fica a resposta que o agente sugeriu; nada é gravado ainda">
            Fica a sugerida
          </button>
        )}
        <button type="button" className={botao} disabled={!podeResponder(texto, gravando)} onClick={() => void responder()} title="Grava a resposta no fim da pergunta, no arquivo de perguntas">
          {gravando ? "Gravando..." : "Responder"}
        </button>
      </div>
    </div>
  );
}
