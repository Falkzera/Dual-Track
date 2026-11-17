import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Palette, Radio } from "lucide-react";
import { CodeViewMode } from "../services/tauriBridge";
import { tomDaLinha } from "../lib/diff";

export type DraculaVariantId =
  | "van-helsing"
  | "classic"
  | "blade"
  | "morbius"
  | "alucard";

interface DraculaPalette {
  id: DraculaVariantId;
  name: string;
  bg: string;
  headerBg: string;
  gutterBg: string;
  border: string;
  fg: string;
  comment: string;
  keyword: string; // Pink
  cyan: string; // Types / Builtins
  green: string; // Functions / Methods
  yellow: string; // Strings
  purple: string; // Constants / Numbers / Booleans
  orange: string; // Params / Props
  lineNum: string;
  selection: string;
}

export const DRACULA_THEMES: Record<DraculaVariantId, DraculaPalette> = {
  "van-helsing": {
    id: "van-helsing",
    name: "Dracula · Van Helsing",
    bg: "#0b0d12",
    headerBg: "#11141c",
    gutterBg: "#0e1017",
    border: "#1f2433",
    fg: "#f8f8f2",
    comment: "#7082b6",
    keyword: "#ff80bf",
    cyan: "#80ffea",
    green: "#8aff80",
    yellow: "#ffff80",
    purple: "#9580ff",
    orange: "#ffca80",
    lineNum: "#4b5678",
    selection: "#252b3d",
  },
  classic: {
    id: "classic",
    name: "Dracula · Classic",
    bg: "#282a36",
    headerBg: "#21222c",
    gutterBg: "#242631",
    border: "#44475a",
    fg: "#f8f8f2",
    comment: "#6272a4",
    keyword: "#ff79c6",
    cyan: "#8be9fd",
    green: "#50fa7b",
    yellow: "#f1fa8c",
    purple: "#bd93f9",
    orange: "#ffb86c",
    lineNum: "#6272a4",
    selection: "#44475a",
  },
  blade: {
    id: "blade",
    name: "Dracula · Blade",
    bg: "#10161c",
    headerBg: "#151d24",
    gutterBg: "#121920",
    border: "#22303c",
    fg: "#f8f8f2",
    comment: "#638296",
    keyword: "#ff80bf",
    cyan: "#70f5e2",
    green: "#68fa9b",
    yellow: "#f1fa8c",
    purple: "#a68cff",
    orange: "#ffb86c",
    lineNum: "#466073",
    selection: "#1e2b36",
  },
  morbius: {
    id: "morbius",
    name: "Dracula · Morbius",
    bg: "#161019",
    headerBg: "#1e1522",
    gutterBg: "#19121c",
    border: "#322338",
    fg: "#f8f8f2",
    comment: "#8b6f9c",
    keyword: "#ff79c6",
    cyan: "#8be9fd",
    green: "#50fa7b",
    yellow: "#f1fa8c",
    purple: "#c792ea",
    orange: "#ffb86c",
    lineNum: "#654d73",
    selection: "#2c1e33",
  },
  alucard: {
    id: "alucard",
    name: "Dracula · Alucard (Light)",
    bg: "#fffbeb",
    headerBg: "#f5efe0",
    gutterBg: "#f9f4e6",
    border: "#e2dbc7",
    fg: "#1f1f1f",
    comment: "#6c664b",
    keyword: "#a3144d",
    cyan: "#036a96",
    green: "#14710a",
    yellow: "#846e15",
    purple: "#644ac9",
    orange: "#a34d14",
    lineNum: "#968e70",
    selection: "#e8e1cc",
  },
};

const KEYWORDS = new Set([
  "import",
  "from",
  "export",
  "default",
  "const",
  "let",
  "var",
  "function",
  "async",
  "await",
  "return",
  "if",
  "else",
  "for",
  "of",
  "in",
  "while",
  "switch",
  "case",
  "break",
  "continue",
  "type",
  "interface",
  "class",
  "extends",
  "implements",
  "new",
  "try",
  "catch",
  "finally",
  "throw",
  "typeof",
  "void",
  "delete",
  "pub",
  "fn",
  "struct",
  "enum",
  "impl",
  "use",
  "mod",
  "match",
  "mut",
  "where",
]);

const TEST_AND_BDD_WORDS = new Set([
  "describe",
  "test",
  "it",
  "expect",
  "beforeEach",
  "afterEach",
  "beforeAll",
  "afterAll",
  "vi",
  "Dado",
  "Quando",
  "Então",
  "E",
]);

const CONSTANTS_AND_BOOLEANS = new Set([
  "true",
  "false",
  "null",
  "undefined",
  "NaN",
  "Infinity",
  "Some",
  "None",
  "Ok",
  "Err",
]);

