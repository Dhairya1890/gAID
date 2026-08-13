import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/database';
import { getAgent } from '../agents/registry';
import { AgentContext } from '../agents/types';
import { StateGraph, START, END, Annotation } from "@langchain/langgraph";
import { semanticSearch } from '../knowledge/rag';
import { AuditLogger } from '../audit/logger';
import { PermissionEngine } from '../permissions/engine';

export const workflowEvents = new EventEmitter();
workflowEvents.setMaxListeners(50);

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const GraphState = Annotation.Root({
  workflowId:      Annotation<string>({ reducer: (x, y) => y ?? x, default: () => "" }),
  taskId:          Annotation<string>({ reducer: (x, y) => y ?? x, default: () => "" }),
  userId:          Annotation<string>({ reducer: (x, y) => y ?? x, default: () => "" }),
  departmentId:    Annotation<string | null>({ reducer: (x, y) => y ?? x, default: () => null }),
  originalRequest: Annotation<string>({ reducer: (x, y) => y ?? x, default: () => "" }),
  knowledgeContext:Annotation<string>({ reducer: (x, y) => y ?? x, default: () => "" }),
  plan:            Annotation<any>({ reducer: (x, y) => y ?? x, default: () => null }),
  classification:  Annotation<'SIMPLE' | 'COMPLEX' | undefined>({ reducer: (x, y) => y ?? x, default: () => 'COMPLEX' }),
  currentStepIndex:Annotation<number>({ reducer: (x, y) => y ?? x, default: () => 0 }),
  previousResults: Annotation<Record<string, any>>({ reducer: (x, y) => ({ ...x, ...y }), default: () => ({}) }),
  status:          Annotation<'running' | 'pending_approval' | 'completed' | 'failed' | 'rejected'>({ reducer: (x, y) => y ?? x, default: () => "running" }),
});

export type WorkflowState = typeof GraphState.State;

// --- Nodes ---

async function routerNode(state: WorkflowState): Promise<Partial<WorkflowState>> {
  const routerAgent = getAgent('coordinator'); // Repurpose or use a specific router agent
  workflowEvents.emit('event', {
    type: 'agent_start',
    workflowId: state.workflowId,
    agentName: 'Triage Router',
    data: { task: 'Classifying request complexity...', stepIndex: 0, totalSteps: 1 }
  });

  const context: AgentContext = {
    workflowId: state.workflowId,
    taskId: state.taskId,
    userId: state.userId,
    previousResults: {},
    originalRequest: state.originalRequest,
    knowledgeContext: state.knowledgeContext
  };

  const prompt = `You are a triage router. Decide if the user's request is SIMPLE (only a basic conversational greeting or 1-sentence question) or COMPLEX (requires analyzing data, classifying complaints, summarizing, generating responses, creating a document, searching for policies, or getting approval). ANY task where the user asks to process data, generate a response, or store output MUST be classified as COMPLEX so it goes through the full document pipeline. Reply ONLY with a valid JSON object: {"classification": "SIMPLE" | "COMPLEX", "reason": "..."}`;
  
  try {
    const response = await routerAgent.execute(context, prompt);
    let classification: 'SIMPLE' | 'COMPLEX' = 'COMPLEX';
    if (response.data && response.data.classification) {
      classification = response.data.classification === 'SIMPLE' ? 'SIMPLE' : 'COMPLEX';
    }
    
    workflowEvents.emit('event', {
      type: 'agent_complete',
      workflowId: state.workflowId,
      agentName: 'Triage Router',
      data: {
        summary: `Classified as ${classification}. Reason: ${response.data?.reason || 'N/A'}`,
        toolsUsed: [],
        timeTakenMs: response.timeTakenMs,
        output: response.data
      }
    });

    return { classification };
  } catch (err) {
    console.error("Router error:", err);
    return { classification: 'COMPLEX' }; // Fallback
  }
}

