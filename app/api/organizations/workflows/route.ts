import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const response = await fetch(process.env.HASURA_GRAPHQL_URL!, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-hasura-admin-secret": process.env.HASURA_ADMIN_SECRET!,
      },
      body: JSON.stringify({
        query: `
          mutation CreateWorkflow($orgId: uuid!, $name: String!) {
            insert_workflows_one(
              object: {
                org_id: $orgId
                name: $name
              }
            ) {
              id
              org_id
              name
            }
          }
        `,
        variables: {
          orgId: body.orgId,
          name: body.name,
        },
      }),
    });

    const result = await response.json();

    if (!response.ok || result.errors) {
      console.error("Hasura error:", result);
      return NextResponse.json(
        { error: "Failed to create workflow", details: result.errors },
        { status: 500 }
      );
    }

    return NextResponse.json(result.data.insert_workflows_one);
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to create workflow" },
      { status: 500 }
    );
  }
}