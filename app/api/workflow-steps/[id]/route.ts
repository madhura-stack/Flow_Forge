
import { NextResponse } from "next/server";

export async function DELETE(
  _request: Request,
  context: {
    params: Promise<{ id: string }>;
  }
) {
  try {
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Step id is required" },
        { status: 400 }
      );
    }

    const hasuraUrl = process.env.HASURA_GRAPHQL_URL;
    const hasuraSecret = process.env.HASURA_ADMIN_SECRET;

    if (!hasuraUrl || !hasuraSecret) {
      return NextResponse.json(
        { error: "Hasura environment variables are missing" },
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
          mutation DeleteWorkflowStep($id: uuid!) {
            delete_workflow_steps_by_pk(id: $id) {
              id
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
      console.error("Hasura delete step error:", result);

      return NextResponse.json(
        {
          error: "Failed to delete workflow step",
          details: result.errors,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      deletedId: id,
    });
  } catch (error) {
    console.error("Delete workflow step error:", error);

    return NextResponse.json(
      {
        error: "Failed to delete workflow step",
      },
      { status: 500 }
    );
  }
}
