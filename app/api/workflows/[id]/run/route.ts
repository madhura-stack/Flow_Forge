import { NextResponse } from "next/server";

/* =========================================================
   TYPES
========================================================= */

type Workflow = {
  id: string;
  org_id?: string | null;
  name: string;
};

type WorkflowStep = {
  id: string;
  workflow_id: string;
  position: number;
  type: string;
  config: Record<string, unknown>;
  created_at?: string | null;
};

type WorkflowExecution = {
  id: string;
  workflow_id: string;
  status: string;
  started_at?: string | null;
};

type LogEntry = {
  stepId: string;
  position: number;
  type: string;
  status: string;
  output?: unknown;
  error?: string;
};

type HasuraResult = Record<string, any>;

/* =========================================================
   HASURA REQUEST
========================================================= */

async function hasuraRequest(
  url: string,
  secret: string,
  query: string,
  variables: Record<string, unknown> = {}
): Promise<HasuraResult> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-hasura-admin-secret": secret,
    },
    body: JSON.stringify({
      query,
      variables,
    }),
  });

  const text = await response.text();

  let result: any;

  try {
    result = JSON.parse(text);
  } catch {
    throw new Error(`Hasura returned invalid JSON: ${text}`);
  }

  if (!response.ok) {
    throw new Error(
      result?.errors?.[0]?.message ||
        `Hasura request failed with HTTP ${response.status}`
    );
  }

  if (result?.errors?.length) {
    throw new Error(
      result.errors[0]?.message ||
        "Hasura GraphQL request failed"
    );
  }

  if (!result?.data) {
    throw new Error("Hasura returned no data");
  }

  return result.data;
}

/* =========================================================
   GET NESTED VALUE

   Examples:

   getValue(data, "status")
   getValue(data, "body.status")
   getValue(data, "body.title")
========================================================= */

function getValue(
  data: unknown,
  path: string
): unknown {
  if (!path) {
    return undefined;
  }

  const parts = path.split(".");
  let value: any = data;

  for (const part of parts) {
    if (value === null || value === undefined) {
      return undefined;
    }

    if (
      typeof value !== "object" &&
      typeof value !== "function"
    ) {
      return undefined;
    }

    value = value[part];
  }

  return value;
}

/* =========================================================
   SET NESTED VALUE
========================================================= */

function setValue(
  data: unknown,
  path: string,
  newValue: unknown
): unknown {
  if (!path) {
    return data;
  }

  const parts = path.split(".");

  const root =
    data &&
    typeof data === "object" &&
    !Array.isArray(data)
      ? JSON.parse(JSON.stringify(data))
      : {};

  let current: any = root;

  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];

    if (
      !current[part] ||
      typeof current[part] !== "object"
    ) {
      current[part] = {};
    }

    current = current[part];
  }

  current[parts[parts.length - 1]] = newValue;

  return root;
}

/* =========================================================
   CLEAN URL
========================================================= */

function cleanUrl(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  let url = value.trim();

  /* Markdown URL:
     [https://example.com](https://example.com)
  */
  const markdownMatch = url.match(
    /^\[([^\]]+)\]\(([^)]+)\)$/
  );

  if (markdownMatch) {
    url = markdownMatch[2];
  }

  /* Remove URL = */
  url = url
    .replace(/^URL\s*=\s*/i, "")
    .trim();

  /* Remove quotes */
  if (
    (url.startsWith('"') && url.endsWith('"')) ||
    (url.startsWith("'") && url.endsWith("'"))
  ) {
    url = url.slice(1, -1).trim();
  }

  return url;
}

/* =========================================================
   PARSE HEADERS
========================================================= */

