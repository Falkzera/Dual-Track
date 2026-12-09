// O quadro de construção no Kanban (UC26, história H16.1 do mapa): cada tarefa do quadro que o
// projeto usa para coordenar várias sessões vira um cartão com a fonte "quadro" (RN-17). A feita
// fica em Feita, a pega em Construção, com quem pegou e a última nota, e a livre e a que espera
// ficam na Fila. O estado sai só dos arquivos da tarefa (RN-19), e o que não se sabe não vira
// aviso: sem a hora da nota nem a de quando foi pega, as 3 h sem nota não são contadas. O cartão
// diz também o que espera o dono na tarefa: as perguntas abertas e os achados da supervisão (H16.2).

import type { QuadroDeConstrucao, TarefaDoQuadro } from "../services/quadro";
import type { KanbanColumnId, UserStoryCard } from "../types";
import { esperandoDoQuadro, tarefasDaPergunta } from "./esperandoVoce";

const HORAS_SEM_NOTA = 3;
// A data e a hora no começo do texto, com os segundos e o fuso (Z ou -03:00) quando vierem.
const DATA = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::\d{2})?(Z|[+-]\d{2}:?\d{2})?\s*/;

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** A data e a hora do começo de um texto como "2026-12-09 12:29": na hora local, ou no fuso
 *  que o texto der. */
function quando(texto: string): Date | null {
  const m = DATA.exec(texto.trim());
  if (!m) return null;
  const [ano, mes, dia, hora, minuto] = m.slice(1, 6).map(Number);
  if (!m[6]) return new Date(ano, mes - 1, dia, hora, minuto);
  const fuso = m[6] === "Z" ? 0 : (m[6][0] === "-" ? -1 : 1) * (Number(m[6].slice(1, 3)) * 60 + Number(m[6].slice(-2)));
  return new Date(Date.UTC(ano, mes - 1, dia, hora, minuto) - fuso * 60_000);
}

const doisDigitos = (n: number) => String(n).padStart(2, "0");

/** "2026-12-09 12:29" vira "09/12 12:29", na hora local. */
function curta(texto: string): string {
  const d = quando(texto);
  return d ? `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)} ${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}` : texto;
}