function highlightLineTokens(
  line: string,
  palette: DraculaPalette
): React.ReactNode {
  const trimmed = line.trimStart();

  // Metadados de Git Diff (@@ ... @@, diff --git, commit ...)
  if (trimmed.startsWith("@@") && trimmed.includes("@@")) {
    return (
      <span style={{ color: palette.purple, fontWeight: 600 }}>
        {line}
      </span>
    );
  }
  if (
    trimmed.startsWith("diff --git") ||
    trimmed.startsWith("index ") ||
    trimmed.startsWith("--- ") ||
    trimmed.startsWith("+++ ") ||
    trimmed.startsWith("commit ")
  ) {
    return (
      <span style={{ color: palette.cyan, fontWeight: 600 }}>
        {line}
      </span>
    );
  }

  // Comentários de linha inteira (//, #, <!--, /*, *)
  if (
    trimmed.startsWith("//") ||
    trimmed.startsWith("/*") ||
    trimmed.startsWith("*") ||
    trimmed.startsWith("<!--")
  ) {
    return (
      <span style={{ color: palette.comment, fontStyle: "italic" }}>
        {line}
      </span>
    );
  }

  // Cabeçalhos Markdown (#, ##, ###)
  if (
    trimmed.startsWith("# ") ||
    trimmed.startsWith("## ") ||
    trimmed.startsWith("### ")
  ) {
    return (
      <span style={{ color: palette.keyword, fontWeight: 700 }}>
        {line}
      </span>
    );
  }

  // Regex que separa comentários finais, strings ("...", '...', `...`), palavras/identificadores, números e pontuação
  const tokenRegex =
    /(\/\/.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b[A-Za-z_À-ÿ][A-Za-z0-9_À-ÿ]*\b|\b\d+(?:\.\d+)?\b|[{}()[\].,:;=<>&|+-/*?!]+)/g;

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }

    const token = match[0];
    const nextChar = line.slice(tokenRegex.lastIndex, tokenRegex.lastIndex + 1);
    const key = `${match.index}-${token}`;

    if (token.startsWith("//")) {
      parts.push(
        <span key={key} style={{ color: palette.comment, fontStyle: "italic" }}>
          {token}
        </span>
      );
    } else if (
      token.startsWith('"') ||
      token.startsWith("'") ||
      token.startsWith("`")
    ) {
      parts.push(
        <span key={key} style={{ color: palette.yellow }}>
          {token}
        </span>
      );
    } else if (KEYWORDS.has(token)) {
      parts.push(
        <span key={key} style={{ color: palette.keyword, fontWeight: 500 }}>
          {token}
        </span>
      );
    } else if (TEST_AND_BDD_WORDS.has(token)) {
      parts.push(
        <span key={key} style={{ color: palette.cyan, fontWeight: 600 }}>
          {token}
        </span>
      );
    } else if (CONSTANTS_AND_BOOLEANS.has(token) || /^\d/.test(token)) {
      parts.push(
        <span key={key} style={{ color: palette.purple }}>
          {token}
        </span>
      );
    } else if (/^[A-Z][A-Z0-9_]{2,}$/.test(token)) {
      parts.push(
        <span key={key} style={{ color: palette.purple }}>
          {token}
        </span>
      );
    } else if (/^[A-Z][A-Za-z0-9_]*$/.test(token)) {
      parts.push(
        <span key={key} style={{ color: palette.cyan, fontStyle: "italic" }}>
          {token}
        </span>
      );
    } else if (nextChar === "(") {
      parts.push(
        <span key={key} style={{ color: palette.green }}>
          {token}
        </span>
      );
    } else if (/^[{}()[\].,:;=<>&|+-/*?!]+$/.test(token)) {
      const isOperator = /^[=<>&|+-/*?!]+$/.test(token);
      parts.push(
        <span
          key={key}
          style={{ color: isOperator ? palette.keyword : palette.fg }}
        >
          {token}
        </span>
      );
    } else {
      parts.push(
        <span key={key} style={{ color: palette.fg }}>
          {token}
        </span>
      );
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts;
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
  const [variant, setVariant] = useState<DraculaVariantId>(() => {
    const saved = localStorage.getItem("dt-dracula-variant") as DraculaVariantId;
    return saved && DRACULA_THEMES[saved] ? saved : "van-helsing";
  });
  const [copied, setCopied] = useState(false);

  const palette = DRACULA_THEMES[variant];
  const lines = (code || "").split("\n");
  const marcada = useRef<HTMLTableRowElement | null>(null);
  // A linha marcada vai para o meio da tela quando o arquivo termina de carregar.
  useEffect(() => {
    marcada.current?.scrollIntoView({ block: "center" });
  }, [linhaMarcada, filePath, lines.length]);

  function handleChangeVariant(v: DraculaVariantId) {
    setVariant(v);
    localStorage.setItem("dt-dracula-variant", v);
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
      {/* Barra Minimalista do Editor Dracula (Sem semáforos falsos de janela) */}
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

          <div
            className="flex items-center gap-1 px-1.5 py-0.5 rounded border"
            style={{
              backgroundColor: palette.bg,
              borderColor: palette.border,
            }}
          >
            <Palette className="w-3 h-3" style={{ color: palette.keyword }} />
            <select
              value={variant}
              onChange={(e) =>
                handleChangeVariant(e.target.value as DraculaVariantId)
              }
              className="bg-transparent text-[11px] font-medium focus:outline-none cursor-pointer"
              style={{ color: palette.fg }}
            >
              {Object.values(DRACULA_THEMES).map((t) => (
                <option
                  key={t.id}
                  value={t.id}
                  style={{ backgroundColor: "#18181b", color: "#f4f4f5" }}
                >
                  {t.name.replace("Dracula · ", "")}
                </option>
              ))}
            </select>
          </div>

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

      {/* Área de Código com Numeração de Linhas e Syntax Highlighting Dracula */}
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
                    {highlightLineTokens(line, palette)}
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
