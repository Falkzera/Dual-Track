// Escopo e mapa: o sequenciador de ondas, o faz e não faz, o story map e a matriz CSD com o
// validador de pergunta de entrevista. O sequenciador e a matriz ainda são dados de exemplo
// da Onda 30.

import React, { useEffect, useState } from "react";
import { Check, Lock, Plus, X } from "lucide-react";
import {
  lintInterviewQuestion,
  validateWaveFeatures,
  type BiasLintOutput,
  type WaveValidationOutput,
} from "../../services/tauriBridge";
import type { UserStoryCard } from "../../types";
import { INITIAL_CSD_ITEMS, INITIAL_DOES_LIST, INITIAL_WAVE_FEATURES } from "../../data/initialProject";

const csdItems = INITIAL_CSD_ITEMS;
const doesList = INITIAL_DOES_LIST;
const waveFeatures = INITIAL_WAVE_FEATURES;

interface Props {
  doesNotList: string[];
  setDoesNotList: React.Dispatch<React.SetStateAction<string[]>>;
  syncedStories: UserStoryCard[];
  handleSelectStoryCard: (code: string) => void;
}

export function AbaEscopo({ doesNotList, setDoesNotList, syncedStories, handleSelectStoryCard }: Props) {
  const [escopoSubTab, setEscopoSubTab] = useState<"sequenciador" | "guardrails" | "storymap" | "csd">("sequenciador");
  const [interviewQuestion, setInterviewQuestion] = useState<string>("");
  const [biasResult, setBiasResult] = useState<BiasLintOutput | null>(null);
  const [newDoesNotRule, setNewDoesNotRule] = useState<string>("");
  const [wave30Validation, setWave30Validation] = useState<WaveValidationOutput | null>(null);

  useEffect(() => {
    validateWaveFeatures(waveFeatures, 10).then(setWave30Validation);
  }, []);

  useEffect(() => {
    if (!interviewQuestion.trim()) {
      setBiasResult(null);
      return;
    }
    lintInterviewQuestion(interviewQuestion).then(setBiasResult);
  }, [interviewQuestion]);

  function handleAddDoesNotRule(e: React.FormEvent) {
    e.preventDefault();
    if (!newDoesNotRule.trim()) return;
    setDoesNotList((prev) => [...prev, newDoesNotRule.trim()]);
    setNewDoesNotRule("");
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="h-9 px-4 border-b border-[#181b24] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1">
          {[
            { id: "sequenciador", label: "Sequenciador de Onda" },
            { id: "guardrails", label: "Guardrails (FAZ / NÃO FAZ)" },
            { id: "storymap", label: "Story Map (C86 a C89)" },
            { id: "csd", label: "Matriz CSD & Entrevista" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() =>
                setEscopoSubTab(t.id as typeof escopoSubTab)
              }
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition ${
                escopoSubTab === t.id
                  ? "bg-[#1e2330] text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {escopoSubTab === "sequenciador" && (
          <div className="bg-[#0f1117] border border-[#1a1e28] rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-medium text-zinc-100">
                  Sequenciador da Onda 30 (C86 a C89)
                </h3>
                <p className="text-xs text-zinc-400">
                  Orçamento de esforço das 4 histórias da Rodada Tátil (dados de exemplo, ainda não lidos do mapa)
                </p>
              </div>
              {wave30Validation && (
                <span
                  className={`px-2.5 py-1 rounded text-xs font-mono border ${
                    wave30Validation.is_valid
                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                      : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                  }`}
                >
                  Esforço Total: {wave30Validation.total_effort}/10
                  {wave30Validation.is_valid ? " · dentro das regras" : " · fora das regras"}
                </span>
              )}
            </div>

            {wave30Validation && wave30Validation.violations.length > 0 && (
              <ul className="mb-3 p-2.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 space-y-0.5">
                {wave30Validation.violations.map((v) => (
                  <li key={v}>{v}</li>
                ))}
                <li className="text-amber-300/70">
                  Uma onda pode ficar fora das regras por decisão registrada no mapa (a 30 ficou, com 4 cartões e 10 E).
                </li>
              </ul>
            )}

            <div className="space-y-2">
              {waveFeatures.map((feat) => (
                <div
                  key={feat.id}
                  className="p-3 rounded-md bg-[#13161f] border border-[#1e2330] flex items-center justify-between"
                >
                  <div>
                    <span className="text-xs font-medium text-zinc-200">
                      {feat.title}
                    </span>
                    <div className="text-[11px] font-mono text-zinc-500 mt-0.5">
                      Onda {feat.waveNumber} ·{" "}
                      {feat.storyCodes.join(", ")}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#1b202d] text-zinc-300 font-mono text-xs">
                    {feat.effort} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {escopoSubTab === "guardrails" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-[#0f1117] border border-[#1a1e28] rounded-lg p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-3">
                O que a onda FAZ
              </h3>
              <ul className="space-y-2 text-xs text-zinc-300">
                {doesList.map((item, i) => (
                  <li
                    key={i}
                    className="p-2.5 rounded bg-[#13161f] border border-[#1e2330] flex items-start gap-2"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#0f1117] border border-[#1a1e28] rounded-lg p-4 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-400 mb-1">
                  O que a onda NÃO FAZ
                </h3>
                <p className="text-[11px] text-zinc-500 mb-3">
                  Toda regra vai no contexto do agente (botão "Claude com contexto"). Com
                  <code className="mx-1 font-mono text-zinc-400">[bloqueia: termo1, termo2]</code>
                  no fim, ela também barra comandos com esses termos. As iniciais são as da Onda 30.
                </p>
                <ul className="space-y-2 text-xs text-zinc-300 mb-4">
                  {doesNotList.map((item, i) => {
                    const bloqueia = /\[bloqueia:/i.test(item);
                    return (
                      <li
                        key={`${i}-${item}`}
                        className="p-2.5 rounded bg-[#13161f] border border-[#1e2330] flex items-start gap-2"
                      >
                        {bloqueia ? (
                          <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                        ) : (
                          <X className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                        )}
                        <span className="flex-1">{item}</span>
                        <button
                          type="button"
                          onClick={() => setDoesNotList((lista) => lista.filter((_, j) => j !== i))}
                          title="Tirar esta regra"
                          className="text-zinc-600 hover:text-zinc-300 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <form
                onSubmit={handleAddDoesNotRule}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={newDoesNotRule}
                  onChange={(e) => setNewDoesNotRule(e.target.value)}
                  placeholder="Novo limite (ex: Não usa lib de animação [bloqueia: gsap, framer-motion])"
                  className="flex-1 bg-[#13161f] border border-[#232836] rounded px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar
                </button>
              </form>
            </div>
          </div>
        )}

        {escopoSubTab === "storymap" && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {syncedStories.map((st) => (
              <div
                key={st.id}
                onClick={() => handleSelectStoryCard(st.code)}
                className="p-3 rounded-lg bg-[#0f1117] border border-[#1a1e28] hover:border-indigo-500/40 cursor-pointer transition"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-xs font-semibold text-indigo-400">
                    {st.code}
                  </span>
                  <span className="text-[10px] font-mono text-zinc-500">
                    {st.gherkinScenarios.length} cenários
                  </span>
                </div>
                <p className="text-xs text-zinc-200 mb-2">
                  {st.title}
                </p>
                <div className="text-[11px] font-mono text-zinc-500">
                  {st.tasks.filter((t) => t.status === "DONE").length}/
                  {st.tasks.length} tasks prontas
                </div>
              </div>
            ))}
          </div>
        )}

        {escopoSubTab === "csd" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(["CERTAINTY", "SUPPOSITION", "DOUBT"] as const).map(
                (cat) => {
                  const meta = {
                    CERTAINTY: {
                      title: "Certezas",
                      badge: "text-emerald-400",
                    },
                    SUPPOSITION: {
                      title: "Suposições",
                      badge: "text-amber-400",
                    },
                    DOUBT: {
                      title: "Dúvidas",
                      badge: "text-rose-400",
                    },
                  }[cat];
                  return (
                    <div
                      key={cat}
                      className="bg-[#0f1117] border border-[#1a1e28] rounded-lg p-3.5"
                    >
                      <h3
                        className={`text-xs font-semibold uppercase tracking-wider mb-2.5 ${meta.badge}`}
                      >
                        {meta.title}
                      </h3>
                      <ul className="space-y-2 text-xs text-zinc-300">
                        {csdItems
                          .filter((i) => i.category === cat)
                          .map((item) => (
                            <li
                              key={item.id}
                              className="p-2.5 rounded bg-[#13161f] border border-[#1e2330]"
                            >
                              {item.content}
                            </li>
                          ))}
                      </ul>
                    </div>
                  );
                }
              )}
            </div>

            <div className="bg-[#0f1117] border border-[#1a1e28] rounded-lg p-4">
              <label className="block text-xs font-medium text-zinc-300 mb-2">
                Validador The Mom Test (Detectar Viés de Pergunta)
              </label>
              <input
                type="text"
                value={interviewQuestion}
                onChange={(e) => setInterviewQuestion(e.target.value)}
                placeholder="Ex: Você gostaria que tivesse um fogo subindo na tela?"
                className="w-full bg-[#13161f] border border-[#232836] rounded px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
              />
              {biasResult && (
                <div className="mt-2 text-xs text-zinc-300">
                  {biasResult.has_bias ? (
                    <span className="text-rose-400">
                      {biasResult.warning_message} — Sugestão:{" "}
                      {biasResult.suggested_rewrite}
                    </span>
                  ) : (
                    <span className="text-emerald-400">
                      Pergunta livre de viés futuro (aprovada pelo
                      roteiro C85).
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