async function simpleAgentNode(state: WorkflowState): Promise<Partial<WorkflowState>> {
  const stepId = uuidv4();
  await db`
    INSERT INTO workflow_steps (id, workflow_id, agent_id, status, input, started_at)
    VALUES (${stepId}, ${state.workflowId}, 'assistant', 'running', 'Simple execution', CURRENT_TIMESTAMP)
  `;

  workflowEvents.emit('event', {
    type: 'agent_start',
    workflowId: state.workflowId,
    agentName: 'Assistant',
    data: { task: 'Processing request...', stepIndex: 1, totalSteps: 1 }
  });

  const assistant = getAgent('assistant'); // Using dedicated assistant agent for simple tasks
  const context: AgentContext = {
    workflowId: state.workflowId,
    taskId: state.taskId,
    userId: state.userId,
    previousResults: {},
    originalRequest: state.originalRequest,
    knowledgeContext: state.knowledgeContext
  };

  const result = await assistant.stream(context, state.originalRequest, (chunk) => {
    workflowEvents.emit('event', {
      type: 'agent_stream',
      workflowId: state.workflowId,
      agentName: 'Assistant',
      data: { chunk }
    });
  });

  await db`
    UPDATE workflow_steps SET status = ${result.status}, output = ${JSON.stringify(result.data)}, completed_at = CURRENT_TIMESTAMP WHERE id = ${stepId}
  `;

  workflowEvents.emit('event', {
    type: 'agent_complete',
    workflowId: state.workflowId,
    agentName: 'Assistant',
    data: {
      summary: 'Task completed successfully',
      toolsUsed: result.toolsUsed || [],
      timeTakenMs: result.timeTakenMs,
      output: result.data
    }
  });

  // Emulate a 1-step plan completion
  return { plan: { steps: [{ agent: 'assistant' }] }, currentStepIndex: 1 };
}

async function coordinatorNode(state: WorkflowState): Promise<Partial<WorkflowState>> {
  const coordinator = getAgent('coordinator');
  workflowEvents.emit('event', {
    type: 'agent_start',
    workflowId: state.workflowId,
    agentName: coordinator.config.name,
    data: { task: 'Analyzing request and creating execution plan...', stepIndex: 0, totalSteps: 6 }
  });

  const context: AgentContext = {
    workflowId: state.workflowId,
    taskId: state.taskId,
    userId: state.userId,
    previousResults: {},
    originalRequest: state.originalRequest,
    knowledgeContext: state.knowledgeContext
  };

  const planResult = await coordinator.execute(context, 'Analyze the following request and create a step-by-step plan.');
  const planData = planResult.data;
  
  if (!planData || !planData.steps || !Array.isArray(planData.steps)) {
    throw new Error('Coordinator failed to generate a valid plan');
  }

  await db`UPDATE workflows SET plan = ${JSON.stringify(planData)} WHERE id = ${state.workflowId}`;

  await db`
    INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, output_summary)
    VALUES (${uuidv4()}, ${state.workflowId}, ${state.taskId}, ${state.userId}, ${coordinator.config.name}, 'plan_created', ${`Created plan with ${planData.steps.length} steps. Analysis: ${planData.analysis || 'N/A'}`})
  `;

  workflowEvents.emit('event', {
    type: 'agent_complete',
    workflowId: state.workflowId,
    agentName: coordinator.config.name,
    data: {
      summary: planData.analysis || `Created execution plan with ${planData.steps.length} steps`,
      toolsUsed: ['workflow_planner'],
      timeTakenMs: planResult.timeTakenMs,
      output: planData
    }
  });

  await delay(500);

  return { plan: planData, previousResults: { coordinator: planData } };
}

