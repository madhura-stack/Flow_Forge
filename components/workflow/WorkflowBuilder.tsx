"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Play,
  History,
  X,
  RefreshCw,
} from "lucide-react";

import Button from "@/components/ui/Button";
import NodePalette from "./NodePalette";
import WorkflowCanvas from "./WorkflowCanvas";
import NodeConfigPanel from "./NodeConfigPanel";

import type {
  StepType,
  Workflow,
  WorkflowStep,
} from "@/lib/types";

type WorkflowBuilderProps = {
  workflow: Workflow;
  initialSteps: WorkflowStep[];

  onSave?: (
    name: string,
    steps: WorkflowStep[]
  ) => Promise<void> | void;

  onPublish?: (
    name: string,
    steps: WorkflowStep[]
  ) => Promise<void> | void;
};

type WorkflowRun = {
  id: string;
  workflow_id: string;
  status: string;
  output?: unknown;
  error?: string | null;
  started_at?: string;
  completed_at?: string | null;
};

let idCounter = 0;

function tempId() {
  idCounter += 1;
  return `tmp-${Date.now()}-${idCounter}`;
}

export default function WorkflowBuilder({
  workflow,
  initialSteps,
  onSave,
  onPublish,
}: WorkflowBuilderProps) {
  const router = useRouter();

  const [name, setName] = useState(workflow.name);

  const [steps, setSteps] = useState<WorkflowStep[]>(
    [...initialSteps].sort(
      (a, b) => a.position - b.position
    )
  );

  const [selectedStepId, setSelectedStepId] =
    useState<string | null>(null);

  const [saving, setSaving] = useState(false);

  const [running, setRunning] = useState(false);

  const [runResult, setRunResult] =
    useState<unknown>(null);

  const [runError, setRunError] = useState("");

  const [showHistory, setShowHistory] =
    useState(false);

  const [runs, setRuns] = useState<WorkflowRun[]>([]);

  const [historyLoading, setHistoryLoading] =
    useState(false);

  const [historyError, setHistoryError] =
    useState("");

  const selectedStep =
    steps.find(
      (step) => step.id === selectedStepId
    ) ?? null;

  /*
   * Add node
   */
  const handleAddNode = useCallback(
    (type: StepType) => {
      const newStep: WorkflowStep = {
        id: tempId(),
        workflow_id: workflow.id,
        position: steps.length,
        type,
        config: {},
        created_at: new Date().toISOString(),
      };

      setSteps((prev) => [
        ...prev,
        newStep,
      ]);

      setSelectedStepId(newStep.id);
    },
    [steps.length, workflow.id]
  );

  /*
   * Move node
   */
  const handleMoveStep = useCallback(
    (id: string, position: number) => {
      setSteps((prev) =>
        prev.map((step) =>
          step.id === id
            ? {
                ...step,
                position,
              }
            : step
        )
      );
    },
    []
  );

  /*
   * Delete node
   */
  const handleDeleteStep = useCallback(
    (id: string) => {
      setSteps((prev) =>
        prev
          .filter(
            (step) => step.id !== id
          )
          .map((step, index) => ({
            ...step,
            position: index,
          }))
      );

      setSelectedStepId(
        (current) =>
          current === id ? null : current
      );
    },
    []
  );

  /*
   * Update node configuration
   */
  const handleConfigChange = useCallback(
    (updates: Partial<WorkflowStep>) => {
      if (!selectedStepId) {
        return;
      }

      setSteps((prev) =>
        prev.map((step) =>
          step.id === selectedStepId
            ? {
                ...step,
                ...updates,
              }
            : step
        )
      );
    },
    [selectedStepId]
  );

  /*
   * Save / Publish
   */
  const runAction = async (
    action?: (
      name: string,
      steps: WorkflowStep[]
    ) => Promise<void> | void
  ) => {
    if (!action) {
      return;
    }

    setSaving(true);

    try {
      await action(name, steps);
    } catch (error) {
      console.error(
        "Workflow action error:",
        error
      );
    } finally {
      setSaving(false);
    }
  };

  /*
   * Load run history
   */
  const loadRunHistory = async () => {
    setHistoryLoading(true);
    setHistoryError("");

    try {
      const response = await fetch(
        `/api/workflows/${workflow.id}/runs`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
        }
      );

      const data = await response.json();

      console.log(
        "RUN HISTORY RESPONSE:",
        data
      );

      if (!response.ok) {
        throw new Error(
          data.error ||
            "Failed to load run history"
        );
      }

      /*
       * Your API currently returns:
       *
       * {
       *   runs: [...]
       * }
       *
       * But this also supports:
       *
       * {
       *   data: {
       *     runs: [...]
       *   }
       * }
       */
      const history =
        Array.isArray(data.runs)
          ? data.runs
          : Array.isArray(data.data?.runs)
          ? data.data.runs
          : [];

      setRuns(history);
    } catch (error) {
      console.error(
        "Load run history error:",
        error
      );

      setHistoryError(
        error instanceof Error
          ? error.message
          : "Failed to load run history"
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  /*
   * Load history when panel opens
   */
  useEffect(() => {
    if (showHistory) {
      loadRunHistory();
    }
  }, [showHistory, workflow.id]);

  /*
   * Run workflow
   */
  const handleRunWorkflow = async () => {
    setRunning(true);
    setRunError("");
    setRunResult(null);

    try {
      const response = await fetch(
        `/api/workflows/${workflow.id}/run`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "Failed to run workflow"
        );
      }

      console.log(
        "Workflow execution result:",
        data
      );

      setRunResult(data);

      /*
       * Refresh history after successful run
       */
      await loadRunHistory();
    } catch (error) {
      console.error(
        "Workflow execution error:",
        error
      );

      setRunError(
        error instanceof Error
          ? error.message
          : "Failed to run workflow"
      );

      /*
       * Even if the run fails, refresh history
       * because the API may have created a failed run.
       */
      await loadRunHistory();
    } finally {
      setRunning(false);
    }
  };

  /*
   * Format date
   */
  const formatDate = (
    value?: string | null
  ) => {
    if (!value) {
      return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleString();
  };

  /*
   * Status styling
   */
  const statusClass = (
    status: string
  ) => {
    switch (
      status.toLowerCase()
    ) {
      case "completed":
      case "success":
        return "bg-green-950/50 text-green-400 border-green-900";

      case "failed":
      case "error":
        return "bg-red-950/50 text-red-400 border-red-900";

      case "running":
        return "bg-yellow-950/50 text-yellow-400 border-yellow-900";

      default:
        return "bg-gray-900 text-gray-400 border-gray-700";
    }
  };

  return (
    <div className="flex h-screen flex-col bg-[#0F1115]">

      {/* HEADER */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#242832] bg-[#14161C] px-4">

        <div className="flex items-center gap-3">

          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              router.push("/workflows")
            }
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>

          <div className="h-5 w-px bg-[#242832]" />

          <input
            value={name}
            onChange={(e) =>
              setName(e.target.value)
            }
            aria-label="Workflow name"
            className="rounded-md bg-transparent px-2 py-1 text-sm font-medium text-[#E5E7EB] focus:bg-[#1A1D26] focus:outline-none"
          />

        </div>

        <div className="flex items-center gap-2">

          {/* SAVE */}
          <Button
            variant="secondary"
            size="sm"
            disabled={
              saving || running
            }
            onClick={() =>
              runAction(onSave)
            }
          >
            {saving
              ? "Saving..."
              : "Save"}
          </Button>

          {/* RUN */}
          <Button
            size="sm"
            disabled={
              saving || running
            }
            onClick={
              handleRunWorkflow
            }
          >
            <Play className="h-4 w-4" />

            {running
              ? "Running..."
              : "Run"}
          </Button>

          {/* RUN HISTORY */}
          <Button
            variant="secondary"
            size="sm"
            disabled={
              saving || running
            }
            onClick={() =>
              setShowHistory(true)
            }
          >
            <History className="h-4 w-4" />
            History
          </Button>

          {/* PUBLISH */}
          <Button
            size="sm"
            disabled={
              saving || running
            }
            onClick={() =>
              runAction(onPublish)
            }
          >
            {saving
              ? "Publishing..."
              : "Publish"}
          </Button>

        </div>

      </header>

      {/* BUILDER */}
      <div className="flex flex-1 overflow-hidden">

        {/* LEFT */}
        <NodePalette
          onAddNode={
            handleAddNode
          }
        />

        {/* CANVAS */}
        <div className="relative flex flex-1 overflow-hidden">

          <WorkflowCanvas
            steps={steps}
            selectedStepId={
              selectedStepId
            }
            onSelectStep={
              setSelectedStepId
            }
            onDeleteStep={
              handleDeleteStep
            }
          />

          {/* RUN RESULT */}
          {(runResult ||
            runError) && (
            <div className="absolute bottom-4 left-4 right-4 z-20 max-h-64 overflow-auto rounded-lg border border-[#2A2F3A] bg-[#14161C] p-4 shadow-xl">

              <div className="mb-2 flex items-center justify-between">

                <h3 className="text-sm font-semibold text-[#E5E7EB]">
                  Workflow Execution
                </h3>

                <button
                  type="button"
                  onClick={() => {
                    setRunResult(
                      null
                    );
                    setRunError("");
                  }}
                  className="text-xs text-[#9CA3AF] hover:text-white"
                >
                  Close
                </button>

              </div>

              {runError ? (
                <div className="rounded-md border border-red-900 bg-red-950/40 p-3 text-sm text-red-400">
                  {runError}
                </div>
              ) : (
                <pre className="overflow-auto rounded-md bg-[#0F1115] p-3 text-xs text-[#D1D5DB]">
                  {JSON.stringify(
                    runResult,
                    null,
                    2
                  )}
                </pre>
              )}

            </div>
          )}

        </div>

        {/* RIGHT */}
        <NodeConfigPanel
          step={selectedStep}
          onChange={
            handleConfigChange
          }
        />

      </div>

      {/* RUN HISTORY OVERLAY */}
      {showHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">

          <div className="flex max-h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[#2A2F3A] bg-[#14161C] shadow-2xl">

            {/* HISTORY HEADER */}
            <div className="flex shrink-0 items-center justify-between border-b border-[#2A2F3A] px-5 py-4">

              <div>
                <h2 className="text-base font-semibold text-[#E5E7EB]">
                  Run History
                </h2>

                <p className="mt-1 text-xs text-[#9CA3AF]">
                  {workflow.name}
                </p>
              </div>

              <div className="flex items-center gap-2">

                <button
                  type="button"
                  onClick={
                    loadRunHistory
                  }
                  disabled={
                    historyLoading
                  }
                  className="rounded-md p-2 text-[#9CA3AF] hover:bg-[#1F232C] hover:text-white disabled:opacity-50"
                  title="Refresh"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${
                      historyLoading
                        ? "animate-spin"
                        : ""
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setShowHistory(
                      false
                    )
                  }
                  className="rounded-md p-2 text-[#9CA3AF] hover:bg-[#1F232C] hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>

              </div>

            </div>

            {/* HISTORY CONTENT */}
            <div className="flex-1 overflow-y-auto p-5">

              {historyLoading &&
              runs.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#9CA3AF]">
                  Loading run history...
                </div>
              ) : historyError ? (
                <div className="rounded-lg border border-red-900 bg-red-950/40 p-4 text-sm text-red-400">
                  {historyError}
                </div>
              ) : runs.length === 0 ? (
                <div className="py-12 text-center">

                  <History className="mx-auto mb-3 h-8 w-8 text-[#4B5563]" />

                  <p className="text-sm text-[#9CA3AF]">
                    No workflow runs yet.
                  </p>

                  <p className="mt-1 text-xs text-[#6B7280]">
                    Run this workflow to see
                    executions here.
                  </p>

                </div>
              ) : (
                <div className="space-y-3">

                  {runs.map((run) => (
                    <div
                      key={run.id}
                      className="rounded-lg border border-[#2A2F3A] bg-[#0F1115]"
                    >

                      {/* RUN SUMMARY */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A2F3A] px-4 py-3">

                        <div className="flex items-center gap-3">

                          <span
                            className={`rounded-full border px-2.5 py-1 text-xs font-medium ${statusClass(
                              run.status
                            )}`}
                          >
                            {run.status}
                          </span>

                          <span className="font-mono text-xs text-[#6B7280]">
                            {run.id}
                          </span>

                        </div>

                        <div className="text-right text-xs text-[#9CA3AF]">

                          <div>
                            Started:{" "}
                            {formatDate(
                              run.started_at
                            )}
                          </div>

                          <div>
                            Completed:{" "}
                            {formatDate(
                              run.completed_at
                            )}
                          </div>

                        </div>

                      </div>

                      {/* ERROR */}
                      {run.error && (
                        <div className="border-b border-[#2A2F3A] px-4 py-3">

                          <p className="mb-1 text-xs font-medium text-red-400">
                            Error
                          </p>

                          <pre className="overflow-auto whitespace-pre-wrap rounded-md bg-red-950/30 p-3 text-xs text-red-300">
                            {run.error}
                          </pre>

                        </div>
                      )}

                      {/* OUTPUT */}
                      {run.output !==
                        undefined &&
                        run.output !==
                          null && (
                          <div className="px-4 py-3">

                            <p className="mb-1 text-xs font-medium text-[#9CA3AF]">
                              Output
                            </p>

                            <pre className="max-h-64 overflow-auto rounded-md bg-[#14161C] p-3 text-xs text-[#D1D5DB]">
                              {JSON.stringify(
                                run.output,
                                null,
                                2
                              )}
                            </pre>

                          </div>
                        )}

                    </div>
                  ))}

                </div>
              )}

            </div>

          </div>

        </div>
      )}

    </div>
  );
}