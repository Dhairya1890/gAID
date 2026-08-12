# GovFlow AI — Shared Agent Context

## Read This First

You are joining an active hackathon project called **GovFlow AI**.

Your job is to modify and improve the existing repository as part of a six-person team. Another document will provide your specific role, ownership, features, and dependencies. This file only gives you the **shared product context and current repository state** that every agent needs before making changes.

We have approximately **one day remaining**, so prioritize a working, integrated product over theoretical completeness.

---

## 1. What We Are Building

GovFlow AI is an **AI workforce platform for government employees**.

The problem:

Government employees perform large amounts of repetitive knowledge work—reading documents, checking policies, preparing drafts, researching information, creating reports, processing requests, and carrying out administrative workflows.

A generic chatbot can answer a question.

Our product should go further:

> **The employee gives GovFlow AI a task, and an AI workforce collaborates to actually perform that task while respecting permissions, human approval, and auditability.**

The product is therefore not primarily a chatbot.

It is:

**AI + workflow orchestration + tools + permissions + human oversight + audit trail.**

---

## 2. Core User Experience

The intended experience is:

```text
Employee gives task
        ↓
Coordinator understands the task
        ↓
Specialized AI agents collaborate
        ↓
Agents retrieve authorized information
        ↓
Agents use approved tools
        ↓
Permission/risk checks happen
        ↓
Human approval when necessary
        ↓
Action executes
        ↓
Complete audit trail
```

A judge should be able to see that the system is **doing work**, not merely generating text.

For example:

> "Prepare a response to this procurement request, check the applicable policy, identify missing information, draft the official response, and submit it for my approval."

The system should be able to:

1. Understand the request.
2. Break it into tasks.
3. Research relevant documents.
4. Check applicable policies.
5. Draft the response.
6. Review the result.
7. Ask for human approval.
8. Execute the approved action.
9. Record what happened.

---

## 3. Initial Agent Concept

The system is designed around specialized agent roles.

Typical roles include:

- **Coordinator** — plans and delegates work.
- **Research Agent** — searches authorized information.
- **Policy Agent** — checks rules and policies.
- **Document Agent** — creates/edits documents.
- **Review Agent** — reviews proposed outputs.
- **Execution Agent** — performs authorized actions.

These are logical roles. They do not necessarily need separate models.

The architecture should allow different LLM providers/models to power different agents.

---

## 4. Agent Orchestration

Use **LangGraph** as the primary orchestration mechanism.

Do not build a custom agent swarm unless there is a compelling reason.

LangGraph should manage:

- workflow state
- agent nodes
- transitions
- branching
- retries
- checkpoints
- human approval pauses
- workflow completion/failure

Agents should communicate through **structured state and typed outputs**, not uncontrolled conversational text.

LangChain can be used where it provides useful integrations/utilities, but avoid unnecessary framework complexity.

---

## 5. Tools and Actions

Agents should be able to perform real work through tools.

Examples:

- read files
- search documents
- create documents
- update documents
- generate reports
- query authorized data
- request approval
- perform an approved external action

Critical rule:

> **An LLM must never directly execute arbitrary actions.**

The intended architecture is:

```text
Agent
  ↓
Tool Request
  ↓
Permission / Risk Check
  ↓
Human Approval if required
  ↓
Tool Execution
  ↓
Result
  ↓
Audit Event
```

---

## 6. Permissions and Human Oversight

Government workflows may involve sensitive or consequential actions.

The system therefore needs controlled access.

Actions can have risk levels:

```text
LOW
MEDIUM
HIGH
CRITICAL
```

Low-risk actions may execute automatically.

Higher-risk actions should require human approval.

When approval is required, the UI should clearly show:

- proposed action
- reason
- relevant evidence
- affected resource
- responsible agent
- risk level
- proposed output/change

The human can:

**Approve / Reject / Modify**

The human decision becomes part of the audit trail.

Do not expose model chain-of-thought. Show concise reasoning summaries and evidence instead.

---

## 7. Auditability

A core differentiator is that the system can explain **what happened operationally**.

A workflow should produce an audit timeline such as:

```text
10:31  User submitted request
10:31  Coordinator created workflow
10:32  Research Agent searched authorized documents
10:32  Policy Agent identified applicable rules
10:33  Document Agent created draft
10:33  Review Agent completed review
10:34  Approval requested
10:35  Officer approved
10:35  Execution completed
```

Record appropriate metadata such as:

- workflow
- user
- agent
- action
- tool
- resource
- timestamp
- status
- permission decision
- approval decision

Do not expose secrets or raw chain-of-thought in audit logs.

---

## 8. Local AI / Lens

**Local AI support is a major product feature.**

The application must not be tightly coupled to one cloud LLM provider.

Use a provider abstraction conceptually like:

```text
LLMProvider
├── OpenAI
├── Anthropic
├── Gemini
└── Local / Lens
```

