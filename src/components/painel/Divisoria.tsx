// A divisória arrastável entre as partes da tela; o duplo clique volta ao tamanho padrão.

interface Props {
  deitada?: boolean;
  arrastando: boolean;
  onArrastar: () => void;
  onPadrao: () => void;
  titulo: string;
}

export function Divisoria({ deitada, arrastando, onArrastar, onPadrao, titulo }: Props) {
  return (
    <div
      onMouseDown={onArrastar}
      onDoubleClick={onPadrao}
      title={titulo}
      className={`${deitada ? "h-1 cursor-row-resize" : "w-1 cursor-col-resize"} shrink-0 transition-colors ${
        arrastando ? "bg-indigo-500" : "bg-elevado hover:bg-indigo-500/60"
      }`}
    />
  );
}
