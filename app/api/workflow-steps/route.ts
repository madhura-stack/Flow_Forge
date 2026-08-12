import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      workflowId,
      position,
      type,
      config,
    } = body;

    if (
      !workflowId ||
      position === undefined ||
      !type
    ) {
      return NextResponse.json(
        {
          error:
            "workflowId, position and type are required",
        },
        { status: 400 }
      );
    }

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
          mutation CreateWorkflowStep(
            $workflowId: uuid!
            $position: Int!
            $type: String!
            $config: jsonb!
          ) {
            insert_workflow_steps_one(
              object: {
                workflow_id: $workflowId
                position: $position
                type: $type
                config: $config
              }
            ) {
              id
              workflow_id
              position
              type
              config
              created_at
            }
          }
        `,
        variables: {
          workflowId,
          position,
          type,
          config: config ?? {},
        },
      }),
    });

    const result = await response.json();

    if (!response.ok || result.errors) {
      console.error(
        "Hasura workflow step error:",
        result
      );

      return NextResponse.json(
        {
          error: "Failed to create workflow step",
          details: result.errors ?? result,
        },
        { status: 500 }
      );
    }

    const step =
      result.data?.insert_workflow_steps_one;

    if (!step) {
      return NextResponse.json(
        {
          error: "Workflow step was not created",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(step, { status: 201 });
  } catch (error) {
    console.error("Workflow step API error:", error);

    return NextResponse.json(
      {
        error: "Failed to create workflow step",
        details:
          error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}