async function agentNode(state: WorkflowState): Promise<Partial<WorkflowState>> {
  const step = state.plan.steps[state.currentStepIndex];
  
  // Check if it's approval step
  if (step.agent === 'approval') {
    await db`UPDATE workflows SET current_step = ${state.currentStepIndex}, status = 'pending_approval' WHERE id = ${state.workflowId}`;

    const stepId = uuidv4();
    const approvalId = uuidv4();
    
    await db`
      INSERT INTO workflow_steps (id, workflow_id, agent_id, status, input, started_at)
      VALUES (${stepId}, ${state.workflowId}, 'approval', 'running', ${JSON.stringify(step)}, CURRENT_TIMESTAMP)
    `;

    const proposedDocument = state.previousResults['document']?.content 
      || state.previousResults['document']?.documentContent 
      || 'No document content available';

    await db`
      INSERT INTO approvals (id, workflow_id, step_id, status, action_description, reason, proposed_changes, agent_id, target_department_id)
      VALUES (${approvalId}, ${state.workflowId}, ${stepId}, 'pending',
      'Submit and finalize the official procurement response document',
      'Requires your approval before it can be finalized and recorded.',
      ${proposedDocument}, 'human', ${state.departmentId})
    `;

    await db`
      INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, output_summary, approval_status)
      VALUES (${uuidv4()}, ${state.workflowId}, ${state.taskId}, ${state.userId}, 'System', 'approval_requested',
      'Human approval required before document finalization', 'pending')
    `;

    workflowEvents.emit('event', {
      type: 'approval_required',
      workflowId: state.workflowId,
      agentName: 'Human Approval',
      data: {
        approvalId,
        actionDescription: 'Submit and finalize the official procurement response document',
        reason: 'Requires your approval before it can be finalized and recorded.',
        proposedDocument,
        reviewResult: state.previousResults['review'] || {},
        sourcesUsed: [],
        riskLevel: state.plan.estimatedRisk || 'MEDIUM'
      }
    });

    return { status: 'pending_approval' };
  }

  // Execute actual agent
  const agent = getAgent(step.agent);
  const stepId = uuidv4();

  // --- Permission check ---
  const permissionCheck = await PermissionEngine.check({
    userId: state.userId || 'user-1',
    agentId: step.agent,
    action: step.agent === 'document' ? 'create:documents' : `execute:${step.agent}`,
    resource: step.agent
  });

  if (!permissionCheck.allowed) {
    AuditLogger.log({
      workflow_id: state.workflowId,
      task_id: state.taskId,
      user_id: state.userId,
      agent_name: agent.config.name,
      action: 'permission_denied',
      permission_decision: 'denied',
      output_summary: permissionCheck.reason
    });
    workflowEvents.emit('event', { type: 'error', workflowId: state.workflowId, data: { error: `Permission denied for ${step.agent}: ${permissionCheck.reason}` } });
    return { status: 'failed' };
  }

  await db`
    INSERT INTO workflow_steps (id, workflow_id, agent_id, status, input, started_at)
    VALUES (${stepId}, ${state.workflowId}, ${step.agent}, 'running', ${JSON.stringify(step)}, CURRENT_TIMESTAMP)
  `;

  workflowEvents.emit('event', {
    type: 'agent_start',
    workflowId: state.workflowId,
    agentName: agent.config.name,
    data: { task: step.task, stepIndex: state.currentStepIndex + 1, totalSteps: state.plan.steps.length }
  });

  const context: AgentContext = {
    workflowId: state.workflowId,
    taskId: state.taskId,
    userId: state.userId,
    previousResults: state.previousResults,
    knowledgeContext: state.knowledgeContext,
    originalRequest: state.originalRequest
  };

  const result = await agent.execute(context, step.task);

  await db`
    UPDATE workflow_steps SET status = ${result.status}, output = ${JSON.stringify(result.data)}, completed_at = CURRENT_TIMESTAMP WHERE id = ${stepId}
  `;

  AuditLogger.log({
    workflow_id: state.workflowId,
    task_id: state.taskId,
    user_id: state.userId,
    agent_name: agent.config.name,
    action: 'agent_task_completed',
    tool_used: (result.toolsUsed || []).join(', ') || undefined,
    input_summary: step.task.substring(0, 200),
    output_summary: result.data?.summary || result.data?.overallAssessment || 'Task completed successfully',
    permission_decision: 'allowed'
  });

  let stepSummary = result.data?.summary || 'Task completed';
  if (step.agent === 'review' && result.data?.score) stepSummary += ` — Score: ${result.data.score}/100`;

  workflowEvents.emit('event', {
    type: 'agent_complete',
    workflowId: state.workflowId,
    agentName: agent.config.name,
    data: {
      summary: stepSummary,
      toolsUsed: result.toolsUsed || [],
      timeTakenMs: result.timeTakenMs,
      output: result.data
    }
  });

  await db`UPDATE workflows SET current_step = ${state.currentStepIndex + 1} WHERE id = ${state.workflowId}`;

  await delay(400);

  return {
    previousResults: { [step.agent]: result.data },
    currentStepIndex: state.currentStepIndex + 1
  };
}