function parseHeaders(
  value: unknown
): Record<string, string> {
  if (!value) {
    return {};
  }

  if (
    typeof value === "object" &&
    !Array.isArray(value)
  ) {
    const result: Record<string, string> = {};

    for (const [key, val] of Object.entries(
      value as Record<string, unknown>
    )) {
      if (typeof val === "string") {
        result[key] = val;
      } else if (
        val !== null &&
        val !== undefined
      ) {
        result[key] = String(val);
      }
    }

    return result;
  }

  if (typeof value === "string") {
    const text = value.trim();

    if (!text) {
      return {};
    }

    try {
      const parsed = JSON.parse(text);

      if (
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed)
      ) {
        const result: Record<string, string> = {};

        for (const [key, val] of Object.entries(
          parsed
        )) {
          if (typeof val === "string") {
            result[key] = val;
          } else if (
            val !== null &&
            val !== undefined
          ) {
            result[key] = String(val);
          }
        }

        return result;
      }
    } catch {
      /* Not JSON */
    }

    const result: Record<string, string> = {};

    const lines = text.split(/\r?\n/);

    for (const line of lines) {
      const index = line.indexOf(":");

      if (index === -1) {
        continue;
      }

      const key = line
        .slice(0, index)
        .trim();

      const val = line
        .slice(index + 1)
        .trim();

      if (key) {
        result[key] = val;
      }
    }

    return result;
  }

  return {};
}

/* =========================================================
   PARSE BODY
========================================================= */

function parseBody(value: unknown): unknown {
  if (
    value === undefined ||
    value === null
  ) {
    return undefined;
  }

  if (typeof value !== "string") {
    return value;
  }

  const text = value.trim();

  if (!text) {
    return undefined;
  }

  try {
    return JSON.parse(text);
  } catch {
    return value;
  }
}

/* =========================================================
   TEMPLATE RESOLVER
========================================================= */

function resolveTemplate(
  value: unknown,
  currentData: unknown
): unknown {
  if (typeof value === "string") {
    const exactMatch = value.match(
      /^\{\{\s*([^}]+)\s*\}\}$/
    );

    if (exactMatch) {
      return getValue(
        currentData,
        exactMatch[1].trim()
      );
    }

    return value.replace(
      /\{\{\s*([^}]+)\s*\}\}/g,
      (_match, path) => {
        const resolved = getValue(
          currentData,
          String(path).trim()
        );

        if (
          resolved === undefined ||
          resolved === null
        ) {
          return "";
        }

        if (
          typeof resolved === "object"
        ) {
          return JSON.stringify(resolved);
        }

        return String(resolved);
      }
    );
  }

  if (Array.isArray(value)) {
    return value.map((item) =>
      resolveTemplate(
        item,
        currentData
      )
    );
  }

  if (
    value &&
    typeof value === "object"
  ) {
    const result: Record<string, unknown> = {};

    for (const [key, val] of Object.entries(
      value as Record<string, unknown>
    )) {
      result[key] = resolveTemplate(
        val,
        currentData
      );
    }

    return result;
  }

  return value;
}

/* =========================================================
   GROQ / LLM
========================================================= */

