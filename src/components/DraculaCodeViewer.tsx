// O visualizador da aba Código: o arquivo, o diff ou o diário, com o número das linhas, o fundo
// do diff e a linha marcada de uma referência. As cores vêm do Shiki (`lib/codigo.ts`), com as
// gramáticas do VS Code e o Dracula da variante escolhida; no tema claro, o Alucard.

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Palette, Radio } from "lucide-react";
import type { ThemedToken } from "shiki";
import type { CodeViewMode } from "../services/tauriBridge";
import { tomDaLinha } from "../lib/diff";
import { PALETAS, colorir, linguagemDoArquivo, varianteNaTela, type VarianteDoCodigo } from "../lib/codigo";
import { useTemaDaTela } from "./painel/useAjustes";

const CHAVE_DA_VARIANTE = "dt-dracula-variant";
// ponytail: o arquivo maior que isso aparece sem cor, porque colorir dezenas de milhares de
// linhas a cada leitura trava a tela; colorir só o trecho à vista se um dia fizer falta.
const LINHAS_COLORIDAS = 5000;

function varianteGuardada(): VarianteDoCodigo {
  try {
    const v = localStorage.getItem(CHAVE_DA_VARIANTE);
    return v && v in PALETAS ? (v as VarianteDoCodigo) : "van-helsing";
  } catch {
    return "van-helsing";
  }
}

interface DraculaCodeViewerProps {
  filePath: string;
  code: string;
  maxHeightClass?: string;
  isLiveStreaming?: boolean;
  viewMode?: CodeViewMode;
  onChangeViewMode?: (mode: CodeViewMode) => void;
  autoFollowAgent?: boolean;
  onToggleAutoFollow?: () => void;
  fillHeight?: boolean;
  /** A linha (a partir de 1) que fica à vista e marcada, como a de uma referência aberta. */
  linhaMarcada?: number;
}