// --- Edges ---
function routerEdge(state: WorkflowState): string {
  if (state.status === 'pending_approval' || state.status === 'failed' || state.status === 'rejected') {
    return END;
  }
  if (state.plan && state.currentStepIndex >= state.plan.steps.length) {
    return END;
  }
  return "agentNode";
}


// --- Build Graph ---
const workflowGraph = new StateGraph(GraphState)
  .addNode("routerNode", routerNode)
  .addNode("simpleAgentNode", simpleAgentNode)
  .addNode("coordinatorNode", coordinatorNode)
  .addNode("agentNode", agentNode)
  .addEdge(START, "routerNode")
  .addConditionalEdges("routerNode", (state: WorkflowState) => {
    return state.classification === 'SIMPLE' ? "simpleAgentNode" : "coordinatorNode";
  })
  .addEdge("simpleAgentNode", END)
  .addEdge("coordinatorNode", "agentNode")
  .addConditionalEdges("agentNode", routerEdge)
  .compile();


export class WorkflowEngine {
  private async getKnowledgeContext(query?: string, departmentName?: string): Promise<string> {
    try {
      if (query) {
        // Pass department name so RAG prioritises dept-specific documents first
        const results = await semanticSearch(query, 5, departmentName);
        if (results && results.length > 0) {
          return results.map((r: any) =>
            `=== ${r.title}${r.department ? ` [${r.department}]` : ''} ===\n${r.relevantExcerpts?.join('\n') || ''}`
          ).join('\n\n---\n\n');
        }
      }
    } catch (err) {
      console.warn('RAG search failed in engine, falling back to full KB load:', err);
    }
    // Fallback: load all knowledge base documents
    const docs = await db`SELECT title, content, department FROM knowledge_base LIMIT 10`;
    return docs.map((d: any) => `=== ${d.title}${d.department ? ` [${d.department}]` : ''} ===\n${d.content}`).join('\n\n---\n\n');
  }

  async startWorkflow(taskId: string, userId: string, initialInput: string, departmentId?: string | null): Promise<string> {
    const workflowId = uuidv4();

    // Resolve department name for KB scoping
    let departmentName: string | undefined;
    if (departmentId) {
      const depts = await db`SELECT name FROM departments WHERE id = ${departmentId}`;
      departmentName = depts[0]?.name;
    }

    await db`INSERT INTO workflows (id, task_id, template_id, status) VALUES (${workflowId}, ${taskId}, 'default', 'running')`;
    await db`UPDATE tasks SET status = 'in_progress', workflow_id = ${workflowId} WHERE id = ${taskId}`;
    await db`INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, output_summary) VALUES (${uuidv4()}, ${workflowId}, ${taskId}, ${userId}, 'System', 'workflow_started', 'User submitted a new task')`;

    setTimeout(() => {
      this.runGraph(workflowId, taskId, userId, initialInput, undefined, departmentId, departmentName).catch(err => {
        console.error('Workflow execution error:', err);
      });
    }, 800);

    return workflowId;
  }