/** O último "PR #N" que o texto cita. */
function ultimoPr(texto: string): string {
  const todos = [...texto.matchAll(/PR #(\d+)/g)];
  return todos.length ? `PR #${todos[todos.length - 1][1]}` : "";
}

const juntar = (...partes: (string | undefined)[]) => partes.filter(Boolean).join(" · ") || undefined;

function cartao(t: TarefaDoQuadro, column: KanbanColumnId, activeAgent: string, extra: Partial<UserStoryCard> = {}): UserStoryCard {
  return {
    id: `quadro-${t.id}`,
    code: t.id,
    cardCode: /^C\d+$/.test(t.id) ? t.id : "",
    title: t.titulo || t.id,
    waveNumber: 0,
    epicTitle: t.tipo,
    storyPoints: 0,
    column,
    activeAgent,
    fonte: "quadro",
    worktreePath: "",
    branchName: "",
    asA: "",
    iWant: "",
    soThat: "",
    originEvidence: "",
    opportunityTitle: "",
    gherkinScenarios: [],
    tasks: [],
    files: [],
    schemaImpact: [],
    screens: [],
    comments: [],
    ...extra,
  };
}

/** Os cartões das tarefas do quadro, na ordem dele. */
export function cartoesDoQuadro(quadro: QuadroDeConstrucao | null, agora: Date): UserStoryCard[] {
  if (!quadro) return [];
  const feitas = new Set(quadro.tarefas.filter((t) => t.fim).map((t) => t.id));
  const espera = esperandoDoQuadro(quadro);
  const perguntasDe = new Map<string, number>();
  for (const p of espera.abertas) for (const id of tarefasDaPergunta(p)) perguntasDe.set(id, (perguntasDe.get(id) ?? 0) + 1);
  const comAchados = new Set(espera.achados.map((a) => a.id));
  return quadro.tarefas.map((t) => {
    const n = perguntasDe.get(t.id.toLowerCase()) ?? 0;
    const esperando = juntar(n ? `${plural(n, "pergunta", "perguntas")} esperando você` : undefined, comAchados.has(t.id) ? "a supervisão deixou achados" : undefined);
    return { ...cartaoDaTarefa(t, feitas, agora), origem: quadro.arquivo, ...(esperando ? { esperando } : {}) };
  });
}

function cartaoDaTarefa(t: TarefaDoQuadro, feitas: Set<string>, agora: Date): UserStoryCard {
  if (t.fim) {
    const fim = t.fim === "sem data" ? "concluída" : `concluída em ${curta(t.fim)}`;
    return cartao(t, "DONE", juntar(fim, ultimoPr(t.resumo)) ?? fim);
  }
  if (t.pasta) {
    const nota = t.ultima_nota && quando(t.ultima_nota) ? `${curta(t.ultima_nota)} · ${t.ultima_nota.replace(DATA, "")}` : t.ultima_nota;
    // Sem nota nenhuma, conta de quando foi pega; com notas sem data, não se sabe, e não conta.
    const desde = quando(t.ultima_nota) ?? (t.notas === 0 ? quando(t.inicio) : null);
    const horas = desde ? Math.floor((agora.getTime() - desde.getTime()) / 3_600_000) : 0;
    const aviso = horas >= HORAS_SEM_NOTA ? `${horas} h sem nota` : undefined;
    return cartao(t, "CODING_GREEN", t.quem || "em andamento", { nota: nota || undefined, avisoDaFonte: aviso });
  }
  const falta = t.depende.filter((d) => !feitas.has(d));
  const largada = t.largadas ? `largada ${plural(t.largadas, "vez", "vezes")}` : undefined;
  return cartao(t, "BACKLOG", juntar(falta.length ? `espera ${falta.join(", ")}` : "livre, pode pegar", largada) ?? "");
}

/**
 * O branch e o PR do git com o código de uma tarefa pega ou feita entram no cartão dela, sem
 * cartão próprio. A pega vai para a coluna que o git dá ao branch; a feita fica em Feita, com o
 * aviso de conferir na mão quando o git ainda vê trabalho no branch, e a pega cujo PR já entrou
 * na base avisa. Só o primeiro branch entra no cartão, e o PR da feita só quando ela não cita
 * outro: o segundo branch e o PR de outro número ficam à parte. A tarefa livre ou esperando não
 * pega nada do git: o cartão do git fica à parte, e as duas fontes aparecem, sem o painel
 * escolher uma (RN-17).
 */
export function juntarAoQuadro(doQuadro: UserStoryCard[], doGit: UserStoryCard[]): { cartoes: UserStoryCard[]; resto: UserStoryCard[] } {
  const cartoes = doQuadro.map((c) => ({ ...c }));
  const porCodigo = new Map(cartoes.filter((c) => c.column !== "BACKLOG").map((c) => [c.code.toLowerCase(), c]));
  const quem = new Map(cartoes.map((c) => [c, c.activeAgent]));
  const comBranch = new Set<UserStoryCard>();
  const resto: UserStoryCard[] = [];
  for (const g of doGit) {
    const c = porCodigo.get(g.code.toLowerCase());
    if (!c) {
      resto.push(g);
      continue;
    }
    if (g.id.startsWith("pr-")) {
      const numero = /#(\d+)/.exec(g.activeAgent)?.[1] ?? "";
      const base = / na (.+)$/.exec(g.activeAgent)?.[1] ?? "base";
      const citado = /PR #(\d+)/.exec(c.activeAgent)?.[1];
      if (c.column !== "DONE") c.avisoDaFonte = juntar(c.avisoDaFonte, `o PR #${numero} já entrou na ${base}, e o quadro ainda dá a tarefa em andamento`);
      else if (!citado) c.activeAgent = `${c.activeAgent} · PR #${numero}`;
      else if (citado !== numero) resto.push(g);
      continue;
    }
    if (comBranch.has(c)) {
      resto.push(g);
      continue;
    }
    comBranch.add(c);
    c.worktreePath = g.worktreePath;
    c.branchName = g.branchName;
    if (c.column === "DONE") {
      c.avisoDaFonte = juntar(c.avisoDaFonte, `o git ainda vê trabalho em ${g.branchName}, conferir na mão`);
    } else {
      c.column = g.column;
      c.activeAgent = juntar(quem.get(c), g.activeAgent) ?? "";
    }
  }
  return { cartoes, resto };
}