async function callGroq(
  config: Record<string, unknown>,
  currentData: unknown
) {
  const apiKey =
    process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error(
      "GROQ_API_KEY is not configured"
    );
  }

  const provider =
    typeof config.provider === "string"
      ? config.provider
      : "groq";

  if (provider !== "groq") {
    throw new Error(
      `Unsupported LLM provider: ${provider}`
    );
  }

  const model =
    typeof config.model === "string" &&
    config.model.trim()
      ? config.model.trim()
      : "llama-3.1-8b-instant";

  const prompt =
    typeof config.prompt === "string" &&
    config.prompt.trim()
      ? config.prompt.trim()
      : "Analyze the workflow input.";

  const input =
    typeof currentData === "string"
      ? currentData
      : JSON.stringify(
          currentData,
          null,
          2
        );

  const finalPrompt = `${prompt}

Workflow input:
${input}`;

  const temperature =
    typeof config.temperature === "number"
      ? Math.max(
          0,
          Math.min(
            2,
            config.temperature
          )
        )
      : 0.2;

  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type":
          "application/json",
        Authorization:
          `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "user",
            content: finalPrompt,
          },
        ],
        temperature,
      }),
    }
  );

  const text =
    await response.text();

  let data: any;

  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }

  if (!response.ok) {
    throw new Error(
      `Groq API failed with status ${
        response.status
      }: ${
        typeof data === "string"
          ? data
          : data?.error?.message ||
            JSON.stringify(data)
      }`
    );
  }

  const content =
    data?.choices?.[0]?.message?.content ||
    "";

  return {
    model,
    response: content,
    raw: data,
  };
}

/* =========================================================
   HTTP REQUEST
========================================================= */

async function callHttp(
  config: Record<string, unknown>,
  currentData: unknown
) {
  const url = cleanUrl(config.url);

  if (!url) {
    throw new Error(
      "HTTP Request node requires a URL"
    );
  }

  let parsedUrl: URL;

  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error(
      `Invalid HTTP URL: ${url}`
    );
  }

  if (
    !["http:", "https:"].includes(
      parsedUrl.protocol
    )
  ) {
    throw new Error(
      "HTTP Request URL must use http:// or https://"
    );
  }

  const method =
    typeof config.method === "string"
      ? config.method.toUpperCase()
      : "GET";

  const allowedMethods = [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "HEAD",
  ];

  if (
    !allowedMethods.includes(method)
  ) {
    throw new Error(
      `Unsupported HTTP method: ${method}`
    );
  }

  const headers = parseHeaders(
    config.headers
  );

  const options: RequestInit = {
    method,
    headers,
    redirect: "follow",
  };

  /* =======================================================
     REQUEST BODY
  ======================================================= */

  if (
    method !== "GET" &&
    method !== "HEAD"
  ) {
    const parsedBody =
      parseBody(config.body);

    if (
      parsedBody !== undefined
    ) {
      if (
        typeof parsedBody === "string"
      ) {
        options.body = parsedBody;
      } else {
        options.body =
          JSON.stringify(
            parsedBody
          );

        if (
          !headers["Content-Type"] &&
          !headers["content-type"]
        ) {
          headers["Content-Type"] =
            "application/json";
        }
      }
    } else {
      options.body =
        JSON.stringify(
          currentData
        );

      if (
        !headers["Content-Type"] &&
        !headers["content-type"]
      ) {
        headers["Content-Type"] =
          "application/json";
      }
    }
  }

  /* =======================================================
     RETRY
  ======================================================= */

  const retryAttempts =
    typeof config.retry_attempts ===
    "number"
      ? Math.max(
          0,
          Math.min(
            5,
            Math.floor(
              config.retry_attempts
            )
          )
        )
      : 2;

  const retryDelayMs =
    typeof config.retry_delay_ms ===
    "number"
      ? Math.max(
          100,
          Math.min(
            10000,
            config.retry_delay_ms
          )
        )
      : 1000;

  let lastError: unknown = null;

  /* =======================================================
     EXECUTE
  ======================================================= */

  for (
    let attempt = 0;
    attempt <= retryAttempts;
    attempt++
  ) {
    try {
      const response =
        await fetch(
          url,
          options
        );

      const text =
        await response.text();

      let body: unknown = text;

      try {
        body = JSON.parse(text);
      } catch {
        /* Keep as text */
      }

      if (response.ok) {
        return {
          status:
            response.status,
          ok: true,
          body,
          headers:
            Object.fromEntries(
              response.headers.entries()
            ),
          url,
          method,
        };
      }

      /* Retry only 5xx */
      if (
        response.status >= 500 &&
        response.status <= 599
      ) {
        lastError =
          new Error(
            `HTTP ${response.status} from ${url}`
          );

        if (
          attempt <
          retryAttempts
        ) {
          await new Promise(
            (resolve) =>
              setTimeout(
                resolve,
                retryDelayMs *
                  (attempt + 1)
              )
          );

          continue;
        }
      }

      const errorBody =
        typeof body === "string"
          ? body
          : JSON.stringify(body);

      throw new Error(
        `HTTP request failed: ${response.status} ${response.statusText} - ${errorBody}`
      );
    } catch (error) {
      lastError = error;

      if (
        error instanceof Error &&
        error.message.startsWith(
          "HTTP request failed:"
        )
      ) {
        throw error;
      }

      if (
        attempt <
        retryAttempts
      ) {
        await new Promise(
          (resolve) =>
            setTimeout(
              resolve,
              retryDelayMs *
                (attempt + 1)
            )
        );

        continue;
      }
    }
  }

  throw new Error(
    lastError instanceof Error
      ? lastError.message
      : "HTTP request failed"
  );
}

/* =========================================================
   CONDITIONAL BRANCH
========================================================= */

function evaluateCondition(
  config: Record<string, unknown>,
  currentData: unknown
) {
  const field =
    typeof config.field === "string"
      ? config.field.trim()
      : "";

  const operator =
    typeof config.operator === "string"
      ? config.operator
      : "equals";

  const expected =
    config.value;

  const actual =
    getValue(
      currentData,
      field
    );

  let passed = false;

  switch (operator) {
    case "equals":
      passed =
        actual === expected ||
        String(actual) ===
          String(expected);
      break;

    case "not_equals":
      passed =
        !(
          actual === expected ||
          String(actual) ===
            String(expected)
        );
      break;

    case "contains":
      if (
        Array.isArray(actual)
      ) {
        passed =
          actual.includes(
            expected
          );
      } else {
        passed =
          String(actual).includes(
            String(expected)
          );
      }
      break;

    case "not_contains":
      if (
        Array.isArray(actual)
      ) {
        passed =
          !actual.includes(
            expected
          );
      } else {
        passed =
          !String(actual).includes(
            String(expected)
          );
      }
      break;

    case "greater_than":
      passed =
        Number(actual) >
        Number(expected);
      break;

    case "greater_than_or_equal":
      passed =
        Number(actual) >=
        Number(expected);
      break;

    case "less_than":
      passed =
        Number(actual) <
        Number(expected);
      break;

    case "less_than_or_equal":
      passed =
        Number(actual) <=
        Number(expected);
      break;

    case "exists":
      passed =
        actual !== undefined &&
        actual !== null;
      break;

    case "not_exists":
      passed =
        actual === undefined ||
        actual === null;
      break;

    case "is_true":
      passed =
        actual === true;
      break;

    case "is_false":
      passed =
        actual === false;
      break;

    default:
      throw new Error(
        `Unsupported conditional operator: ${operator}`
      );
  }

  const selectedNext =
    passed
      ? (
          config.true_next_position ??
          config.true_position ??
          config.next_true_position
        )
      : (
          config.false_next_position ??
          config.false_position ??
          config.next_false_position
        );

  let nextPosition:
    | number
    | null = null;

  if (
    selectedNext !== undefined &&
    selectedNext !== null &&
    selectedNext !== ""
  ) {
    const parsed =
      Number(selectedNext);

    if (
      Number.isFinite(parsed)
    ) {
      nextPosition = parsed;
    }
  }

  return {
    input: currentData,
    branch: passed
      ? "true"
      : "false",
    passed,
    field,
    operator,
    expected,
    actual,
    next_position:
      nextPosition,
  };
}

/* =========================================================
   DB WRITE
========================================================= */

async function callDbWrite(
  config: Record<string, unknown>,
  currentData: unknown,
  hasuraUrl: string,
  hasuraSecret: string
) {
  const table =
    typeof config.table === "string"
      ? config.table.trim()
      : "";

  if (!table) {
    throw new Error(
      "DB Write node requires a table"
    );
  }

  if (
    !/^[A-Za-z_][A-Za-z0-9_]*$/.test(
      table
    )
  ) {
    throw new Error(
      `Invalid DB table name: ${table}`
    );
  }

  let data: unknown;

  if (
    config.data_from_input === true
  ) {
    data = currentData;
  } else {
    data =
      config.data ??
      currentData;
  }

  data = resolveTemplate(
    data,
    currentData
  );

  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data)
  ) {
    throw new Error(
      "DB Write data must be an object"
    );
  }

  const record =
    data as Record<
      string,
      unknown
    >;

  const keys =
    Object.keys(record);

  if (!keys.length) {
    throw new Error(
      "DB Write requires at least one field"
    );
  }

  for (const key of keys) {
    if (
      !/^[A-Za-z_][A-Za-z0-9_]*$/.test(
        key
      )
    ) {
      throw new Error(
        `Invalid DB column name: ${key}`
      );
    }
  }

  /* =======================================================
     RAW MUTATION MODE
  ======================================================= */

  if (
    typeof config.mutation === "string" &&
    config.mutation.trim()
  ) {
    const variables =
      config.variables &&
      typeof config.variables ===
        "object"
        ? resolveTemplate(
            config.variables,
            currentData
          )
        : {
            input: data,
          };

    return await hasuraRequest(
      hasuraUrl,
      hasuraSecret,
      config.mutation,
      variables as Record<
        string,
        unknown
      >
    );
  }

  /* =======================================================
     DEFAULT MUTATION

     NOTE:
     This assumes the Hasura table columns
     accept the supplied scalar types.
  ======================================================= */

  const variableDefinitions =
    keys
      .map(
        (key) =>
          `$${key}: jsonb`
      )
      .join("\n");

  const objectFields =
    keys
      .map(
        (key) =>
          `${key}: $${key}`
      )
      .join("\n");

  const variables: Record<
    string,
    unknown
  > = {};

  for (const key of keys) {
    variables[key] =
      record[key];
  }

  const mutationField =
    `insert_${table}_one`;

  const mutation = `
    mutation DbWrite(
      ${variableDefinitions}
    ) {
      ${mutationField}(
        object: {
          ${objectFields}
        }
      ) {
        id
      }
    }
  `;

  const result =
    await hasuraRequest(
      hasuraUrl,
      hasuraSecret,
      mutation,
      variables
    );

  return {
    written: true,
    table,
    data: record,
    result,
  };
}

/* =========================================================
   NOTIFY
========================================================= */

async function callNotify(
  config: Record<string, unknown>,
  currentData: unknown
) {
  const webhookUrl =
    cleanUrl(
      config.webhook_url
    );

  const message =
    typeof config.message === "string"
      ? resolveTemplate(
          config.message,
          currentData
        )
      : JSON.stringify(
          currentData,
          null,
          2
        );

  if (!webhookUrl) {
    return {
      sent: false,
      simulated: true,
      message,
      config,
      input: currentData,
    };
  }

  let parsedUrl: URL;

  try {
    parsedUrl =
      new URL(webhookUrl);
  } catch {
    throw new Error(
      `Invalid notify webhook URL: ${webhookUrl}`
    );
  }

  if (
    !["http:", "https:"].includes(
      parsedUrl.protocol
    )
  ) {
    throw new Error(
      "Notify webhook must use http:// or https://"
    );
  }

  const response =
    await fetch(
      webhookUrl,
      {
        method: "POST",
        headers: {
          "Content-Type":
            "application/json",
        },
        body: JSON.stringify({
          message,
          input: currentData,
          config,
        }),
      }
    );

  const text =
    await response.text();

  let body: unknown = text;

  try {
    body = JSON.parse(text);
  } catch {
    /* Keep text */
  }

  if (!response.ok) {
    throw new Error(
      `Notification failed: ${response.status} ${response.statusText} - ${
        typeof body === "string"
          ? body
          : JSON.stringify(body)
      }`
    );
  }

  return {
    sent: true,
    status: response.status,
    body,
    message,
  };
}

/* =========================================================
   UPDATE EXECUTION
========================================================= */

async function updateExecution(
  hasuraUrl: string,
  hasuraSecret: string,
  executionId: string,
  status: string,
  output?: unknown,
  error?: string
) {
  const mutation = `
    mutation UpdateExecution(
      $id: uuid!
      $status: String!
      $output: jsonb
      $error: String
    ) {
      update_workflow_executions_by_pk(
        pk_columns: {
          id: $id
        }
        _set: {
          status: $status
          output: $output
          error: $error
        }
      ) {
        id
        status
      }
    }
  `;

  await hasuraRequest(
    hasuraUrl,
    hasuraSecret,
    mutation,
    {
      id: executionId,
      status,
      output:
        output === undefined
          ? null
          : output,
      error:
        error === undefined
          ? null
          : error,
    }
  );
}

/* =========================================================
   GET NEXT POSITION
========================================================= */

function getNextPosition(
  steps: WorkflowStep[],
  currentPosition: number
): number | null {
  const nextSteps =
    steps
      .filter(
        (step) =>
          step.position >
          currentPosition
      )
      .sort(
        (a, b) =>
          a.position -
          b.position
      );

  if (!nextSteps.length) {
    return null;
  }

  return nextSteps[0].position;
}

/* =========================================================
   POST /api/workflows/[id]/run
========================================================= */

export async function POST(
  request: Request,
  context: {
    params: Promise<{
      id: string;
    }>;
  }
) {
  let executionId:
    | string
    | null = null;

  try {
    /* =====================================================
       ROUTE ID
    ===================================================== */

    const { id } =
      await context.params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Workflow ID is required",
        },
        {
          status: 400,
        }
      );
    }

    /* =====================================================
       ENVIRONMENT
    ===================================================== */

    const hasuraUrl =
      process.env.HASURA_GRAPHQL_URL;

    const hasuraSecret =
      process.env.HASURA_ADMIN_SECRET;

    if (
      !hasuraUrl ||
      !hasuraSecret
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "HASURA_GRAPHQL_URL or HASURA_ADMIN_SECRET is missing",
        },
        {
          status: 500,
        }
      );
    }

    /* =====================================================
       REQUEST INPUT
    ===================================================== */

    let requestInput: unknown = {};

    try {
      const contentType =
        request.headers.get(
          "content-type"
        ) || "";

      if (
        contentType.includes(
          "application/json"
        )
      ) {
        requestInput =
          await request.json();
      }
    } catch {
      requestInput = {};
    }

    /* =====================================================
       LOAD WORKFLOW
    ===================================================== */

    const workflowData =
      await hasuraRequest(
        hasuraUrl,
        hasuraSecret,
        `
          query GetWorkflow(
            $id: uuid!
          ) {
            workflows_by_pk(
              id: $id
            ) {
              id
              org_id
              name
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
        {
          id,
        }
      );

    /* =====================================================
       IMPORTANT:
       Explicitly type workflow.
    ===================================================== */

    const workflow =
      workflowData
        .workflows_by_pk as
        | Workflow
        | null;

    const steps: WorkflowStep[] =
      Array.isArray(
        workflowData.workflow_steps
      )
        ? (
            workflowData.workflow_steps as WorkflowStep[]
          )
        : [];

    if (!workflow) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Workflow not found",
        },
        {
          status: 404,
        }
      );
    }

    if (!steps.length) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Workflow has no steps",
        },
        {
          status: 400,
        }
      );
    }

    /* =====================================================
       SORT STEPS
    ===================================================== */

    steps.sort(
      (a, b) =>
        a.position -
        b.position
    );

    const stepByPosition =
      new Map<
        number,
        WorkflowStep
      >();

    for (const step of steps) {
      stepByPosition.set(
        step.position,
        step
      );
    }

    /* =====================================================
       CREATE EXECUTION
    ===================================================== */

    const executionData =
      await hasuraRequest(
        hasuraUrl,
        hasuraSecret,
        `
          mutation CreateExecution(
            $workflow_id: uuid!
            $status: String!
          ) {
            insert_workflow_executions_one(
              object: {
                workflow_id: $workflow_id
                status: $status
              }
            ) {
              id
              workflow_id
              status
              started_at
            }
          }
        `,
        {
          workflow_id:
            workflow.id,
          status: "running",
        }
      );

    /* =====================================================
       IMPORTANT:
       Explicitly type execution.
    ===================================================== */

    const execution =
      executionData
        .insert_workflow_executions_one as
        | WorkflowExecution
        | null;

    executionId =
      execution?.id || null;

    if (!executionId) {
      throw new Error(
        "Failed to create workflow execution"
      );
    }

    /* =====================================================
       CURRENT DATA
    ===================================================== */

    let currentData: unknown =
      requestInput;

    /* =====================================================
       EXECUTION LOG
    ===================================================== */

    const executionLog: LogEntry[] =
      [];

    /* =====================================================
       POSITION ENGINE
    ===================================================== */

    let currentPosition =
      steps[0].position;

    let iterations = 0;

    const maxIterations =
      Math.max(
        100,
        steps.length * 20
      );

    /* =====================================================
       EXECUTE
    ===================================================== */

    while (
      iterations <
      maxIterations
    ) {
      iterations++;

      const step =
        stepByPosition.get(
          currentPosition
        );

      if (!step) {
        break;
      }

      try {
        console.log(
          `Executing step ${step.position}: ${step.type}`
        );

        let output: unknown =
          currentData;

        let jumpedTo:
          | number
          | null = null;

        /* =================================================
           TRIGGER
        ================================================= */

        if (
          step.type ===
          "trigger"
        ) {
          output = {
            triggered: true,
            input: currentData,
            config:
              step.config,
          };
        }

        /* =================================================
           LLM
        ================================================= */

        else if (
          step.type ===
          "llm_call"
        ) {
          output =
            await callGroq(
              step.config || {},
              currentData
            );
        }

        /* =================================================
           HTTP
        ================================================= */

        else if (
          step.type ===
          "http_request"
        ) {
          output =
            await callHttp(
              step.config || {},
              currentData
            );
        }

        /* =================================================
           CONDITIONAL
        ================================================= */

        else if (
          step.type ===
          "conditional_branch"
        ) {
          output =
            evaluateCondition(
              step.config || {},
              currentData
            );

          const result =
            output as {
              next_position:
                | number
                | null;
            };

          if (
            result.next_position !==
              null &&
            result.next_position !==
              undefined
          ) {
            jumpedTo =
              result.next_position;

            console.log(
              `Conditional branch jumping from position ${step.position} to ${jumpedTo}`
            );
          }
        }

        /* =================================================
           APPROVAL GATE
        ================================================= */

        else if (
          step.type ===
          "approval_gate"
        ) {
          const resumePosition =
            getNextPosition(
              steps,
              step.position
            );

          const approvalOutput = {
            input:
              currentData,
            approval_position:
              step.position,
            resume_position:
              resumePosition,
            config:
              step.config,
          };

          executionLog.push({
            stepId:
              step.id,
            position:
              step.position,
            type:
              step.type,
            status:
              "paused",
            output:
              approvalOutput,
          });

          await updateExecution(
            hasuraUrl,
            hasuraSecret,
            executionId,
            "paused",
            {
              input:
                currentData,
              resume_position:
                resumePosition,
              executionLog,
            }
          );

          return NextResponse.json({
            success: true,
            paused: true,
            executionId,
            workflow: {
              id: workflow.id,
              name: workflow.name,
            },
            output:
              approvalOutput,
            executionLog,
            message:
              "Workflow paused awaiting approval",
          });
        }

        /* =================================================
           DELAY
        ================================================= */

        else if (
          step.type ===
          "delay"
        ) {
          const seconds =
            Number(
              step.config?.seconds
            ) || 0;

          if (
            seconds > 0
          ) {
            await new Promise(
              (resolve) =>
                setTimeout(
                  resolve,
                  seconds * 1000
                )
            );
          }

          output =
            currentData;
        }

        /* =================================================
           TRANSFORM
        ================================================= */

        else if (
          step.type ===
          "transform"
        ) {
          const config =
            step.config || {};

          if (
            typeof config.field ===
              "string" &&
            config.field.trim()
          ) {
            output =
              setValue(
                currentData,
                config.field,
                resolveTemplate(
                  config.value,
                  currentData
                )
              );
          } else {
            output =
              currentData;
          }
        }

        /* =================================================
           NOTIFY
        ================================================= */

        else if (
          step.type ===
          "notify"
        ) {
          output =
            await callNotify(
              step.config || {},
              currentData
            );
        }

        /* =================================================
           DB WRITE
        ================================================= */

        else if (
          step.type ===
          "db_write"
        ) {
          output =
            await callDbWrite(
              step.config || {},
              currentData,
              hasuraUrl,
              hasuraSecret
            );
        }

        /* =================================================
           END
        ================================================= */

        else if (
          step.type ===
          "end"
        ) {
          output =
            currentData;

          currentData =
            output;

          executionLog.push({
            stepId:
              step.id,
            position:
              step.position,
            type:
              step.type,
            status:
              "success",
            output,
          });

          break;
        }

        /* =================================================
           UNKNOWN STEP
        ================================================= */

        else {
          throw new Error(
            `Unsupported step type: ${step.type}`
          );
        }

        /* =================================================
           PASS OUTPUT
        ================================================= */

        currentData =
          output;

        /* =================================================
           LOG
        ================================================= */

        executionLog.push({
          stepId:
            step.id,
          position:
            step.position,
          type:
            step.type,
          status:
            "success",
          output,
        });

        /* =================================================
           NEXT STEP
        ================================================= */

        if (
          jumpedTo !== null
        ) {
          currentPosition =
            jumpedTo;
        } else {
          const next =
            getNextPosition(
              steps,
              step.position
            );

          if (
            next === null
          ) {
            break;
          }

          currentPosition =
            next;
        }
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unknown error";

        console.error(
          `Step ${step.position} failed:`,
          error
        );

        executionLog.push({
          stepId:
            step.id,
          position:
            step.position,
          type:
            step.type,
          status:
            "failed",
          error:
            message,
        });

        try {
          await updateExecution(
            hasuraUrl,
            hasuraSecret,
            executionId,
            "failed",
            executionLog,
            message
          );
        } catch (
          updateError
        ) {
          console.error(
            "Failed to update execution:",
            updateError
          );
        }

        return NextResponse.json(
          {
            success: false,
            executionId,
            workflow: {
              id: workflow.id,
              name: workflow.name,
            },
            failedStep:
              step,
            executionLog,
            error:
              message,
          },
          {
            status: 500,
          }
        );
      }
    }

    /* =====================================================
       LOOP PROTECTION
    ===================================================== */

    if (
      iterations >=
      maxIterations
    ) {
      throw new Error(
        "Workflow exceeded the maximum number of iterations. Check your conditional branch configuration for a loop."
      );
    }

    /* =====================================================
       MARK COMPLETED
    ===================================================== */

    await updateExecution(
      hasuraUrl,
      hasuraSecret,
      executionId,
      "completed",
      currentData
    );

    /* =====================================================
       SUCCESS
    ===================================================== */

    return NextResponse.json({
      success: true,
      executionId,
      workflow: {
        id: workflow.id,
        name: workflow.name,
      },
      output:
        currentData,
      executionLog,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to execute workflow";

    console.error(
      "Workflow execution error:",
      error
    );

    /* =====================================================
       MARK EXECUTION FAILED
    ===================================================== */

    if (executionId) {
      try {
        const hasuraUrl =
          process.env
            .HASURA_GRAPHQL_URL;

        const hasuraSecret =
          process.env
            .HASURA_ADMIN_SECRET;

        if (
          hasuraUrl &&
          hasuraSecret
        ) {
          await updateExecution(
            hasuraUrl,
            hasuraSecret,
            executionId,
            "failed",
            undefined,
            message
          );
        }
      } catch (
        updateError
      ) {
        console.error(
          "Failed to mark execution as failed:",
          updateError
        );
      }
    }

    return NextResponse.json(
      {
        success: false,
        executionId,
        error:
          message,
      },
      {
        status: 500,
      }
    );
  }
}