  private async runGraph(workflowId: string, taskId: string, userId: string, initialInput: string, initialState?: Partial<WorkflowState>, departmentId?: string | null, departmentName?: string) {
    try {
      if (!initialState) {
        workflowEvents.emit('event', { type: 'workflow_start', workflowId, data: { taskId } });
        await delay(300);
      }

      const startingState: WorkflowState = {
        workflowId,
        taskId,
        userId,
        departmentId: departmentId ?? null,
        originalRequest: initialInput,
        knowledgeContext: await this.getKnowledgeContext(initialInput, departmentName),
        classification: 'COMPLEX',
        plan: null,
        currentStepIndex: 0,
        previousResults: {},
        status: 'running',
        ...initialState
      };

      const config = { configurable: { thread_id: workflowId } };
      
      let finalState: WorkflowState;
      if (initialState && initialState.currentStepIndex! > 0) {
        finalState = await workflowGraph.invoke(startingState, config) as WorkflowState;
      } else {
        finalState = await workflowGraph.invoke(startingState, config) as WorkflowState;
      }

      if (finalState.status === 'completed' || (finalState.plan && finalState.currentStepIndex >= finalState.plan.steps.length)) {
        await db`UPDATE workflows SET status = 'completed' WHERE id = ${workflowId}`;
        await db`UPDATE tasks SET status = 'completed' WHERE id = ${taskId}`;
        await db`INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, output_summary) VALUES (${uuidv4()}, ${workflowId}, ${taskId}, ${userId}, 'System', 'workflow_completed', 'All steps completed successfully')`;
        workflowEvents.emit('event', { type: 'workflow_complete', workflowId, data: { status: 'completed', message: 'Workflow completed successfully.' } });
      } else if (finalState.status === 'failed') {
        await db`UPDATE workflows SET status = 'failed' WHERE id = ${workflowId}`;
        await db`UPDATE tasks SET status = 'failed' WHERE id = ${taskId}`;
        workflowEvents.emit('event', { type: 'workflow_complete', workflowId, data: { status: 'failed', message: 'Workflow failed.' } });
      }

    } catch (error) {
      console.error('Workflow execution error:', error);
      await db`UPDATE workflows SET status = 'failed' WHERE id = ${workflowId}`;
      await db`UPDATE tasks SET status = 'failed' WHERE id = ${taskId}`;
      workflowEvents.emit('event', { type: 'error', workflowId, data: { error: error instanceof Error ? error.message : 'Unknown error occurred' } });
    }
  }

  async resumeWorkflow(workflowId: string, approvalId: string, decision: 'approved' | 'rejected') {
    const workflows = await db`SELECT * FROM workflows WHERE id = ${workflowId}`;
    if (workflows.length === 0) return;
    const workflow = workflows[0];

    if (decision === 'rejected') {
      await db`UPDATE workflows SET status = 'rejected' WHERE id = ${workflowId}`;
      await db`UPDATE tasks SET status = 'rejected' WHERE id = ${workflow.task_id}`;
      await db`INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, approval_status) VALUES (${uuidv4()}, ${workflowId}, ${workflow.task_id}, 'user-1', 'System', 'workflow_rejected', 'rejected')`;
      workflowEvents.emit('event', { type: 'workflow_complete', workflowId, data: { status: 'rejected', message: 'Workflow rejected by user.' } });
      return;
    }

    await db`UPDATE workflows SET status = 'running' WHERE id = ${workflowId}`;
    await db`INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, approval_status) VALUES (${uuidv4()}, ${workflowId}, ${workflow.task_id}, 'user-1', 'Human', 'approval_granted', 'approved')`;
    workflowEvents.emit('event', { type: 'agent_complete', workflowId, agentName: 'Human Approval', data: { summary: 'Approved by officer', timeTakenMs: 0 } });
    
    await delay(500);

    const plan = JSON.parse(workflow.plan);
    const currentStepIndex = (workflow.current_step || 0) + 1; // Resume AFTER the approval step
    const knowledgeContext = await this.getKnowledgeContext();

    // Resume through the LangGraph graph asynchronously to avoid blocking the HTTP request
    setTimeout(() => {
      this.runGraph(workflowId, workflow.task_id, 'user-1', '', {
        plan,
        currentStepIndex,
        knowledgeContext,
        previousResults: {},
        status: 'running'
      }).catch(err => {
        console.error('Error resuming workflow:', err);
      });
    }, 0);
  }
}

export const workflowEngine = new WorkflowEngine();
