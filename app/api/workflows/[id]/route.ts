import { NextResponse } from "next/server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/*
 * GET ONE WORKFLOW
 */
export async function GET(
  _request: Request,
  context: RouteContext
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
          query GetWorkflow($id: uuid!) {
            workflows_by_pk(id: $id) {
              id
              org_id
              name
              created_at
              updated_at
            }

            workflow_steps(
              where: {
                workflow_id: {
                  _eq: $id
                }
              }
              order_by: {
                position: asc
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
          id,
        },
      }),
    });

    const result = await response.json();

    if (!response.ok || result.errors) {
      console.error("Hasura GET workflow error:", result);

      return NextResponse.json(
        {
          error: "Failed to load workflow",
          details: result.errors ?? null,
        },
        { status: 500 }
      );
    }

    if (!result.data?.workflows_by_pk) {
      return NextResponse.json(
        {
          error: "Workflow not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      workflow: result.data.workflows_by_pk,
      steps: result.data.workflow_steps ?? [],
    });
  } catch (error) {
    console.error("Get workflow error:", error);

    return NextResponse.json(
      {
        error: "Failed to load workflow",
      },
      { status: 500 }
    );
  }
}

/*
 * SAVE EXISTING WORKFLOW
 *
 * Updates the workflow name and replaces
 * all of its steps with the current canvas.
 */
export async function PUT(
  request: Request,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const name = body.name;
    const steps = Array.isArray(body.steps)
      ? body.steps
      : [];

    if (!name || !id) {
      return NextResponse.json(
        {
          error: "Workflow id and name are required",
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

    /*
     * We don't send temporary frontend IDs.
     * Hasura creates fresh UUIDs for saved steps.
     */
    const stepObjects = steps.map(
      (step: any, index: number) => ({
        workflow_id: id,
        position: index,
        type: step.type,
        config: step.config ?? {},
      })
    );

    const response = await fetch(hasuraUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-hasura-admin-secret": hasuraSecret,
      },
      body: JSON.stringify({
        query: `
          mutation SaveWorkflow(
            $id: uuid!
            $name: String!
            $steps: [workflow_steps_insert_input!]!
          ) {
            update_workflows_by_pk(
              pk_columns: {
                id: $id
              }
              _set: {
                name: $name
              }
            ) {
              id
              org_id
              name
              created_at
              updated_at
            }

            delete_workflow_steps(
              where: {
                workflow_id: {
                  _eq: $id
                }
              }
            ) {
              affected_rows
            }

            insert_workflow_steps(
              objects: $steps
            ) {
              returning {
                id
                workflow_id
                position
                type
                config
                created_at
              }
            }
          }
        `,
        variables: {
          id,
          name,
          steps: stepObjects,
        },
      }),
    });

    const result = await response.json();

    if (!response.ok || result.errors) {
      console.error(
        "Hasura SAVE workflow error:",
        result
      );

      return NextResponse.json(
        {
          error: "Failed to save workflow",
          details: result.errors ?? null,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      workflow:
        result.data.update_workflows_by_pk,
      steps:
        result.data.insert_workflow_steps
          ?.returning ?? [],
    });
  } catch (error) {
    console.error(
      "Save workflow error:",
      error
    );

    return NextResponse.json(
      {
        error: "Failed to save workflow",
      },
      { status: 500 }
    );
  }
}