// As sessões arrumadas pelo dono: o nome, a cor e o grupo que ele dá a cada uma, guardados no
// aparelho e nunca no projeto, e o comando que retoma uma sessão encerrada no terminal.

import type { SessaoAoVivo, SessaoEncerrada } from "../services/tauriBridge";
import { agruparPorPasta, type GrupoDeSessoes } from "./sessoes";

/** As cores que o dono pode dar, fora o âmbar e o verde, que são do estado da sessão. */
export const CORES_DA_SESSAO = {
  anil: "bg-indigo-400",
  azul: "bg-sky-400",
  violeta: "bg-violet-400",
  rosa: "bg-rose-400",
  laranja: "bg-orange-400",
  cinza: "bg-zinc-400",
} as const;

export type CorDaSessao = keyof typeof CORES_DA_SESSAO;

export interface Arrumacao {
  nome?: string;
  cor?: CorDaSessao;
  grupo?: string;
}

/** Pelo id da sessão. */
export type Arrumacoes = Record<string, Arrumacao>;

/** A chave no localStorage, ao lado dos ajustes da tela. */
export const CHAVE_DAS_SESSOES = "dt-sessoes";

function limpa(a: Partial<Record<keyof Arrumacao, unknown>>): Arrumacao {
  const texto = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
  const cor = typeof a.cor === "string" && a.cor in CORES_DA_SESSAO ? (a.cor as CorDaSessao) : undefined;
  return Object.fromEntries(
    Object.entries({ nome: texto(a.nome), cor, grupo: texto(a.grupo) }).filter(([, v]) => v !== undefined),
  );
}

/** O que veio guardado. O que não vale (texto quebrado, cor que não existe) fica de fora. */
export function arrumacoesGuardadas(texto: string | null): Arrumacoes {
  let lido: unknown;
  try {
    lido = JSON.parse(texto ?? "{}");
  } catch {
    return {};
  }
  if (!lido || typeof lido !== "object") return {};
  const saida: Arrumacoes = {};
  for (const [id, a] of Object.entries(lido)) {
    const limpo = a && typeof a === "object" ? limpa(a) : {};
    if (Object.keys(limpo).length) saida[id] = limpo;
  }
  return saida;
}

/** Muda a arrumação de uma sessão. A que fica sem nome, cor e grupo sai do guardado. */
export function arrumar(todas: Arrumacoes, id: string, parte: Arrumacao): Arrumacoes {
  const { [id]: antes, ...resto } = todas;
  const nova = limpa({ ...antes, ...parte });
  return Object.keys(nova).length ? { ...resto, [id]: nova } : resto;
}

/** O título do cartão: o nome que o dono deu ou, sem nome, o título da conversa. */
export function tituloDaSessao(sessao: SessaoAoVivo, arrumacao?: Arrumacao) {
  const doClaude = sessao.title || sessao.last_prompt;
  if (arrumacao?.nome) return { titulo: arrumacao.nome, subtitulo: doClaude };
  return { titulo: doClaude || "Sessão ainda sem título", subtitulo: sessao.title ? sessao.last_prompt : "" };
}

/** Os grupos que o dono deu vêm primeiro, na ordem em que aparecem; o resto fica por worktree. */
export function agruparSessoes(sessoes: SessaoAoVivo[], pastaAtual: string | null, arrumacoes: Arrumacoes): GrupoDeSessoes[] {
  const doDono = new Map<string, GrupoDeSessoes>();
  const semGrupo: SessaoAoVivo[] = [];
  for (const s of sessoes) {
    const nome = arrumacoes[s.session_id]?.grupo;
    if (!nome) {
      semGrupo.push(s);
      continue;
    }
    const grupo = doDono.get(nome) ?? { chave: `grupo:${nome}`, rotulo: nome, sessoes: [] };
    grupo.sessoes.push(s);
    doDono.set(nome, grupo);
  }
  return [...doDono.values(), ...agruparPorPasta(semGrupo, pastaAtual)];
}

function aspas(texto: string): string {
  return `'${texto.replace(/'/g, `'\\''`)}'`;
}

/** O comando que retoma a sessão na pasta em que ela começou, a única de onde o Claude a acha. */
export function comandoParaRetomar(s: SessaoEncerrada): string {
  const config = s.config_dir ? `CLAUDE_CONFIG_DIR=${aspas(s.config_dir)} ` : "";
  const id = /^[\w-]+$/.test(s.session_id) ? s.session_id : aspas(s.session_id);
  return `cd ${aspas(s.folder)} && ${config}claude --resume ${id}`;
}
