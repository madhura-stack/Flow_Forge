const HASURA_URL = process.env.NEXT_PUBLIC_HASURA_URL!;
const HASURA_ADMIN_SECRET = process.env.HASURA_ADMIN_SECRET;

export async function hasuraRequest<T>(
  query: string,
  variables?: Record<string, unknown>
): Promise<T> {
  const response = await fetch(HASURA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(HASURA_ADMIN_SECRET
        ? { "x-hasura-admin-secret": HASURA_ADMIN_SECRET }
        : {}),
    },
    body: JSON.stringify({
      query,
      variables,
    }),
    cache: "no-store",
  });

  const result = await response.json();

  if (!response.ok || result.errors) {
    console.error("Hasura error:", result.errors);
    throw new Error(
      result.errors?.[0]?.message ?? "Hasura request failed"
    );
  }

  return result.data;
}