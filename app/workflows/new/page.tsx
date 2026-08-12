"use client";

import { useRouter } from "next/navigation";
import WorkflowBuilder from "@/components/workflow/WorkflowBuilder";
import type { Workflow, WorkflowStep } from "@/lib/types";

const ORG_ID = "13ff8dd9-eb53-4733-a490-6b7bab0e3a4e";

export default function NewWorkflowPage() {
  const router = useRouter();

  const draftWorkflow: Workflow = {
    id: "new",
    org_id: ORG_ID,
    name: "Untitled workflow",
    updated_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  };

  async function readResponse(response: Response) {
    const text = await response.text();

    try {
      return JSON.parse(text);
    } catch {
      console.error(
        "API returned non-JSON response:",
        text.substring(0, 500)
      );

      throw new Error(
        `API returned ${response.status} ${response.statusText} instead of JSON`
      );
    }
  }

  async function handleSave(
    name: string,
    steps: WorkflowStep[]
  ) {
    try {
      console.log("CREATING WORKFLOW:", {
        name,
        steps,
      });

      // --------------------------------
      // 1. CREATE WORKFLOW
      // --------------------------------

      const workflowResponse = await fetch(
        "/api/workflows",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            orgId: draftWorkflow.org_id,
            name: name.trim() || "Untitled workflow",
          }),
        }
      );

      console.log(
        "WORKFLOW CREATE STATUS:",
        workflowResponse.status
      );

      const workflowResult =
        await readResponse(workflowResponse);

      console.log(
        "WORKFLOW CREATE RESULT:",
        workflowResult
      );

      if (!workflowResponse.ok) {
        throw new Error(
          workflowResult?.error ||
            "Failed to create workflow"
        );
      }

      // --------------------------------
      // GET WORKFLOW ID
      // --------------------------------

      const workflowId =
        workflowResult?.id ??
        workflowResult?.workflow?.id ??
        workflowResult?.data?.id ??
        workflowResult?.data?.workflow?.id;

      console.log(
        "EXTRACTED WORKFLOW ID:",
        workflowId
      );

      if (!workflowId) {
        console.error(
          "Workflow creation response did not contain an ID:",
          workflowResult
        );

        throw new Error(
          "Workflow was created but no workflow ID was returned"
        );
      }

      // --------------------------------
      // 2. CREATE WORKFLOW STEPS
      // --------------------------------

      for (const step of steps) {
        console.log(
          "CREATING STEP:",
          step
        );

        const stepResponse = await fetch(
          "/api/workflow-steps",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              workflowId: workflowId,
              position: step.position,
              type: step.type,
              config: step.config ?? {},
            }),
          }
        );

        console.log(
          "STEP CREATE STATUS:",
          stepResponse.status
        );

        const stepResult =
          await readResponse(stepResponse);

        console.log(
          "STEP CREATE RESULT:",
          stepResult
        );

        if (!stepResponse.ok) {
          throw new Error(
            stepResult?.error ||
              "Failed to create workflow step"
          );
        }
      }

      // --------------------------------
      // 3. SUCCESS
      // --------------------------------

      console.log(
        "WORKFLOW SAVED SUCCESSFULLY:",
        workflowId
      );

      alert("Workflow saved successfully!");

      router.push(
        `/workflows/${workflowId}`
      );
    } catch (error) {
      console.error(
        "Save workflow error:",
        error
      );

      alert(
        error instanceof Error
          ? error.message
          : "Something went wrong while saving."
      );

      throw error;
    }
  }

  async function handlePublish(
    name: string,
    steps: WorkflowStep[]
  ) {
    await handleSave(name, steps);
  }

  return (
    <WorkflowBuilder
      workflow={draftWorkflow}
      initialSteps={[]}
      onSave={handleSave}
      onPublish={handlePublish}
    />
  );
}