Agent logic should call the common provider interface.

The same workflow should be able to use a frontier API or local model without rewriting the workflow.

Local AI is important because government organizations may have sensitive information that they do not want to send to external model providers.

Do not claim the prototype provides absolute privacy. The product should instead demonstrate an architecture that can support local/private inference.

---

## 9. Knowledge and Documents

Agents should be able to work with organizational information such as:

- policies
- circulars
- SOPs
- manuals
- forms
- departmental documents

The system should retrieve relevant information rather than relying entirely on model memory.

Where practical, the UI should show which sources were used.

---

## 10. Frontend Design Direction

A **Stitch-designed frontend** has already been prepared.

Treat the Stitch design as the visual direction.

The intended aesthetic is:

> **Linear + modern AI agent orchestration + enterprise operations dashboard**

The application should feel:

- premium
- modern
- precise
- trustworthy
- institutional
- technically sophisticated

Avoid:

- generic ChatGPT UI
- traditional government portal aesthetics
- cartoon robots
- excessive gradients
- unnecessary animations
- fake AI activity

The most important visual experience is the **live workflow execution view**.

For example:

```text
Request
   ↓
Coordinator ✓
   ↓
Research Agent ✓
   ↓
Policy Agent ●
   ↓
Document Agent ○
   ↓
Review Agent ○
   ↓
Human Approval ○
   ↓
Execution ○
```

The frontend should eventually display **real workflow events**, not merely simulated animations.

---

## 11. Current Repository State

The repository has already been initialized.

Current state:

- Frontend exists.
- Backend exists.
- Basic application wiring exists.
- The frontend/backend are currently only **barely functional**.
- The frontend is not yet at the required Stitch quality.
- The full agent orchestration system is not yet complete.
- Core permissions/tool execution/audit behavior may be incomplete.
- Local AI/Lens support needs to be implemented/integrated.
- Testing needs to be added and strengthened.

Do not assume an existing feature is complete just because code exists.

Before changing anything:

1. Inspect the repository.
2. Run the current application.
3. Understand existing architecture.
4. Identify what can be reused.
5. Avoid unnecessary rewrites.
6. Keep the application runnable while making changes.

---

## 12. Time Constraint

There is approximately **one day left**.

This is a hackathon build, not a production rewrite.

Prioritize:

1. End-to-end functionality.
2. Integration.
3. Demo reliability.
4. Core permissions and human approval.
5. Local AI support.
6. Frontend polish.
7. Critical-path testing.

Avoid spending large amounts of time on features that will not be demonstrated.

A simple feature that works end-to-end is more valuable than a sophisticated feature that is half-built.

---

## 13. Shared Demo Workflow

Use this as the common integration scenario:

> **"Prepare a response to this procurement request, check the applicable policy, identify missing information, draft the official response, and submit it for my approval."**

Expected flow:

```text
User
 ↓
Coordinator
 ↓
Research Agent
 ↓
Policy Agent
 ↓
Document Agent
 ↓
Review Agent
 ↓
Permission / Risk Check
 ↓
Human Approval
 ↓
Execution
 ↓
Audit Trail
```

All major components should ultimately support this workflow.

---

## 14. Testing Expectations

Because time is limited, protect the critical paths.

Important tests include:

- workflow starts correctly
- agent state transitions correctly
- structured outputs are valid
- tool calls work
- unauthorized actions are rejected
- high-risk actions require approval
- approval resumes the workflow
- rejection stops/redirects the workflow correctly
- audit events are created
- local provider can be invoked
- local provider failure is handled
- frontend correctly reflects workflow state

Do not chase exhaustive coverage.

---

## 15. Collaboration Rules

This is a six-person parallel build.

The repository will have multiple people changing different areas simultaneously.

Therefore:

- avoid unrelated refactors
- keep commits focused
- preserve existing interfaces where possible
- communicate API/schema changes
- don't overwrite another workstream's changes unnecessarily
- use mocks/stubs behind agreed interfaces when a dependency is not ready
- integrate frequently

If you need to make a change outside your area, first inspect whether another workstream is likely to depend on it.

---

## 16. Engineering Philosophy

When deciding between two implementations, prefer the one that:

- works now
- is easy for teammates to integrate
- can be replaced later
- has a clear interface
- doesn't introduce unnecessary dependencies

Do not over-engineer.

Do not build infrastructure merely because it might be useful someday.

The target is a convincing, functioning vertical product.

---

## 17. Definition of the Product Being Built

The final application should make this statement true:

> **A government employee can give GovFlow AI a real office task, and a controlled team of AI agents can plan, research, create, review, and execute the work using authorized tools, pause for human approval when required, and produce a complete audit trail.**

That is the shared goal.

Your specific assignment, feature ownership, dependencies, and final expected state are defined separately. Use this document only to understand the product and the current state before starting work.
