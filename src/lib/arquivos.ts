// O ponto colorido de cada arquivo mexido: novo, editando ou salvo.

export function getFileDotStyle(statusCode: string, isDirty: boolean) {
  if (statusCode.includes("?")) {
    return {
      dotClass: "bg-emerald-400",
      label: "Novo",
    };
  }
  if (isDirty) {
    return {
      dotClass: "bg-amber-400",
      label: "Editando",
    };
  }
  return {
    dotClass: "bg-zinc-600",
    label: "Salvo",
  };
}
