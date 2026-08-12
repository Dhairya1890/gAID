import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/database';
import { getAgent } from '../agents/registry';
import { AgentContext } from '../agents/types';

export const workflowEvents = new EventEmitter();
workflowEvents.setMaxListeners(50);

// Small delay helper to make the workflow feel real-time and give SSE time to connect
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export class WorkflowEngine {
  async startWorkflow(taskId: string, userId: string, initialInput: string): Promise<string> {
    const workflowId = uuidv4();

    // Create workflow record
    db.prepare(`
      INSERT INTO workflows (id, task_id, template_id, status)
      VALUES (?, ?, ?, ?)
    `).run(workflowId, taskId, 'default', 'running');

    // Update task with workflow_id
    db.prepare(`
      UPDATE tasks SET status = ?, workflow_id = ? WHERE id = ?
    `).run('in_progress', workflowId, taskId);

    // Log initial audit event
    db.prepare(`
      INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, output_summary)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(uuidv4(), workflowId, taskId, userId, 'System', 'workflow_started', 'User submitted a new task');

    // Run the workflow asynchronously — give SSE time to connect
    setTimeout(() => {
      this.runWorkflow(workflowId, taskId, userId, initialInput).catch(err => {
        console.error('Workflow execution error:', err);
      });
    }, 800);

    return workflowId;
  }

  private getKnowledgeContext(): string {
    const docs = db.prepare('SELECT title, content FROM knowledge_base').all() as any[];
    return docs.map(d => `=== ${d.title} ===\n${d.content}`).join('\n\n---\n\n');
  }

  private async runWorkflow(workflowId: string, taskId: string, userId: string, initialInput: string) {
    try {
      // Emit workflow start
      workflowEvents.emit('event', {
        type: 'workflow_start',
        workflowId,
        data: { taskId }
      });

      await delay(300);

      // STEP 1: Coordinator creates plan
      const coordinator = getAgent('coordinator');
      const knowledgeContext = this.getKnowledgeContext();

      workflowEvents.emit('event', {
        type: 'agent_start',
        workflowId,
        agentName: coordinator.config.name,
        data: { task: 'Analyzing request and creating execution plan...', stepIndex: 0, totalSteps: 6 }
      });

      const context: AgentContext = {
        workflowId,
        taskId,
        userId,
        previousResults: {},
        originalRequest: initialInput,
        knowledgeContext
      };

      const planResult = await coordinator.execute(context, 'Analyze the following request and create a step-by-step plan.');

      const planData = planResult.data;
      if (!planData || !planData.steps || !Array.isArray(planData.steps)) {
        throw new Error('Coordinator failed to generate a valid plan');
      }

      db.prepare('UPDATE workflows SET plan = ? WHERE id = ?').run(JSON.stringify(planData), workflowId);

      // Audit: coordinator
      db.prepare(`
        INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, output_summary)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(uuidv4(), workflowId, taskId, userId, coordinator.config.name, 'plan_created',
        `Created plan with ${planData.steps.length} steps. Analysis: ${planData.analysis || 'N/A'}`);

      workflowEvents.emit('event', {
        type: 'agent_complete',
        workflowId,
        agentName: coordinator.config.name,
        data: {
          summary: planData.analysis || `Created execution plan with ${planData.steps.length} steps`,
          toolsUsed: ['workflow_planner'],
          timeTakenMs: planResult.timeTakenMs,
          output: planData
        }
      });

      context.previousResults['coordinator'] = planData;

      await delay(500);

      // STEP 2+: Execute each planned step
      const steps = planData.steps;

      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        const stepId = uuidv4();

        // Record step in DB
        db.prepare(`
          INSERT INTO workflow_steps (id, workflow_id, agent_id, status, input, started_at)
          VALUES (?, ?, ?, ?, ?, datetime('now'))
        `).run(stepId, workflowId, step.agent, 'running', JSON.stringify(step));

        // Handle APPROVAL step — pause workflow
        if (step.agent === 'approval') {
          db.prepare(`
            UPDATE workflows SET current_step = ?, status = ? WHERE id = ?
          `).run(i, 'pending_approval', workflowId);

          const approvalId = uuidv4();

          // Extract document content from previous agent results
          const proposedDocument = context.previousResults['document']?.content
            || context.previousResults['document']?.documentContent
            || 'No document content available';

          const reviewResult = context.previousResults['review'] || {};

          db.prepare(`
            INSERT INTO approvals (id, workflow_id, step_id, status, action_description, reason, proposed_changes, agent_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            approvalId,
            workflowId,
            stepId,
            'pending',
            'Submit and finalize the official procurement response document',
            'The document has been drafted based on applicable policies and reviewed for compliance. It requires your approval before it can be finalized and recorded.',
            proposedDocument,
            'human'
          );

          // Audit: approval requested
          db.prepare(`
            INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, output_summary, approval_status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).run(uuidv4(), workflowId, taskId, userId, 'System', 'approval_requested',
            'Human approval required before document finalization', 'pending');

          workflowEvents.emit('event', {
            type: 'approval_required',
            workflowId,
            agentName: 'Human Approval',
            data: {
              approvalId,
              actionDescription: 'Submit and finalize the official procurement response document',
              reason: 'The document has been drafted based on applicable policies and reviewed for compliance. It requires your approval before it can be finalized and recorded.',
              proposedDocument,
              reviewResult,
              sourcesUsed: Object.keys(context.previousResults)
                .filter(k => context.previousResults[k]?.sourcesUsed)
                .flatMap(k => context.previousResults[k].sourcesUsed),
              riskLevel: planData.estimatedRisk || 'MEDIUM'
            }
          });

          // PAUSE — workflow will be resumed via resumeWorkflow
          return;
        }

        // Execute the agent
        const agent = getAgent(step.agent);

        workflowEvents.emit('event', {
          type: 'agent_start',
          workflowId,
          agentName: agent.config.name,
          data: { task: step.task, stepIndex: i + 1, totalSteps: steps.length }
        });

        const result = await agent.execute(context, step.task);

        // Update step record
        db.prepare(`
          UPDATE workflow_steps SET status = ?, output = ?, completed_at = datetime('now') WHERE id = ?
        `).run(result.status, JSON.stringify(result.data), stepId);

        // Audit log for this step
        db.prepare(`
          INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, tool_used, input_summary, output_summary)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          uuidv4(), workflowId, taskId, userId,
          agent.config.name, 'agent_task_completed',
          (result.toolsUsed || []).join(', ') || null,
          step.task.substring(0, 200),
          result.data?.summary || result.data?.overallAssessment || 'Task completed successfully'
        );

        // Determine a good summary for the completion event
        let stepSummary = 'Task completed';
        if (step.agent === 'research') {
          const numDocs = result.data?.documentsFound?.length || 0;
          stepSummary = result.data?.summary || `Found ${numDocs} relevant document(s)`;
        } else if (step.agent === 'policy') {
          const numPolicies = result.data?.applicablePolicies?.length || 0;
          stepSummary = `Identified ${numPolicies} applicable policy provision(s)`;
        } else if (step.agent === 'document') {
          stepSummary = result.data?.documentTitle
            ? `Drafted: "${result.data.documentTitle}"`
            : 'Draft document prepared';
        } else if (step.agent === 'review') {
          stepSummary = `Review ${result.data?.overallAssessment || 'completed'} — Score: ${result.data?.score || 'N/A'}/100`;
        } else if (step.agent === 'execution') {
          stepSummary = result.data?.summary || 'Action executed successfully';
        }

        workflowEvents.emit('event', {
          type: 'agent_complete',
          workflowId,
          agentName: agent.config.name,
          data: {
            summary: stepSummary,
            toolsUsed: result.toolsUsed || [],
            timeTakenMs: result.timeTakenMs,
            output: result.data
          }
        });

        // Store result for next agent's context
        context.previousResults[step.agent] = result.data;
        db.prepare('UPDATE workflows SET current_step = ? WHERE id = ?').run(i + 1, workflowId);

        // Small delay between steps to make it feel real-time
        await delay(400);
      }

      // Workflow complete
      db.prepare('UPDATE workflows SET status = ? WHERE id = ?').run('completed', workflowId);
      db.prepare('UPDATE tasks SET status = ? WHERE id = ?').run('completed', taskId);

      db.prepare(`
        INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, output_summary)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(uuidv4(), workflowId, taskId, userId, 'System', 'workflow_completed', 'All steps completed successfully');

      workflowEvents.emit('event', {
        type: 'workflow_complete',
        workflowId,
        data: { status: 'completed', message: 'All workflow steps completed successfully.' }
      });

    } catch (error) {
      console.error('Workflow execution error:', error);

      db.prepare('UPDATE workflows SET status = ? WHERE id = ?').run('failed', workflowId);
      db.prepare('UPDATE tasks SET status = ? WHERE id = ?').run('failed', taskId);

      workflowEvents.emit('event', {
        type: 'error',
        workflowId,
        data: { error: error instanceof Error ? error.message : 'Unknown error occurred' }
      });
    }
  }

  async resumeWorkflow(workflowId: string, approvalId: string, decision: 'approved' | 'rejected') {
    const workflow = db.prepare('SELECT * FROM workflows WHERE id = ?').get(workflowId) as any;
    if (!workflow) {
      console.error('Workflow not found for resume:', workflowId);
      return;
    }

    if (decision === 'rejected') {
      db.prepare('UPDATE workflows SET status = ? WHERE id = ?').run('rejected', workflowId);
      db.prepare('UPDATE tasks SET status = ? WHERE id = ?').run('rejected', workflow.task_id);

      db.prepare(`
        INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, approval_status)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(uuidv4(), workflowId, workflow.task_id, 'user-1', 'System', 'workflow_rejected', 'rejected');

      workflowEvents.emit('event', {
        type: 'workflow_complete',
        workflowId,
        data: { status: 'rejected', message: 'Workflow rejected by user.' }
      });
      return;
    }

    // Approved — resume from after the approval step
    db.prepare('UPDATE workflows SET status = ? WHERE id = ?').run('running', workflowId);

    // Audit: approved
    db.prepare(`
      INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, approval_status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(uuidv4(), workflowId, workflow.task_id, 'user-1', 'Human', 'approval_granted', 'approved');

    workflowEvents.emit('event', {
      type: 'agent_complete',
      workflowId,
      agentName: 'Human Approval',
      data: { summary: 'Approved by officer', timeTakenMs: 0 }
    });

    await delay(500);

    try {
      const plan = JSON.parse(workflow.plan);
      const currentStep = workflow.current_step;

      // Find remaining steps after the approval step
      const remainingSteps = plan.steps ? plan.steps.filter((_: any, idx: number) => idx > currentStep && _.agent !== 'approval') : [];

      const knowledgeContext = this.getKnowledgeContext();
      const context: AgentContext = {
        workflowId,
        taskId: workflow.task_id,
        userId: 'user-1',
        previousResults: {},
        knowledgeContext
      };

      for (const step of remainingSteps) {
        const agent = getAgent(step.agent);
        const stepId = uuidv4();

        db.prepare(`
          INSERT INTO workflow_steps (id, workflow_id, agent_id, status, input, started_at)
          VALUES (?, ?, ?, ?, ?, datetime('now'))
        `).run(stepId, workflowId, step.agent, 'running', JSON.stringify(step));

        workflowEvents.emit('event', {
          type: 'agent_start',
          workflowId,
          agentName: agent.config.name,
          data: { task: step.task, stepIndex: remainingSteps.indexOf(step) + 1, totalSteps: remainingSteps.length }
        });

        const result = await agent.execute(context, step.task);

        db.prepare(`
          UPDATE workflow_steps SET status = ?, output = ?, completed_at = datetime('now') WHERE id = ?
        `).run(result.status, JSON.stringify(result.data), stepId);

        db.prepare(`
          INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, output_summary)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(uuidv4(), workflowId, workflow.task_id, 'user-1', agent.config.name,
          'agent_task_completed', result.data?.summary || 'Task completed');

        workflowEvents.emit('event', {
          type: 'agent_complete',
          workflowId,
          agentName: agent.config.name,
          data: {
            summary: result.data?.summary || 'Task completed successfully',
            toolsUsed: result.toolsUsed || [],
            timeTakenMs: result.timeTakenMs,
            output: result.data
          }
        });

        context.previousResults[step.agent] = result.data;
        await delay(400);
      }

      // Complete the workflow
      db.prepare('UPDATE workflows SET status = ? WHERE id = ?').run('completed', workflowId);
      db.prepare('UPDATE tasks SET status = ? WHERE id = ?').run('completed', workflow.task_id);

      db.prepare(`
        INSERT INTO audit_events (id, workflow_id, task_id, user_id, agent_name, action, output_summary)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(uuidv4(), workflowId, workflow.task_id, 'user-1', 'System', 'workflow_completed',
        'Workflow completed after human approval');

      workflowEvents.emit('event', {
        type: 'workflow_complete',
        workflowId,
        data: { status: 'completed', message: 'Workflow completed successfully after approval.' }
      });

    } catch (error) {
      console.error('Error resuming workflow:', error);
      db.prepare('UPDATE workflows SET status = ? WHERE id = ?').run('failed', workflowId);

      workflowEvents.emit('event', {
        type: 'error',
        workflowId,
        data: { error: error instanceof Error ? error.message : 'Unknown error' }
      });
    }
  }
}

export const workflowEngine = new WorkflowEngine();
