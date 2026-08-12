import { NextResponse } from "next/server";
import { hasuraRequest } from "@/lib/hasura";
import type { Organization } from "@/lib/types";

type OrganizationsResponse = {
  organizations: Organization[];
};

const GET_ORGANIZATIONS = `
  query GetOrganizations {
    organizations {
      id
      name
      quota_allowed
      quota_used
    }
  }
`;

export async function GET() {
  try {
    const data = await hasuraRequest<OrganizationsResponse>(
      GET_ORGANIZATIONS
    );

    return NextResponse.json(data.organizations);
  } catch (error) {
    console.error("Failed to fetch organizations:", error);

    return NextResponse.json(
      { error: "Failed to fetch organizations" },
      { status: 500 }
    );
  }
}