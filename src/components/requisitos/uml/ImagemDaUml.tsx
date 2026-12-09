// A imagem de um diagrama da UML, lida pelo Rust só de dentro do projeto (RN-18) e mostrada por
// um endereço `blob:` que é liberado quando a imagem sai da tela. O clique amplia.

import { useEffect, useState } from "react";
import { ImageOff } from "lucide-react";
import { lerImagemDaUml } from "../../../services/uml";

interface Props {
  repoPath: string | null;
  caminho: string;
  onAmpliar: (endereco: string, caminho: string) => void;
}

export function ImagemDaUml({ repoPath, caminho, onAmpliar }: Props) {
  const [endereco, setEndereco] = useState<string | null | "falhou">(null);

  useEffect(() => {
    let montado = true;
    let lido: string | null = null;
    setEndereco(null);
    void lerImagemDaUml(repoPath, caminho).then((url) => {
      lido = url;
      if (!montado) {
        if (url) URL.revokeObjectURL(url);
        return;
      }
      setEndereco(url ?? "falhou");
    });
    return () => {
      montado = false;
      if (lido) URL.revokeObjectURL(lido);
    };
  }, [repoPath, caminho]);

  if (endereco === "falhou") {
    return (
      <div className="flex items-center gap-2 rounded-md border border-borda px-3 py-2 text-[11px] text-zinc-500">
        <ImageOff className="w-3.5 h-3.5 shrink-0" />
        Não deu para ler a imagem {caminho}.
      </div>
    );
  }
  if (!endereco) return <div className="h-40 rounded-md bg-elevado animate-pulse" aria-label={`Lendo ${caminho}`} />;
  return (
    <button type="button" onClick={() => onAmpliar(endereco, caminho)} title={`${caminho}, clique para ampliar`} className="block w-full cursor-zoom-in">
      <img src={endereco} alt={caminho} className="w-full h-auto rounded-md border border-borda bg-white" />
    </button>
  );
}