export function DraculaCodeViewer({
  filePath,
  code,
  maxHeightClass = "max-h-[420px]",
  isLiveStreaming = true,
  viewMode = "code",
  onChangeViewMode,
  autoFollowAgent = false,
  onToggleAutoFollow,
  fillHeight = false,
  linhaMarcada,
}: DraculaCodeViewerProps) {
  const [escolhida, setEscolhida] = useState<VarianteDoCodigo>(varianteGuardada);
  const [copied, setCopied] = useState(false);
  const tema = useTemaDaTela();
  const variant = varianteNaTela(escolhida, tema);
  const palette = PALETAS[variant];
  const lines = (code || "").split("\n");
  const linguagem = linguagemDoArquivo(filePath, viewMode);
  const marcada = useRef<HTMLTableRowElement | null>(null);
  // A linha marcada vai para o meio da tela quando o arquivo termina de carregar.
  useEffect(() => {
    marcada.current?.scrollIntoView({ block: "center" });
  }, [linhaMarcada, filePath, lines.length]);

  // As cores chegam depois do texto. Enquanto o Shiki colore a versão nova, cada linha que não
  // mudou fica com a cor da anterior, para a tela não piscar a cada leitura do arquivo.
  const [cores, setCores] = useState<{ variante: VarianteDoCodigo; linhas: ThemedToken[][] }>({ variante: variant, linhas: [] });
  useEffect(() => {
    if (lines.length > LINHAS_COLORIDAS) return setCores({ variante: variant, linhas: [] });
    let valendo = true;
    colorir(code || "", linguagem, variant)
      .then((linhas) => valendo && setCores({ variante: variant, linhas }))
      .catch(() => undefined);
    return () => {
      valendo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, linguagem, variant]);
  const coresDaLinha = (idx: number, line: string) => {
    const pedacos = cores.variante === variant ? cores.linhas[idx] : undefined;
    return pedacos && pedacos.map((p) => p.content).join("") === line ? pedacos : null;
  };

  function handleChangeVariant(v: VarianteDoCodigo) {
    setEscolhida(v);
    try {
      localStorage.setItem(CHAVE_DA_VARIANTE, v);
    } catch {
      // Sem guardar: vale até fechar o app.
    }
  }

  function handleCopy() {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div
      className={`overflow-hidden flex flex-col ${
        fillHeight ? "h-full w-full" : "rounded-lg border"
      }`}
      style={{
        backgroundColor: palette.bg,
        borderColor: palette.border,
      }}
    >
      <div
        className="px-3 h-9 border-b flex items-center justify-between gap-2 text-xs font-sans shrink-0"
        style={{
          backgroundColor: palette.headerBg,
          borderColor: palette.border,
          color: palette.fg,
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {isLiveStreaming && (
            <span
              className="w-2 h-2 rounded-full animate-pulse shrink-0"
              style={{ backgroundColor: palette.green }}
              title="Conectado diretamente à pasta da worktree em tempo real"
            />
          )}

          <span
            className="font-mono truncate font-medium text-[12px]"
            style={{ color: palette.cyan }}
            title={filePath}
          >
            {filePath}
          </span>

          <span
            className="font-mono text-[11px] shrink-0"
            style={{ color: palette.comment }}
          >
            {lines.length}L
          </span>
        </div>

        {/* Controles enxutos: Modo (Código / Diff / Diário) + Auto-Follow + Tema Dracula + Copiar */}
        <div className="flex items-center gap-1.5 shrink-0">
          {onChangeViewMode && (
            <div
              className="flex items-center p-0.5 rounded border"
              style={{
                backgroundColor: palette.bg,
                borderColor: palette.border,
              }}
            >
              {(
                [
                  { id: "code", label: "Código" },
                  { id: "diff", label: "Diff" },
                  { id: "diary", label: "Diário" },
                ] as { id: CodeViewMode; label: string }[]
              ).map((m) => {
                const active = viewMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeViewMode(m.id)}
                    className="px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer transition"
                    style={{
                      backgroundColor: active ? palette.selection : "transparent",
                      color: active ? palette.cyan : palette.comment,
                    }}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          )}

          {onToggleAutoFollow && (
            <button
              type="button"
              onClick={onToggleAutoFollow}
              title="Acompanhar automaticamente o arquivo que o agente está editando na pasta"
              className="px-2 py-0.5 rounded border flex items-center gap-1 text-[11px] cursor-pointer transition"
              style={{
                backgroundColor: autoFollowAgent
                  ? "rgba(80, 250, 123, 0.14)"
                  : palette.bg,
                borderColor: autoFollowAgent ? palette.green : palette.border,
                color: autoFollowAgent ? palette.green : palette.comment,
              }}
            >
              <Radio className="w-3 h-3" />
              <span>{autoFollowAgent ? "Seguindo" : "Seguir"}</span>
            </button>
          )}

          {/* No tema claro o código é sempre o Alucard; a escolha vale para o escuro. */}
          {tema === "escuro" && (
            <div
              className="flex items-center gap-1 px-1.5 py-0.5 rounded border"
              style={{ backgroundColor: palette.bg, borderColor: palette.border }}
            >
              <Palette className="w-3 h-3" style={{ color: palette.keyword }} />
              <select
                value={variant}
                onChange={(e) => handleChangeVariant(e.target.value as VarianteDoCodigo)}
                title="As cores do código no tema escuro"
                className="bg-transparent text-[11px] font-medium focus:outline-none cursor-pointer"
                style={{ color: palette.fg }}
              >
                {(Object.keys(PALETAS) as VarianteDoCodigo[])
                  .filter((id) => id !== "alucard")
                  .map((id) => (
                    <option key={id} value={id} style={{ backgroundColor: "#18181b", color: "#f4f4f5" }}>
                      {PALETAS[id].nome}
                    </option>
                  ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={handleCopy}
            title="Copiar código"
            className="px-1.5 py-0.5 rounded border flex items-center gap-1 text-[11px] cursor-pointer transition hover:opacity-85"
            style={{
              backgroundColor: palette.bg,
              borderColor: palette.border,
              color: copied ? palette.green : palette.fg,
            }}
          >
            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          </button>
        </div>
      </div>

      <div
        className={`overflow-auto font-mono text-xs ${
          fillHeight ? "flex-1 min-h-0" : maxHeightClass
        }`}
      >
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => {
              const tom = tomDaLinha(line, viewMode, filePath.startsWith("commit:"));
              const rowBg =
                idx + 1 === linhaMarcada
                  ? "rgba(129, 140, 248, 0.22)"
                  : tom === "add"
                  ? "rgba(80, 250, 123, 0.11)"
                  : tom === "del"
                    ? "rgba(255, 85, 85, 0.13)"
                    : "transparent";

              return (
                <tr
                  key={idx}
                  ref={idx + 1 === linhaMarcada ? marcada : undefined}
                  className="hover:bg-white/[0.03]"
                  style={{ backgroundColor: rowBg }}
                >
                  <td
                    className="select-none text-right pr-3 pl-3 py-0.5 w-11 align-top border-r"
                    style={{
                      color: palette.lineNum,
                      backgroundColor: palette.gutterBg,
                      borderColor: palette.border,
                    }}
                  >
                    {idx + 1}
                  </td>
                  <td
                    className="pl-3.5 pr-4 py-0.5 whitespace-pre align-top leading-relaxed"
                    style={{ color: palette.fg }}
                  >
                    {coresDaLinha(idx, line)?.map((p, i) => (
                      <span
                        key={i}
                        style={{
                          color: p.color,
                          fontStyle: (p.fontStyle ?? 0) & 1 ? "italic" : undefined,
                          fontWeight: (p.fontStyle ?? 0) & 2 ? 600 : undefined,
                        }}
                      >
                        {p.content}
                      </span>
                    )) ?? line}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
