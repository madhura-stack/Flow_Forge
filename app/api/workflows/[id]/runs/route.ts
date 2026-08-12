import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  context: {
    params: Promise<{ id: string }>;
  }
) {
  try {
    const { id } = await context.params;

    const hasuraUrl = process.env.HASURA_GRAPHQL_URL;
    const hasuraSecret = process.env.HASURA_ADMIN_SECRET;

    if (!hasuraUrl || !hasuraSecret) {
      return NextResponse.json(
        {
          error: "Hasura environment variables are missing",
        },
        { status: 500 }
      );
    }

    const response = await fetch(hasuraUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-hasura-admin-secret": hasuraSecret,
      },
      body: JSON.stringify({
        query: `
          query GetWorkflowRuns($workflowId: uuid!) {
            workflow_executions(
              where: {
                workflow_id: {
                  _eq: $workflowId
                }
              }
              order_by: {
                started_at: desc
              }
            ) {
              id
              workflow_id
              status
              output
              error
              started_at
              completed_at
            }
          }
        `,
        variables: {
          workflowId: id,
        },
      }),
    });

    const result = await response.json();

    console.log("WORKFLOW RUNS RESULT:", result);

    if (!response.ok || result.errors) {
      console.error("Hasura workflow runs error:", result);

      return NextResponse.json(
        {
          error: "Failed to load workflow runs",
          details: result.errors ?? null,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      runs: result.data?.workflow_executions ?? [],
    });
  } catch (error) {
    console.error("Workflow runs API error:", error);

    return NextResponse.json(
      {
        error: "Failed to load workflow runs",
      },
      { status: 500 }
    );
  }
}