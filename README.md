# FlowForge

A visual workflow automation platform for designing, executing, and monitoring multi-step workflows through a node-based canvas.

FlowForge allows users to build workflows using configurable nodes such as triggers, LLM calls, HTTP requests, conditional branches, approval gates, delays, transformations, notifications, database writes, and end nodes.

## Overview

FlowForge is a workflow orchestration system where each workflow consists of multiple configurable steps.

The workflow engine executes nodes sequentially, passes output between nodes, supports conditional branching, pauses execution for approval gates, handles errors and retries, and records execution logs.

The application provides a visual workflow canvas for creating and managing workflow nodes.

## Features

### Visual Workflow Builder

- Node-based workflow canvas.
- Add workflow nodes from the node palette.
- Select workflow nodes.
- Delete workflow nodes.
- Zoom controls.
- Configurable node properties.
- Visual workflow layout.

### Workflow Execution Engine

The backend execution engine supports:

- Trigger nodes.
- LLM calls.
- HTTP requests.
- Conditional branches.
- Approval gates.
- Delays.
- Data transformations.
- Notifications.
- Database writes.
- End nodes.
- Execution logging.
- Error handling.
- HTTP retry handling.
- Infinite-loop protection.

### LLM Integration

FlowForge integrates with Groq for LLM execution.

The LLM node supports configurable:

- Provider.
- Model.
- Prompt.
- Temperature.

Workflow input is passed to the configured LLM prompt.

### HTTP Request Node

The HTTP request node supports:

- GET.
- POST.
- PUT.
- PATCH.
- DELETE.
- HEAD.
- Custom headers.
- Request bodies.
- JSON responses.
- Retry attempts.
- Retry delays.
- HTTP status handling.

### Conditional Branching

Conditional nodes support:

- `equals`
- `not_equals`
- `contains`
- `not_contains`
- `greater_than`
- `greater_than_or_equal`
- `less_than`
- `less_than_or_equal`
- `exists`
- `not_exists`
- `is_true`
- `is_false`

A conditional node can route execution to a configured workflow position.

### Approval Gates

Approval gates pause workflow execution and store the information required to resume the workflow.

The execution is marked as:

```
Database Integration

FlowForge integrates with Hasura GraphQL for workflow persistence and execution tracking.

The database layer supports:

Workflow retrieval.
Workflow step retrieval.
Execution creation.
Execution status updates.
Workflow output storage.
Error storage.
Database write operations.
Execution Logging

Each executed workflow node produces an execution log containing:

Step ID.
Step position.
Step type.
Execution status.
Node output.
Error information when applicable.
```
Technology Stack
Frontend
Next.js
React
TypeScript
Tailwind CSS
Lucide React
Backend
Next.js API Routes
TypeScript
GraphQL
Hasura
External Services
Groq API for LLM execution.
Hasura GraphQL for database access.

```
workflow-automation-platform/
├── app/
│   ├── api/
│   │   └── workflows/
│   │       └── [id]/
│   │           └── run/
│   │               └── route.ts
│   │
│   ├── workflows/
│   │   └── page.tsx
│   │
│   ├── settings/
│   │   └── page.tsx
│   │
│   ├── layout.tsx
│   └── page.tsx
│
├── components/
│   ├── WorkflowCanvas.tsx
│   ├── WorkflowNode.tsx
│   └── ...
│
├── lib/
│   ├── types.ts
│   └── ...
│
├── public/
│   └── ...
│
├── .env.local
├── .gitignore
├── next.config.ts
├── package.json
├── package-lock.json
├── postcss.config.mjs
├── tailwind.config.ts
├── tsconfig.json
└── README.md
```
Workflow Execution

The workflow engine executes nodes according to their position.

Trigger
   ↓
HTTP Request
   ↓
Conditional Branch
   ├── True  → Transform
   │             ↓
   │           Notify
   │             ↓
   │            End
   │
   └── False → Approval Gate
                 ↓
               DB Write
                 ↓
                End

Environment Variables:-

Create a .env.local file in the project root.

HASURA_GRAPHQL_URL=https://your-hasura-instance/v1/graphql
HASURA_ADMIN_SECRET=your-hasura-admin-secret
GROQ_API_KEY=your-groq-api-key



