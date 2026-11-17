// As três partições moldáveis (esquerda, direita e a gaveta de baixo): se estão abertas, o
// tamanho guardado no aparelho, o arraste das divisórias, a paleta ⌘K e os atalhos.

import { useEffect, useState } from "react";

function tamanhoGuardado(chave: string, min: number, max: number, padrao: number): number {
  const saved = Number(localStorage.getItem(chave));
  return saved >= min && saved <= max ? saved : padrao;
}

export function useParticoes() {
  const [leftOpen, setLeftOpen] = useState<boolean>(true);
  const [rightOpen, setRightOpen] = useState<boolean>(false);
  const [bottomOpen, setBottomOpen] = useState<boolean>(false);

  const [leftWidth, setLeftWidth] = useState<number>(() => tamanhoGuardado("dt-left-width", 180, 420, 232));
  const [rightWidth, setRightWidth] = useState<number>(() => tamanhoGuardado("dt-right-width", 300, 800, 430));
  const [bottomHeight, setBottomHeight] = useState<number>(() => tamanhoGuardado("dt-bottom-height", 140, 480, 220));

  const [draggingDivider, setDraggingDivider] = useState<"left" | "right" | "bottom" | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState<boolean>(false);

  // O arraste das divisórias com o mouse.
  useEffect(() => {
    if (!draggingDivider) return;

    function handleMouseMove(e: MouseEvent) {
      if (draggingDivider === "left") {
        const next = Math.max(180, Math.min(420, e.clientX));
        setLeftWidth(next);
        localStorage.setItem("dt-left-width", String(next));
      } else if (draggingDivider === "right") {
        const next = Math.max(300, Math.min(820, window.innerWidth - e.clientX));
        setRightWidth(next);
        localStorage.setItem("dt-right-width", String(next));
      } else if (draggingDivider === "bottom") {
        const next = Math.max(140, Math.min(480, window.innerHeight - e.clientY));
        setBottomHeight(next);
        localStorage.setItem("dt-bottom-height", String(next));
      }
    }

    function handleMouseUp() {
      setDraggingDivider(null);
    }

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [draggingDivider]);

  // Atalhos nativos (⌘K, ⌘B, ⌘J, ⌘`).
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setLeftOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setRightOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key === "`") {
        e.preventDefault();
        setBottomOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCommandPaletteOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return {
    leftOpen,
    setLeftOpen,
    rightOpen,
    setRightOpen,
    bottomOpen,
    setBottomOpen,
    leftWidth,
    setLeftWidth,
    rightWidth,
    setRightWidth,
    bottomHeight,
    setBottomHeight,
    draggingDivider,
    setDraggingDivider,
    commandPaletteOpen,
    setCommandPaletteOpen,
  };
}
