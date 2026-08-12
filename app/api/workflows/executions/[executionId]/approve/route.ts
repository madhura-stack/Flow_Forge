import { NextResponse } from "next/server";

type WorkflowStep = {
  id: string;
  workflow_id: string;
  position: number;
  type: string;
  config: Record<string, unknown>;
  created_at?: string;
};

type Execution = {
  id: string;
  workflow_id: string;
  status: string;
  output?: unknown;
};

async function hasuraRequest(
  url: string,
  secret: string,
  query: string,
  variables: Record<string, unknown> = {}
) {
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

  if (!response.ok || result.errors) {
    throw new Error(
      result.errors?.[0]?.message ||
        `Hasura request failed with ${response.status}`
    );
  }

  return result.data;
}

/* =========================================================
   GET NESTED VALUE
========================================================= */

function getValue(data: unknown, path: string): unknown {
  if (!path) return undefined;

  const parts = path.split(".");
  let value: any = data;

  for (const part of parts) {
    if (value == null) return undefined;
    value = value[part];
  }

  return value;
}

/* =========================================================
   CLEAN URL
========================================================= */

function cleanUrl(value: unknown): string {
  if (typeof value !== "string") return "";

  let url = value.trim();

  // Markdown:
  // [https://httpbin.org/get](https://httpbin.org/get)
  const markdownMatch = url.match(
    /^\[([^\]]+)\]\(([^)]+)\)$/
  );

  if (markdownMatch) {
    url = markdownMatch[2];
  }

  // Text such as:
  // URL = https://httpbin.org/get
  const urlMatch = url.match(
    /(?:URL\s*=\s*)?(https?:\/\/[^\s<>"')]+)/
  );

  if (urlMatch) {
    url = urlMatch[1];
  }

  return url.trim();
}

/* =========================================================
   PARSE HEADERS
========================================================= */

function parseHeaders(
  value: unknown
): Record<string, string> {
  if (!value) return {};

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
      } else if (val != null) {
        result[key] = String(val);
      }
    }

    return result;
  }

  if (typeof value === "string") {
    const text = value.trim();

    if (!text) return {};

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
          } else if (val != null) {
            result[key] = String(val);
          }
        }

        return result;
      }
    } catch {
      console.warn(
        "HTTP headers are not valid JSON."
      );
    }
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

  if (!text) return undefined;

  try {
    return JSON.parse(text);
  } catch {
    return value;
  }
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

  if (!allowedMethods.includes(method)) {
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

  if (
    method !== "GET" &&
    method !== "HEAD"
  ) {
    const parsedBody = parseBody(
      config.body
    );

    if (parsedBody !== undefined) {
      if (
        typeof parsedBody === "string"
      ) {
        options.body = parsedBody;
      } else {
        options.body =
          JSON.stringify(parsedBody);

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
        JSON.stringify(currentData);

      if (
        !headers["Content-Type"] &&
        !headers["content-type"]
      ) {
        headers["Content-Type"] =
          "application/json";
      }
    }
  }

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

  for (
    let attempt = 0;
    attempt <= retryAttempts;
    attempt++
  ) {
    try {
      console.log(
        "HTTP REQUEST:",
        {
          url,
          method,
          attempt:
            attempt + 1,
          totalAttempts:
            retryAttempts + 1,
        }
      );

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
        // Keep text.
      }

      console.log(
        "HTTP RESPONSE:",
        {
          url,
          status:
            response.status,
          ok: response.ok,
        }
      );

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

      /*
       * Retry only 5xx.
       */
      if (
        response.status >= 500 &&
        response.status <= 599 &&
        attempt < retryAttempts
      ) {
        lastError = new Error(
          `HTTP ${response.status} from ${url}`
        );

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
        attempt < retryAttempts
      ) {
        console.warn(
          "HTTP request error. Retrying...",
          error
        );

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
   GROQ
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

  const model =
    typeof config.model ===
      "string" &&
    config.model.trim()
      ? config.model.trim()
      : "llama-3.1-8b-instant";

  const prompt =
    typeof config.prompt ===
      "string" &&
    config.prompt.trim()
      ? config.prompt.trim()
      : "Analyze the workflow input.";

  const input =
    typeof currentData ===
    "string"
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
    typeof config.temperature ===
    "number"
      ? Math.max(
          0,
          Math.min(
            2,
            config.temperature
          )
        )
      : 0.2;

  const response =
    await fetch(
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
              content:
                finalPrompt,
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
      `Groq API failed with status ${response.status}: ${
        typeof data === "string"
          ? data
          : data?.error?.message ||
            JSON.stringify(data)
      }`
    );
  }

  return {
    model,
    response:
      data?.choices?.[0]
        ?.message?.content || "",
    raw: data,
  };
}

/* =========================================================
   EXECUTE ONE STEP
========================================================= */

async function executeStep(
  step: WorkflowStep,
  currentData: unknown
) {
  const config =
    step.config || {};

  /*
   * TRIGGER
   */
  if (step.type === "trigger") {
    return {
      triggered: true,
      input: currentData,
      config,
    };
  }

  /*
   * LLM
   */
  if (step.type === "llm_call") {
    return callGroq(
      config,
      currentData
    );
  }

  /*
   * HTTP
   */
  if (
    step.type === "http_request"
  ) {
    return callHttp(
      config,
      currentData
    );
  }

  /*
   * CONDITIONAL BRANCH
   */
  if (
    step.type ===
    "conditional_branch"
  ) {
    const field =
      typeof config.field ===
      "string"
        ? config.field
        : "";

    const operator =
      typeof config.operator ===
      "string"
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
          String(actual) ===
          String(expected);
        break;

      case "not_equals":
        passed =
          String(actual) !==
          String(expected);
        break;

      case "contains":
        passed =
          String(actual).includes(
            String(expected)
          );
        break;

      case "greater_than":
        passed =
          Number(actual) >
          Number(expected);
        break;

      case "less_than":
        passed =
          Number(actual) <
          Number(expected);
        break;

      default:
        throw new Error(
          `Unsupported conditional operator: ${operator}`
        );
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
    };
  }

  /*
   * NOTIFY
   *
   * Currently supports webhook notification.
   */
  if (
    step.type === "notify"
  ) {
    const notifyUrl =
      cleanUrl(
        config.url ||
          config.webhook_url
      );

    if (notifyUrl) {
      return await callHttp(
        {
          url: notifyUrl,
          method:
            typeof config.method ===
            "string"
              ? config.method
              : "POST",
          headers:
            config.headers,
          body:
            config.body ??
            currentData,
          retry_attempts:
            config.retry_attempts ??
            2,
        },
        currentData
      );
    }

    return {
      sent: false,
      message:
        "No notification URL configured",
      config,
      input: currentData,
    };
  }

  /*
   * DB WRITE
   *
   * Writes to a Hasura table.
   */
  if (
    step.type === "db_write"
  ) {
    const hasuraUrl =
      process.env.HASURA_GRAPHQL_URL;

    const hasuraSecret =
      process.env.HASURA_ADMIN_SECRET;

    if (
      !hasuraUrl ||
      !hasuraSecret
    ) {
      throw new Error(
        "HASURA_GRAPHQL_URL or HASURA_ADMIN_SECRET is missing"
      );
    }

    const table =
      typeof config.table ===
      "string"
        ? config.table.trim()
        : "";

    const mutation =
      typeof config.mutation ===
      "string"
        ? config.mutation.trim()
        : "";

    /*
     * Preferred:
     * user provides a complete mutation.
     */
    if (mutation) {
      const variables =
        config.variables &&
        typeof config.variables ===
          "object"
          ? {
              ...(config.variables as Record<
                string,
                unknown
              >),
            }
          : {
              input:
                currentData,
            };

      const data =
        await hasuraRequest(
          hasuraUrl,
          hasuraSecret,
          mutation,
          variables
        );

      return {
        written: true,
        data,
      };
    }

    /*
     * Automatic insert.
     *
     * config:
     * {
     *   table: "users",
     *   data: {
     *     name: "John"
     *   }
     * }
     */
    if (!table) {
      throw new Error(
        "DB Write requires config.table or config.mutation"
      );
    }

    const insertData =
      config.data &&
      typeof config.data ===
        "object"
        ? config.data
        : currentData;

    const mutationName =
      `Insert${table}`;

    const query = `
      mutation ${mutationName}(
        $object: ${table}_insert_input!
      ) {
        insert_${table}_one(
          object: $object
        ) {
          id
        }
      }
    `;

    const data =
      await hasuraRequest(
        hasuraUrl,
        hasuraSecret,
        query,
        {
          object:
            insertData,
        }
      );

    return {
      written: true,
      data,
    };
  }

  /*
   * DELAY
   */
  if (step.type === "delay") {
    const seconds =
      Number(
        config.seconds
      ) || 0;

    if (seconds > 0) {
      await new Promise(
        (resolve) =>
          setTimeout(
            resolve,
            seconds * 1000
          )
      );
    }

    return currentData;
  }

  /*
   * TRANSFORM
   */
  if (
    step.type === "transform"
  ) {
    return currentData;
  }

  /*
   * END
   */
  if (step.type === "end") {
    return currentData;
  }

  /*
   * APPROVAL GATE IS NOT
   * EXECUTED HERE.
   *
   * The approval route handles
   * resuming after approval.
   */
  if (
    step.type ===
    "approval_gate"
  ) {
    throw new Error(
      "Approval gate must be handled by the approval endpoint"
    );
  }

  throw new Error(
    `Unsupported step type: ${step.type}`
  );
}

/* =========================================================
   POST /approve
========================================================= */

export async function POST(
  request: Request,
  context: {
    params: Promise<{
      executionId: string;
    }>;
  }
) {
  const {
    executionId,
  } = await context.params;

  if (!executionId) {
    return NextResponse.json(
      {
        success: false,
        error:
          "executionId is required",
      },
      { status: 400 }
    );
  }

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
      { status: 500 }
    );
  }

  try {
    /*
     * ---------------------------------------------------
     * LOAD EXECUTION
     * ---------------------------------------------------
     */

    const executionData =
      await hasuraRequest(
        hasuraUrl,
        hasuraSecret,
        `
          query GetExecution(
            $id: uuid!
          ) {
            workflow_executions_by_pk(
              id: $id
            ) {
              id
              workflow_id
              status
              output
            }
          }
        `,
        {
          id: executionId,
        }
      );

    const execution:
      | Execution
      | null =
      executionData
        ?.workflow_executions_by_pk ||
      null;

    if (!execution) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Execution not found",
        },
        { status: 404 }
      );
    }

    /*
     * Only paused executions
     * can be approved.
     */

    if (
      execution.status !==
      "paused"
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            `Execution cannot be approved because its status is "${execution.status}"`,
        },
        { status: 409 }
      );
    }

    /*
     * ---------------------------------------------------
     * LOAD WORKFLOW
     * ---------------------------------------------------
     */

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
              name
              org_id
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
          id:
            execution.workflow_id,
        }
      );

    const workflow =
      workflowData?.workflows_by_pk;

    const steps:
      WorkflowStep[] =
      workflowData
        ?.workflow_steps || [];

    if (!workflow) {
      throw new Error(
        "Workflow not found"
      );
    }

    steps.sort(
      (a, b) =>
        a.position -
        b.position
    );

    /*
     * ---------------------------------------------------
     * FIND APPROVAL GATE
     * ---------------------------------------------------
     */

    const approvalIndex =
      steps.findIndex(
        (step) =>
          step.type ===
          "approval_gate"
      );

    if (
      approvalIndex === -1
    ) {
      throw new Error(
        "No approval gate exists in this workflow"
      );
    }

    /*
     * ---------------------------------------------------
     * LOAD APPROVAL INPUT
     * ---------------------------------------------------
     *
     * The execution output was
     * saved when the approval gate
     * paused.
     */

    let currentData =
      execution.output;

    /*
     * ---------------------------------------------------
     * READ APPROVAL BODY
     * ---------------------------------------------------
     */

    let approvalInput:
      unknown = {};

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
        approvalInput =
          await request.json();
      }
    } catch {
      approvalInput = {};
    }

    /*
     * Add approval information
     * to the workflow data.
     */

    currentData = {
      approved: true,
      approval: approvalInput,
      previousOutput:
        currentData,
    };

    /*
     * ---------------------------------------------------
     * MARK EXECUTION RUNNING
     * ---------------------------------------------------
     */

    await hasuraRequest(
      hasuraUrl,
      hasuraSecret,
      `
        mutation ResumeExecution(
          $id: uuid!
          $status: String!
          $output: jsonb
        ) {
          update_workflow_executions_by_pk(
            pk_columns: {
              id: $id
            }
            _set: {
              status: $status
              output: $output
              error: null
            }
          ) {
            id
            status
          }
        }
      `,
      {
        id: executionId,
        status: "running",
        output:
          currentData,
      }
    );

    /*
     * ---------------------------------------------------
     * EXECUTION LOG
     * ---------------------------------------------------
     */

    const executionLog: any[] =
      [
        {
          type:
            "approval_gate",
          status:
            "approved",
          output: {
            approved: true,
            approval:
              approvalInput,
          },
        },
      ];

    /*
     * ---------------------------------------------------
     * RESUME AFTER APPROVAL
     * ---------------------------------------------------
     *
     * Start from the node immediately
     * AFTER approval_gate.
     */

    for (
      let i =
        approvalIndex + 1;
      i < steps.length;
      i++
    ) {
      const step =
        steps[i];

      try {
        console.log(
          `Resuming execution ${executionId}: step ${step.position} - ${step.type}`
        );

        /*
         * Approval gates should not
         * run again.
         */

        if (
          step.type ===
          "approval_gate"
        ) {
          continue;
        }

        const output =
          await executeStep(
            step,
            currentData
          );

        currentData =
          output;

        executionLog.push({
          stepId: step.id,
          position:
            step.position,
          type: step.type,
          status:
            "success",
          output,
        });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unknown error";

        console.error(
          `Resumed step ${step.position} failed:`,
          error
        );

        executionLog.push({
          stepId: step.id,
          position:
            step.position,
          type: step.type,
          status:
            "failed",
          error: message,
        });

        /*
         * MARK FAILED
         */

        try {
          await hasuraRequest(
            hasuraUrl,
            hasuraSecret,
            `
              mutation FailExecution(
                $id: uuid!
                $status: String!
                $error: String!
                $output: jsonb
              ) {
                update_workflow_executions_by_pk(
                  pk_columns: {
                    id: $id
                  }
                  _set: {
                    status: $status
                    error: $error
                    output: $output
                    completed_at: "now()"
                  }
                ) {
                  id
                  status
                }
              }
            `,
            {
              id: executionId,
              status:
                "failed",
              error:
                message,
              output:
                currentData,
            }
          );
        } catch (
          updateError
        ) {
          console.error(
            "Failed to mark resumed execution failed:",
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
            failedStep: step,
            executionLog,
            error: message,
          },
          { status: 500 }
        );
      }
    }

    /*
     * ---------------------------------------------------
     * COMPLETE EXECUTION
     * ---------------------------------------------------
     */

    const completedData =
      await hasuraRequest(
        hasuraUrl,
        hasuraSecret,
        `
          mutation CompleteExecution(
            $id: uuid!
            $status: String!
            $output: jsonb
          ) {
            update_workflow_executions_by_pk(
              pk_columns: {
                id: $id
              }
              _set: {
                status: $status
                output: $output
                error: null
                completed_at: "now()"
              }
            ) {
              id
              status
              completed_at
            }
          }
        `,
        {
          id: executionId,
          status:
            "completed",
          output:
            currentData,
        }
      );

    /*
     * ---------------------------------------------------
     * SUCCESS
     * ---------------------------------------------------
     */

    return NextResponse.json({
      success: true,
      resumed: true,
      executionId,
      workflow: {
        id: workflow.id,
        name: workflow.name,
      },
      output:
        currentData,
      executionLog,
      execution:
        completedData
          ?.update_workflow_executions_by_pk,
      message:
        "Workflow approved and resumed successfully",
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to approve workflow";

    console.error(
      "Approval error:",
      error
    );

    /*
     * If execution was already
     * created, try to mark it
     * failed.
     */

    try {
      await hasuraRequest(
        hasuraUrl,
        hasuraSecret,
        `
          mutation FailExecution(
            $id: uuid!
            $status: String!
            $error: String!
          ) {
            update_workflow_executions_by_pk(
              pk_columns: {
                id: $id
              }
              _set: {
                status: $status
                error: $error
                completed_at: "now()"
              }
            ) {
              id
              status
            }
          }
        `,
        {
          id: executionId,
          status: "failed",
          error: message,
        }
      );
    } catch (
      updateError
    ) {
      console.error(
        "Failed to mark approval execution failed:",
        updateError
      );
    }

    return NextResponse.json(
      {
        success: false,
        executionId,
        error: message,
      },
      { status: 500 }
    );
  }
}