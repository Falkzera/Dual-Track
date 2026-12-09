// A imagem de um diagrama da UML, lida pelo Rust só de dentro do projeto (RN-18) e mostrada por
// um endereço `blob:` que é liberado quando a imagem sai da tela. A imagem é lida de novo quando
// a marca muda, porque o projeto a gerou de novo. O clique amplia numa janela, com a leitura dela.

import { useEffect, useState } from "react";
import { ImageOff } from "lucide-react";
import { lerImagemDaUml } from "../../../services/uml";
import { Janela } from "../../projeto/Janela";

/** O endereço `blob:` da imagem, null enquanto lê e "falhou" quando não deu. */
function useEndereco(repoPath: string | null, caminho: string, marca: string): string | null | "falhou" {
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
  }, [repoPath, caminho, marca]);
  return endereco;
}

function Falhou({ caminho }: { caminho: string }) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-borda px-3 py-2 text-[11px] text-zinc-500">
      <ImageOff className="w-3.5 h-3.5 shrink-0" />
      Não deu para ler a imagem {caminho}.
    </div>
  );
}

interface Props {
  repoPath: string | null;
  caminho: string;
  marca: string;
  onAmpliar: (caminho: string) => void;
}

export function ImagemDaUml({ repoPath, caminho, marca, onAmpliar }: Props) {
  const endereco = useEndereco(repoPath, caminho, marca);
  if (endereco === "falhou") return <Falhou caminho={caminho} />;
  if (!endereco) return <div className="h-40 rounded-md bg-elevado animate-pulse" aria-label={`Lendo ${caminho}`} />;
  return (
    <button type="button" onClick={() => onAmpliar(caminho)} title={`${caminho}, clique para ampliar`} className="block w-full cursor-zoom-in">
      <img src={endereco} alt={caminho} className="w-full h-auto rounded-md border border-borda bg-white" />
    </button>
  );
}

/** A imagem no tamanho real, numa janela com rolagem; ela tem a leitura e o endereço dela. */
export function ImagemAmpliada({ repoPath, caminho, onFechar }: { repoPath: string | null; caminho: string; onFechar: () => void }) {
  const endereco = useEndereco(repoPath, caminho, "");
  return (
    <Janela titulo={caminho} onFechar={onFechar} largura="max-w-[95vw]">
      {endereco === "falhou" ? (
        <Falhou caminho={caminho} />
      ) : endereco ? (
        <img src={endereco} alt={caminho} className="max-w-none bg-white" />
      ) : (
        <div className="h-40 rounded-md bg-elevado animate-pulse" aria-label={`Lendo ${caminho}`} />
      )}
    </Janela>
  );
}
