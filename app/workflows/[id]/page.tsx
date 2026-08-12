"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import WorkflowBuilder from "@/components/workflow/WorkflowBuilder";

import type {
  Workflow,
  WorkflowStep,
} from "@/lib/types";

export default function WorkflowPage() {
  const params = useParams();
  const router = useRouter();

  const workflowId = params.id as string;

  const [workflow, setWorkflow] =
    useState<Workflow | null>(null);

  const [steps, setSteps] =
    useState<WorkflowStep[]>([]);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    async function loadWorkflow() {
      try {
        console.log(
          "LOADING WORKFLOW:",
          workflowId
        );

        const response = await fetch(
          `/api/workflows/${workflowId}`,
          {
            cache: "no-store",
          }
        );

        const data = await response.json();

        console.log(
          "WORKFLOW API STATUS:",
          response.status
        );

        console.log(
          "WORKFLOW API RESULT:",
          data
        );

        if (!response.ok) {
          throw new Error(
            data.error ||
              "Failed to load workflow"
          );
        }

        setWorkflow(data.workflow);
        setSteps(data.steps ?? []);

        console.log(
          "WORKFLOW STEPS:",
          data.steps ?? []
        );
      } catch (error) {
        console.error(
          "Failed to load workflow:",
          error
        );
      } finally {
        setLoading(false);
      }
    }

    if (workflowId) {
      loadWorkflow();
    }
  }, [workflowId]);

  async function saveWorkflow(
    name: string,
    updatedSteps: WorkflowStep[]
  ) {
    console.log(
      "SAVING WORKFLOW:",
      workflowId
    );

    console.log(
      "SAVING NAME:",
      name
    );

    console.log(
      "SAVING STEPS:",
      updatedSteps
    );

    const response = await fetch(
      `/api/workflows/${workflowId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          steps: updatedSteps,
        }),
      }
    );

    const data = await response.json();

    console.log(
      "SAVE RESPONSE:",
      data
    );

    if (!response.ok) {
      throw new Error(
        data.error ||
          "Failed to save workflow"
      );
    }

    /*
     * Update local state with the saved
     * workflow and newly-created step IDs.
     */
    if (data.workflow) {
      setWorkflow(data.workflow);
    }

    if (data.steps) {
      setSteps(data.steps);
    }

    alert("Workflow saved successfully.");
  }

  async function publishWorkflow(
    name: string,
    updatedSteps: WorkflowStep[]
  ) {
    await saveWorkflow(
      name,
      updatedSteps
    );

    alert(
      "Workflow published successfully."
    );

    router.push("/workflows");
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0F1115] text-white">
        Loading workflow...
      </div>
    );
  }

  if (!workflow) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-[#0F1115] text-white">
        <h1 className="text-lg font-semibold">
          Workflow not found
        </h1>

        <button
          className="mt-4 rounded-md bg-white px-4 py-2 text-black"
          onClick={() =>
            router.push("/workflows")
          }
        >
          Back to workflows
        </button>
      </div>
    );
  }

  return (
    <WorkflowBuilder
      workflow={workflow}
      initialSteps={steps}
      onSave={saveWorkflow}
      onPublish={publishWorkflow}
    />
  );
}