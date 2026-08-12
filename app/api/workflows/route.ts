
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const orgId = searchParams.get("orgId");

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
          query GetWorkflows($orgId: uuid) {
            workflows(
              where: {
                org_id: {
                  _eq: $orgId
                }
              }
              order_by: {
                created_at: desc
              }
            ) {
              id
              org_id
              name
              created_at
              updated_at

              workflow_steps(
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
          }
        `,
        variables: {
          orgId,
        },
      }),
    });

    const result = await response.json();

    console.log("HASURA WORKFLOWS RESULT:", result);

    if (!response.ok || result.errors) {
      console.error("Hasura workflows error:", result);

      return NextResponse.json(
        {
          error: "Failed to load workflows",
          details: result.errors ?? null,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      workflows: result.data?.workflows ?? [],
    });
  } catch (error) {
    console.error("Workflows GET API error:", error);

    return NextResponse.json(
      {
        error: "Failed to load workflows",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name =
      typeof body.name === "string" && body.name.trim()
        ? body.name.trim()
        : "Untitled workflow";

    const orgId =
      typeof body.orgId === "string" && body.orgId.trim()
        ? body.orgId
        : null;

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
          mutation CreateWorkflow(
            $name: String!
            $orgId: uuid
          ) {
            insert_workflows_one(
              object: {
                name: $name
                org_id: $orgId
              }
            ) {
              id
              org_id
              name
              created_at
              updated_at
            }
          }
        `,
        variables: {
          name,
          orgId,
        },
      }),
    });

    const result = await response.json();

    console.log("HASURA CREATE WORKFLOW RESULT:", result);

    if (!response.ok || result.errors) {
      console.error("Hasura create workflow error:", result);

      return NextResponse.json(
        {
          error: "Failed to create workflow",
          details: result.errors ?? null,
        },
        { status: 500 }
      );
    }

    const workflow = result.data?.insert_workflows_one;

    if (!workflow) {
      return NextResponse.json(
        {
          error: "Workflow was not created",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        workflow,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Workflows POST API error:", error);

    return NextResponse.json(
      {
        error: "Failed to create workflow",
      },
      { status: 500 }
    );
  }
}

