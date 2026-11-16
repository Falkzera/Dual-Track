import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  CircleDashed,
  HelpCircle,
  XCircle,
  Loader2,
  Server,
  Database,
  Terminal,
  RefreshCw,
  FileCode2,
  PlayCircle,
  Layers,
  Cpu,
} from "lucide-react";
import {
  inspectOrbStackAndTests,
  OrbStackAndTestsSnapshot,
  OrbStackVmInfo,
  TestQueueRunItem,
} from "../services/tauriBridge";

interface OrbStackTestQueueViewProps {
  repoPath: string | null;
  onOpenTestFile?: (filePath: string) => void;
}

export const OrbStackTestQueueView: React.FC<OrbStackTestQueueViewProps> = ({
  repoPath,
  onOpenTestFile,
}) => {
  const [snapshot, setSnapshot] = useState<OrbStackAndTestsSnapshot | null>(
    null
  );
  const [selectedRunId, setSelectedRunId] = useState<string>("");
  const [selectedVmName, setSelectedVmName] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<
    "all" | "running" | "e2e" | "unit"
  >("all");
  const [detailTab, setDetailTab] = useState<"cases" | "raw">("cases");

  // A leitura leva centenas de milissegundos (orb, docker, ps, logs): uma de cada vez,
  // sem empilhar pedidos quando a anterior ainda não voltou.
  const lendoRef = useRef<string | null>(null);
  const repoPathRef = useRef(repoPath);
  repoPathRef.current = repoPath;
  async function refreshData() {
    const alvo = repoPath ?? "";
    if (lendoRef.current === alvo) return;
    lendoRef.current = alvo;
    try {
      const data = await inspectOrbStackAndTests(repoPath);
      if (data && (repoPathRef.current ?? "") === alvo) {
        setSnapshot(data);
        setSelectedRunId((atual) => atual || data.test_queue[0]?.id || "");
      }
    } finally {
      if (lendoRef.current === alvo) lendoRef.current = null;
    }
  }

  useEffect(() => {
    setSnapshot(null);
    setSelectedRunId("");
    refreshData();
    const timer = setInterval(refreshData, 4000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repoPath]);

  const filteredQueue = useMemo<TestQueueRunItem[]>(() => {
    const list = snapshot?.test_queue || [];
    if (filterMode === "running") {
      return list.filter((item) => item.status === "RUNNING");
    }
    if (filterMode === "e2e") {
      return list.filter(
        (item) =>
          item.title.toLowerCase().includes("playwright") ||
          item.title.toLowerCase().includes("e2e") ||
          item.command.toLowerCase().includes("playwright")
      );
    }
    if (filterMode === "unit") {
      return list.filter(
        (item) =>
          item.title.toLowerCase().includes("vitest") ||
          item.title.toLowerCase().includes("verificação") ||
          item.command.toLowerCase().includes("vitest") ||
          item.command.toLowerCase().includes("check")
      );
    }
    return list;
  }, [snapshot, filterMode]);

  const selectedRun = useMemo<TestQueueRunItem | null>(() => {
    if (!filteredQueue.length) return null;
    return (
      filteredQueue.find((r) => r.id === selectedRunId) || filteredQueue[0]
    );
  }, [filteredQueue, selectedRunId]);

  const selectedVm = useMemo<OrbStackVmInfo | null>(() => {
    if (!selectedVmName || !snapshot?.vms) return null;
    return snapshot.vms.find((v) => v.name === selectedVmName) || null;
  }, [snapshot, selectedVmName]);

  const runningCount = useMemo(
    () =>
      (snapshot?.test_queue || []).filter((i) => i.status === "RUNNING").length,
    [snapshot]
  );

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#0b0c0f] text-zinc-200 select-none overflow-hidden">
      {/* =====================================================================
          FAIXA SUPERIOR: VMs DO ORBSTACK & CONTAINERS DE TESTE
         ===================================================================== */}
      <div className="px-4 py-2.5 bg-[#0e1016] border-b border-[#191d26] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-300 mr-1">
            <Server className="w-3.5 h-3.5 text-indigo-400" />
            <span>OrbStack VMs:</span>
          </div>

          {(snapshot?.vms || []).map((vm) => {
            const isSel = selectedVmName === vm.name;
            const isRunning = vm.state === "running";
            return (
              <button
                key={vm.name}
                type="button"
                onClick={() =>
                  setSelectedVmName((prev) =>
                    prev === vm.name ? null : vm.name
                  )
                }
                className={`px-2.5 py-1 rounded-md border text-xs flex items-center gap-2 cursor-pointer transition ${
                  isSel
                    ? "bg-indigo-600/20 border-indigo-500 text-white"
                    : "bg-[#13161f] hover:bg-[#191d29] border-[#212634] text-zinc-300"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isRunning ? "bg-emerald-400" : "bg-zinc-500"
                  }`}
                />
                <span className="font-mono font-medium text-[11px]">
                  {vm.name}
                </span>
                <span className="text-[10px] font-mono text-zinc-500">
                  {vm.ip}
                </span>
                {vm.active_processes.length > 0 && (
                  <span className="px-1 rounded bg-emerald-500/15 text-emerald-300 font-mono text-[10px]">
                    {vm.active_processes.length} proc
                  </span>
                )}
              </button>
            );
          })}

          <div className="h-4 w-[1px] bg-[#1e2330] mx-1" />

          {/* Containers de Banco/App usados nos testes */}
          {(snapshot?.containers || []).slice(0, 3).map((c) => (
            <div
              key={c.id}
              className="px-2 py-1 rounded bg-[#12151d] border border-[#1d2230] flex items-center gap-1.5 text-[11px] font-mono text-zinc-400"
              title={`${c.image} — ${c.status}`}
            >
              <Database className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="truncate max-w-[155px]">{c.name}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={refreshData}
          className="px-2 py-1 rounded bg-[#141720] hover:bg-[#1b202c] border border-[#222736] text-xs text-zinc-300 flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Atualizar</span>
        </button>
      </div>

      {/* Se o usuário clicou em uma VM do OrbStack para inspecionar os runners dentro dela */}
      {selectedVm && (
        <div className="px-4 py-2.5 bg-[#121622] border-b border-indigo-500/30 text-xs">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2">
              <Cpu className="w-3.5 h-3.5 text-indigo-400" />
              <span className="font-semibold text-zinc-100">
                VM OrbStack: {selectedVm.name} ({selectedVm.distro} ·{" "}
                {selectedVm.arch} · {selectedVm.size} · IP {selectedVm.ip})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedVmName(null)}
              className="text-[11px] text-zinc-400 hover:text-white cursor-pointer"
            >
              Fechar detalhe da VM ✕
            </button>
          </div>
          <div className="space-y-1 font-mono text-[11px] text-zinc-300 max-h-28 overflow-y-auto">
            {selectedVm.active_processes.length > 0 ? (
              selectedVm.active_processes.map((proc, idx) => (
                <div
                  key={idx}
                  className="px-2 py-1 rounded bg-[#0c0e14] border border-[#1d2332] truncate"
                >
                  {proc}
                </div>
              ))
            ) : (
              <div className="text-zinc-500">
                Nenhum runner/teste ativo no momento dentro desta VM.
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          CORPO PRINCIPAL: FILA VERTICAL DE TESTES (ESQ) + DETALHAMENTO (DIR)
         ===================================================================== */}
      <div className="flex-1 grid grid-cols-12 min-h-0 overflow-hidden">
        {/* COLUNA ESQUERDA (5 cols): FILA VERTICAL COM SPINNER */}
        <div className="col-span-5 border-r border-[#181b24] bg-[#0d0f14] flex flex-col min-h-0 overflow-hidden">
          <div className="px-3 py-2 border-b border-[#181b24] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1">
              {[
                {
                  id: "all",
                  label: `Fila (${snapshot?.test_queue.length || 0})`,
                },
                {
                  id: "running",
                  label: `Rodando (${runningCount})`,
                },
                { id: "e2e", label: "Playwright E2E" },
                { id: "unit", label: "Vitest & Checks" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterMode(f.id as typeof filterMode)}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer transition ${
                    filterMode === f.id
                      ? "bg-[#1f2433] text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#151821]">
            {filteredQueue.map((item) => {
              const isSelected = selectedRun?.id === item.id;
              const isRunning = item.status === "RUNNING";
              const isFailed = item.status === "FAILED";
              const isUnknown = item.status === "UNKNOWN" || item.status === "QUEUED";

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedRunId(item.id)}
                  className={`w-full text-left p-3 transition cursor-pointer flex items-start gap-2.5 ${
                    isSelected
                      ? "bg-[#161b26] border-l-2 border-l-indigo-500"
                      : "hover:bg-[#12151e]"
                  }`}
                >
                  {/* Ícone de Status: Spinner animado quando RUNNING! */}
                  <div className="mt-0.5 shrink-0">
                    {isRunning ? (
                      <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />
                    ) : isFailed ? (
                      <XCircle className="w-4 h-4 text-rose-400" />
                    ) : isUnknown ? (
                      <HelpCircle className="w-4 h-4 text-zinc-500" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-[#131722] border border-[#222838] text-indigo-300">
                        {item.source_step}
                      </span>
                      <span className="font-mono text-[10px] text-zinc-500 shrink-0">
                        {item.age_label}
                      </span>
                    </div>

                    <div className="text-xs font-medium text-zinc-100 leading-snug truncate">
                      {item.title}
                    </div>

                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-mono truncate ${
                          isRunning
                            ? "text-amber-300"
                            : isFailed
                            ? "text-rose-300"
                            : isUnknown
                            ? "text-zinc-400"
                            : "text-emerald-400"
                        }`}
                      >
                        {item.summary_badge}
                      </span>

                      {item.sub_tests.length > 0 && (
                        <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                          {item.sub_tests.length} itens →
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* COLUNA DIREITA (7 cols): DETALHAMENTO COMPLETO DO TESTE SELECIONADO */}
        <div className="col-span-7 flex flex-col min-h-0 bg-[#0b0c0f] overflow-hidden">
          {selectedRun ? (
            <>
              <div className="p-3.5 border-b border-[#181b24] bg-[#0f1219] space-y-2 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {selectedRun.status === "RUNNING" ? (
                      <Loader2 className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
                    ) : selectedRun.status === "FAILED" ? (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    ) : selectedRun.status === "UNKNOWN" || selectedRun.status === "QUEUED" ? (
                      <HelpCircle className="w-4 h-4 text-zinc-500 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                    <h3 className="text-xs font-semibold text-zinc-100 truncate">
                      {selectedRun.title}
                    </h3>
                  </div>

                  <span className="px-2 py-0.5 rounded font-mono text-[11px] bg-[#161a24] border border-[#242a3a] text-emerald-300 shrink-0">
                    {selectedRun.summary_badge}
                  </span>
                </div>

                <div className="p-2 rounded bg-[#0b0d12] border border-[#191d28] font-mono text-[11px] text-zinc-300 overflow-x-auto whitespace-nowrap">
                  $ {selectedRun.command}
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setDetailTab("cases")}
                      className={`px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1.5 cursor-pointer transition ${
                        detailTab === "cases"
                          ? "bg-indigo-600 text-white"
                          : "text-zinc-400 hover:text-zinc-200 bg-[#141821]"
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>
                        Casos de Teste ({selectedRun.sub_tests.length})
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDetailTab("raw")}
                      className={`px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1.5 cursor-pointer transition ${
                        detailTab === "raw"
                          ? "bg-indigo-600 text-white"
                          : "text-zinc-400 hover:text-zinc-200 bg-[#141821]"
                      }`}
                    >
                      <Terminal className="w-3.5 h-3.5" />
                      <span>Saída do Log / Terminal</span>
                    </button>
                  </div>

                  <span className="text-[11px] font-mono text-zinc-500">
                    Passo: {selectedRun.source_step}
                  </span>
                </div>
              </div>

              {/* ABA 1: LISTA VERTICAL DE CASOS DE TESTE INDIVIDUAIS */}
              {detailTab === "cases" ? (
                <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
                  {selectedRun.sub_tests.map((sub, i) => {
                    const isSubRunning = sub.status === "RUNNING";
                    const isSubFailed = sub.status === "FAILED";
                    const isSubSkipped = sub.status === "SKIPPED";
                    const cleanPath = sub.file_path.split(":")[0];
                    const canOpenFile =
                      cleanPath.endsWith(".ts") || cleanPath.endsWith(".tsx");

                    return (
                      <div
                        key={i}
                        className="p-2.5 rounded-md bg-[#11141c] border border-[#1c212e] hover:border-[#293042] flex items-start justify-between gap-3 transition"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          {isSubRunning ? (
                            <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0 mt-0.5" />
                          ) : isSubFailed ? (
                            <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                          ) : isSubSkipped ? (
                            <CircleDashed className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          )}

                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-[10px] text-indigo-400 font-semibold">
                                {sub.index_label}
                              </span>
                              <span className="px-1.5 py-0.2 rounded bg-[#181c28] text-zinc-300 font-mono text-[10px]">
                                {sub.suite_or_project}
                              </span>
                              <span className="font-mono text-[10px] text-zinc-500">
                                {sub.file_path}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-200 leading-snug select-text">
                              {sub.title}
                            </p>
                          </div>
                        </div>

                        {canOpenFile && onOpenTestFile && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenTestFile(
                                cleanPath.startsWith("apps/web/")
                                  ? cleanPath
                                  : `apps/web/${cleanPath}`
                              )
                            }
                            className="px-2 py-1 rounded bg-[#171b26] hover:bg-[#202636] border border-[#252c3e] text-[10px] font-mono text-indigo-300 flex items-center gap-1 shrink-0 cursor-pointer"
                            title="Abrir arquivo de teste no Editor Dracula"
                          >
                            <FileCode2 className="w-3 h-3" />
                            <span>Ver código</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* ABA 2: LOG BRUTO DA EXECUÇÃO */
                <div className="flex-1 overflow-auto p-3">
                  <pre className="p-3 rounded-lg bg-[#0d1017] border border-[#1b202c] font-mono text-xs text-zinc-300 whitespace-pre-wrap leading-relaxed select-text">
                    {selectedRun.raw_output}
                  </pre>
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-zinc-500">
              Selecione uma execução de teste na fila à esquerda para ver os detalhes.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
