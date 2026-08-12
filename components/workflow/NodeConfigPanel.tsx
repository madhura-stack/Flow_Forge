"use client";

import { STEP_TYPES, StepIcon } from "./NodePalette";
import type { WorkflowStep } from "@/lib/types";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-[#374151]">
        {label}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111827] " +
  "placeholder:text-[#9CA3AF] focus:border-[#0EA5A5] focus:outline-none focus:ring-1 focus:ring-[#0EA5A5]";

export default function NodeConfigPanel({
  step,
  onChange,
}: {
  step: WorkflowStep | null;
  onChange: (updates: Partial<WorkflowStep>) => void;
}) {
  if (!step) {
    return (
      <aside className="flex w-80 shrink-0 flex-col items-center justify-center border-l border-[#E5E7EB] bg-white p-6 text-center">
        <p className="text-sm text-[#9CA3AF]">
          Select a node to configure it
        </p>
      </aside>
    );
  }

  const meta = STEP_TYPES.find((item) => item.type === step.type);

  if (!meta) {
    return (
      <aside className="flex w-80 shrink-0 items-center justify-center border-l border-[#E5E7EB] bg-white p-6">
        <p className="text-sm text-red-500">
          Unknown node type: {step.type}
        </p>
      </aside>
    );
  }

  const config = step.config ?? {};

  function setConfig(key: string, value: unknown) {
    onChange({
      config: {
        ...config,
        [key]: value,
      },
    });
  }

  function parseJsonValue(value: string, fallback: unknown = {}) {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }

  return (
    <aside className="flex w-80 shrink-0 flex-col overflow-y-auto border-l border-[#E5E7EB] bg-white">
      <div className="flex items-center gap-2.5 border-b border-[#E5E7EB] px-4 py-4">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
          style={{
            backgroundColor: `${meta.color}26`,
          }}
        >
          <StepIcon
            type={step.type}
            className="h-4 w-4"
            style={
              {
                color: meta.color,
              } as React.CSSProperties
            }
          />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#111827]">
            {meta.label}
          </p>

          <p className="font-mono text-[11px] text-[#9CA3AF]">
            {step.id}
          </p>
        </div>
      </div>

      <div className="space-y-5 p-4">
        <Field label="Node name">
          <input
            className={inputClass}
            value={(config.name as string) ?? ""}
            placeholder={`Enter ${meta.label} name`}
            onChange={(event) =>
              setConfig("name", event.target.value)
            }
          />
        </Field>

        {step.type === "trigger" && (
          <>
            <Field label="Trigger type">
              <select
                className={inputClass}
                value={
                  (config.trigger_type as string) ?? "manual"
                }
                onChange={(event) =>
                  setConfig(
                    "trigger_type",
                    event.target.value
                  )
                }
              >
                <option value="manual">Manual</option>
                <option value="webhook">Webhook</option>
                <option value="schedule">Schedule</option>
                <option value="database_event">
                  Database Event
                </option>
              </select>
            </Field>

            {config.trigger_type === "webhook" && (
              <>
                <Field label="Webhook path">
                  <input
                    className={inputClass}
                    placeholder="/webhooks/customer"
                    value={(config.path as string) ?? ""}
                    onChange={(event) =>
                      setConfig(
                        "path",
                        event.target.value
                      )
                    }
                  />
                </Field>

                <Field label="HTTP method">
                  <select
                    className={inputClass}
                    value={
                      (config.method as string) ?? "POST"
                    }
                    onChange={(event) =>
                      setConfig(
                        "method",
                        event.target.value
                      )
                    }
                  >
                    <option value="POST">POST</option>
                    <option value="GET">GET</option>
                  </select>
                </Field>
              </>
            )}

            {config.trigger_type === "schedule" && (
              <Field label="Cron expression">
                <input
                  className={inputClass}
                  placeholder="0 9 * * *"
                  value={(config.cron as string) ?? ""}
                  onChange={(event) =>
                    setConfig(
                      "cron",
                      event.target.value
                    )
                  }
                />
              </Field>
            )}

            {config.trigger_type === "database_event" && (
              <>
                <Field label="Table">
                  <input
                    className={inputClass}
                    placeholder="customers"
                    value={
                      (config.table as string) ?? ""
                    }
                    onChange={(event) =>
                      setConfig(
                        "table",
                        event.target.value
                      )
                    }
                  />
                </Field>

                <Field label="Event">
                  <select
                    className={inputClass}
                    value={
                      (config.event as string) ?? "insert"
                    }
                    onChange={(event) =>
                      setConfig(
                        "event",
                        event.target.value
                      )
                    }
                  >
                    <option value="insert">Insert</option>
                    <option value="update">Update</option>
                    <option value="delete">Delete</option>
                  </select>
                </Field>
              </>
            )}
          </>
        )}

        {step.type === "llm_call" && (
          <>
            <Field label="Provider">
              <select
                className={inputClass}
                value={
                  (config.provider as string) ?? "groq"
                }
                onChange={(event) =>
                  setConfig(
                    "provider",
                    event.target.value
                  )
                }
              >
                <option value="groq">Groq</option>
              </select>
            </Field>

            <Field label="Model">
              <select
                className={inputClass}
                value={
                  (config.model as string) ??
                  "llama-3.1-8b-instant"
                }
                onChange={(event) =>
                  setConfig(
                    "model",
                    event.target.value
                  )
                }
              >
                <option value="llama-3.1-8b-instant">
                  Llama 3.1 8B Instant
                </option>

                <option value="llama-3.3-70b-versatile">
                  Llama 3.3 70B Versatile
                </option>
              </select>
            </Field>

            <Field label="Prompt">
              <textarea
                rows={7}
                className={inputClass}
                placeholder="Write the prompt sent to Groq..."
                value={
                  (config.prompt as string) ?? ""
                }
                onChange={(event) =>
                  setConfig(
                    "prompt",
                    event.target.value
                  )
                }
              />
            </Field>

            <Field label="Temperature">
              <input
                type="number"
                step={0.1}
                min={0}
                max={2}
                className={inputClass}
                value={
                  typeof config.temperature === "number"
                    ? config.temperature
                    : 0.2
                }
                onChange={(event) =>
                  setConfig(
                    "temperature",
                    Number(event.target.value)
                  )
                }
              />
            </Field>
          </>
        )}

        {step.type === "http_request" && (
          <>
            <Field label="Method">
              <select
                className={inputClass}
                value={
                  (config.method as string) ?? "GET"
                }
                onChange={(event) =>
                  setConfig(
                    "method",
                    event.target.value
                  )
                }
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
                <option value="DELETE">DELETE</option>
              </select>
            </Field>

            <Field label="URL">
              <input
                type="url"
                className={inputClass}
                placeholder="https://httpbin.org/get"
                value={
                  (config.url as string) ?? ""
                }
                onChange={(event) =>
                  setConfig(
                    "url",
                    event.target.value
                  )
                }
              />
            </Field>

            <Field label="Headers">
              <textarea
                rows={5}
                className={`${inputClass} font-mono text-xs`}
                placeholder={
                  '{\n  "Content-Type": "application/json"\n}'
                }
                value={
                  typeof config.headers === "string"
                    ? config.headers
                    : JSON.stringify(
                        config.headers ?? {},
                        null,
                        2
                      )
                }
                onChange={(event) =>
                  setConfig(
                    "headers",
                    parseJsonValue(
                      event.target.value,
                      event.target.value
                    )
                  )
                }
              />
            </Field>

            <Field label="Body">
              <textarea
                rows={5}
                className={`${inputClass} font-mono text-xs`}
                placeholder={
                  '{\n  "name": "example"\n}'
                }
                value={
                  typeof config.body === "string"
                    ? config.body
                    : JSON.stringify(
                        config.body ?? {},
                        null,
                        2
                      )
                }
                onChange={(event) =>
                  setConfig(
                    "body",
                    parseJsonValue(
                      event.target.value,
                      event.target.value
                    )
                  )
                }
              />
            </Field>

            <Field label="Retry attempts">
              <input
                type="number"
                min={0}
                max={5}
                className={inputClass}
                value={
                  typeof config.retry_attempts ===
                  "number"
                    ? config.retry_attempts
                    : 1
                }
                onChange={(event) =>
                  setConfig(
                    "retry_attempts",
                    Number(event.target.value)
                  )
                }
              />
            </Field>
          </>
        )}

        {step.type === "db_write" && (
          <>
            <Field label="Target table">
              <input
                className={inputClass}
                placeholder="workflow_results"
                value={
                  (config.table as string) ?? ""
                }
                onChange={(event) =>
                  setConfig(
                    "table",
                    event.target.value
                  )
                }
              />
            </Field>

            <Field label="Operation">
              <select
                className={inputClass}
                value={
                  (config.operation as string) ??
                  "insert"
                }
                onChange={(event) =>
                  setConfig(
                    "operation",
                    event.target.value
                  )
                }
              >
                <option value="insert">Insert</option>
                <option value="update">Update</option>
                <option value="upsert">Upsert</option>
              </select>
            </Field>

            <Field label="Data">
              <textarea
                rows={8}
                className={`${inputClass} font-mono text-xs`}
                placeholder={
                  '{\n  "result": "{{previous.response}}"\n}'
                }
                value={
                  (config.data as string) ?? ""
                }
                onChange={(event) =>
                  setConfig(
                    "data",
                    event.target.value
                  )
                }
              />
            </Field>
          </>
        )}

        {step.type === "notify" && (
          <>
            <Field label="Notification type">
              <select
                className={inputClass}
                value={
                  (config.channel as string) ?? "email"
                }
                onChange={(event) =>
                  setConfig(
                    "channel",
                    event.target.value
                  )
                }
              >
                <option value="email">Email</option>
                <option value="slack">Slack</option>
              </select>
            </Field>

            <Field label="Recipient / channel">
              <input
                className={inputClass}
                placeholder="email@example.com"
                value={
                  (config.to as string) ?? ""
                }
                onChange={(event) =>
                  setConfig(
                    "to",
                    event.target.value
                  )
                }
              />
            </Field>

            <Field label="Message">
              <textarea
                rows={6}
                className={inputClass}
                placeholder="Workflow notification..."
                value={
                  (config.message as string) ?? ""
                }
                onChange={(event) =>
                  setConfig(
                    "message",
                    event.target.value
                  )
                }
              />
            </Field>
          </>
        )}

        {step.type === "conditional_branch" && (
          <>
            <Field label="Field">
              <input
                className={inputClass}
                placeholder="e.g. response.status"
                value={
                  (config.field as string) ?? ""
                }
                onChange={(event) =>
                  setConfig(
                    "field",
                    event.target.value
                  )
                }
              />
            </Field>

            <Field label="Operator">
              <select
                className={inputClass}
                value={
                  (config.operator as string) ??
                  "equals"
                }
                onChange={(event) =>
                  setConfig(
                    "operator",
                    event.target.value
                  )
                }
              >
                <option value="equals">Equals</option>
                <option value="not_equals">
                  Not equals
                </option>
                <option value="contains">
                  Contains
                </option>
                <option value="greater_than">
                  Greater than
                </option>
                <option value="less_than">
                  Less than
                </option>
              </select>
            </Field>

            <Field label="Value">
              <input
                className={inputClass}
                placeholder="Expected value"
                value={
                  (config.value as string) ?? ""
                }
                onChange={(event) =>
                  setConfig(
                    "value",
                    event.target.value
                  )
                }
              />
            </Field>

            <Field label="True branch">
              <input
                className={inputClass}
                placeholder="Step ID"
                value={
                  (config.true_step_id as string) ??
                  ""
                }
                onChange={(event) =>
                  setConfig(
                    "true_step_id",
                    event.target.value
                  )
                }
              />
            </Field>

            <Field label="False branch">
              <input
                className={inputClass}
                placeholder="Step ID"
                value={
                  (config.false_step_id as string) ??
                  ""
                }
                onChange={(event) =>
                  setConfig(
                    "false_step_id",
                    event.target.value
                  )
                }
              />
            </Field>
          </>
        )}

        {step.type === "approval_gate" && (
          <>
            <Field label="Approval message">
              <textarea
                rows={5}
                className={inputClass}
                placeholder="Approval required before continuing..."
                value={
                  (config.message as string) ?? ""
                }
                onChange={(event) =>
                  setConfig(
                    "message",
                    event.target.value
                  )
                }
              />
            </Field>

            <Field label="Approver">
              <input
                type="email"
                className={inputClass}
                placeholder="approver@example.com"
                value={
                  (config.approver as string) ?? ""
                }
                onChange={(event) =>
                  setConfig(
                    "approver",
                    event.target.value
                  )
                }
              />
            </Field>

            <div className="rounded-lg bg-[#FEF3C7] p-3">
              <p className="text-xs text-[#92400E]">
                This step pauses the workflow until
                an authorized organization member
                approves it.
              </p>
            </div>
          </>
        )}

        {step.type === "delay" && (
          <Field label="Wait duration (seconds)">
            <input
              type="number"
              min={0}
              className={inputClass}
              value={
                typeof config.seconds === "number"
                  ? config.seconds
                  : 60
              }
              onChange={(event) =>
                setConfig(
                  "seconds",
                  Number(event.target.value)
                )
              }
            />
          </Field>
        )}

        {step.type === "transform" && (
          <Field label="Transform script">
            <textarea
              rows={8}
              className={`${inputClass} font-mono text-xs`}
              placeholder="// transform input"
              value={
                (config.script as string) ?? ""
              }
              onChange={(event) =>
                setConfig(
                  "script",
                  event.target.value
                )
              }
            />
          </Field>
        )}

        {step.type === "end" && (
          <div className="rounded-lg bg-[#F9FAFB] p-3">
            <p className="text-sm text-[#6B7280]">
              This step ends the workflow.
              No configuration is required.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}