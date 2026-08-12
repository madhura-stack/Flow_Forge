"use client";

import { useState } from "react";
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Workflow as WorkflowIcon,
  Trash2,
} from "lucide-react";

import WorkflowNode from "./WorkflowNode";
import type { WorkflowStep } from "@/lib/types";

type WorkflowCanvasProps = {
  steps: WorkflowStep[];
  selectedStepId: string | null;
  onSelectStep: (id: string | null) => void;
  onDeleteStep: (id: string) => void;
};

export default function WorkflowCanvas({
  steps,
  selectedStepId,
  onSelectStep,
  onDeleteStep,
}: WorkflowCanvasProps) {
  const [zoom, setZoom] = useState(1);

  /*
   * ---------------------------------------------------------
   * CANVAS DIMENSIONS
   * ---------------------------------------------------------
   *
   * Nodes are positioned in a 3-column grid:
   *
   * column: 280px
   * row:    180px
   *
   * We calculate the required canvas size so the browser
   * knows there is content to scroll to.
   */
  const maxPosition =
    steps.length > 0
      ? Math.max(...steps.map((step) => step.position))
      : 0;

  const maxColumn = maxPosition % 3;
  const maxRow = Math.floor(maxPosition / 3);

  const nodeWidth = 280;
  const nodeHeight = 500;

  const contentWidth = Math.max(
    1000,
    80 + maxColumn * 280 + nodeWidth + 100
  );

  const contentHeight = Math.max(
    700,
    100 + maxRow * 180 + nodeHeight + 100
  );

  /*
   * The wrapper dimensions need to account for zoom.
   * Otherwise zoomed content can get clipped before the
   * scrollbar reaches it.
   */
  const scaledWidth = contentWidth * zoom;
  const scaledHeight = contentHeight * zoom;

  return (
    <div
      className="relative min-h-0 flex-1 overflow-auto bg-[#0F1115]"
      style={{
        backgroundImage:
          "radial-gradient(#242832 1px, transparent 1px)",
        backgroundSize: "20px 20px",
      }}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) {
          onSelectStep(null);
        }
      }}
    >
      {/* =====================================================
          EMPTY CANVAS
      ===================================================== */}

      {steps.length === 0 ? (
        <div className="flex h-full min-h-[500px] flex-col items-center justify-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1A1D26]">
            <WorkflowIcon className="h-5 w-5 text-[#4B5563]" />
          </div>

          <h3 className="mt-4 text-sm font-semibold text-[#E5E7EB]">
            Canvas is empty
          </h3>

          <p className="mt-1 max-w-xs text-sm text-[#6B7280]">
            Add a node from the palette on the left to start
            building your workflow.
          </p>
        </div>
      ) : (
        /*
         * =====================================================
         * SCROLLABLE CANVAS
         * =====================================================
         *
         * This outer div creates the actual scroll area.
         */
        <div
          className="relative shrink-0"
          style={{
            width: `${scaledWidth}px`,
            height: `${scaledHeight}px`,
          }}
        >
          {/* =================================================
              ZOOMED WORKFLOW CONTENT
          ================================================= */}

          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{
              width: `${contentWidth}px`,
              height: `${contentHeight}px`,
              transform: `scale(${zoom})`,
            }}
          >
            {steps.map((step) => {
              const x =
                80 + (step.position % 3) * 280;

              const y =
                100 +
                Math.floor(step.position / 3) * 180;

              const isSelected =
                step.id === selectedStepId;

              return (
                <div
                  key={step.id}
                  className="absolute"
                  style={{
                    left: `${x}px`,
                    top: `${y}px`,
                  }}
                >
                  {/* Workflow node */}
                  <WorkflowNode
                    step={step}
                    selected={isSelected}
                    onSelect={() =>
                      onSelectStep(step.id)
                    }
                    onDelete={() =>
                      onDeleteStep(step.id)
                    }
                  />

                  {/* Delete button */}
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();

                      const confirmed =
                        window.confirm(
                          `Delete ${step.type} node?`
                        );

                      if (confirmed) {
                        onDeleteStep(step.id);
                      }
                    }}
                    className="mt-2 flex w-56 items-center justify-center gap-2 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Node
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================
          ZOOM CONTROLS
      ===================================================== */}

      <div className="sticky bottom-4 left-full z-50 mr-4 mt-[-52px] flex w-fit translate-x-[-100%] items-center gap-1 rounded-lg border border-[#2A2E38] bg-[#1A1D26] p-1 shadow-lg">
        {/* Zoom out */}
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => {
            setZoom((current) =>
              Math.max(
                0.5,
                Number(
                  (current - 0.1).toFixed(1)
                )
              )
            );
          }}
          className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-[#242832] hover:text-white"
        >
          <ZoomOut className="h-4 w-4" />
        </button>

        {/* Zoom percentage */}
        <span className="w-10 text-center font-mono text-xs text-[#9CA3AF]">
          {Math.round(zoom * 100)}%
        </span>

        {/* Zoom in */}
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => {
            setZoom((current) =>
              Math.min(
                2,
                Number(
                  (current + 0.1).toFixed(1)
                )
              )
            );
          }}
          className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-[#242832] hover:text-white"
        >
          <ZoomIn className="h-4 w-4" />
        </button>

        <div className="mx-1 h-4 w-px bg-[#2A2E38]" />

        {/* Reset zoom */}
        <button
          type="button"
          aria-label="Reset zoom"
          onClick={() => setZoom(1)}
          className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-[#242832] hover:text-white"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}