import React, { useState, useEffect } from 'react';
import TaskInput from '../components/TaskInput';
import AgentCard from '../components/AgentCard';
import ApprovalDialog from '../components/ApprovalDialog';
import { apiClient } from '../api/client';
import { useAppStore } from '../store/app-store';


interface AuditEvent {
  id: string;
  timestamp: string;
  type: string;
  description: string;
}

const Workspace: React.FC = () => {
  const { 
    activeTaskId, setActiveTaskId,
    activeWorkflow, setWorkflowId, addStep, clearWorkflow,
    pendingApproval, setPendingApproval, clearApproval
  } = useAppStore();

  const [isLoading, setIsLoading] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditEvent[]>([]);
  const [workflowStatus, setWorkflowStatus] = useState<'idle' | 'running' | 'completed' | 'error'>('idle');

  useEffect(() => {
    // If there's an active task but we just loaded the page, we might need to re-fetch its state
    // For now, assume a clean slate if we remount
  }, []);

  const handleTaskSubmit = async (description: string) => {
    setIsLoading(true);
    clearWorkflow();
    setAuditLogs([]);
    setWorkflowStatus('idle');

    try {
      const res = await apiClient.submitTask(description);
      setActiveTaskId(res.task.id);
      setWorkflowStatus('running');
      
      // Start SSE stream
      apiClient.streamTask(res.task.id, (event) => {
        handleStreamEvent(event);
      });
      
    } catch (error) {
      console.error('Failed to submit task:', error);
      setWorkflowStatus('error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStreamEvent = (event: any) => {
    // Add to audit logs
    const newAudit = {
      id: Date.now().toString() + Math.random(),
      timestamp: new Date().toISOString(),
      type: event.type,
      description: getEventDescription(event)
    };
    setAuditLogs(prev => [...prev, newAudit]);

    switch (event.type) {
      case 'workflow_start':
        setWorkflowId(event.workflowId);
        break;
      
      case 'agent_start':
        addStep({
          id: event.workflowId + '-' + event.data.stepIndex,
          agentName: event.agentName,
          status: 'active',
          activity: `Starting task...`,
          streamedOutput: ''
        });
        break;
      
      case 'agent_stream':
        useAppStore.setState(state => {
          const steps = [...state.activeWorkflow.steps];
          const stepIndex = steps.map(s => s.agentName).lastIndexOf(event.agentName);
          if (stepIndex >= 0) {
            steps[stepIndex] = { 
              ...steps[stepIndex], 
              streamedOutput: (steps[stepIndex].streamedOutput || '') + event.data.chunk 
            };
          }
          return { activeWorkflow: { ...state.activeWorkflow, steps } };
        });
        break;

      case 'agent_complete':
        // Find the active step for this agent
        // A bit hacky, but we assume the last step for this agent is the active one
        updateStepByAgent(event.agentName, {
          status: 'completed',
          activity: event.data.summary || 'Task completed successfully.',
          output: event.data.output,
          timeTakenMs: event.data.timeTakenMs,
          toolsUsed: event.data.toolsUsed
        });
        break;
      
      case 'approval_required':
        setPendingApproval(event.data);
        break;
      
      case 'workflow_complete':
        setWorkflowStatus(event.data?.status === 'failed' ? 'error' : 'completed');
        break;

      case 'error':
        setWorkflowStatus('error');
        // Add a visible error step to the UI
        addStep({
          id: event.workflowId + '-error',
          agentName: 'System Error',
          status: 'error',
          activity: event.data?.error || 'An unknown error occurred.',
          output: { error: event.data?.error }
        });
        break;
    }
  };

  const updateStepByAgent = (agentName: string, updates: any) => {
    // Need to use the store's update, but we don't have the id here directly
    // Let's rely on a small trick or just use the global state
    useAppStore.setState(state => {
      const steps = [...state.activeWorkflow.steps];
      const stepIndex = steps.map(s => s.agentName).lastIndexOf(agentName);
      if (stepIndex >= 0) {
        steps[stepIndex] = { ...steps[stepIndex], ...updates };
      }
      return { activeWorkflow: { ...state.activeWorkflow, steps } };
    });
  };

  const getEventDescription = (event: any) => {
    switch (event.type) {
      case 'workflow_start': return 'Workflow execution started';
      case 'agent_start': return `${event.agentName} agent started working`;
      case 'agent_complete': return `${event.agentName} agent finished task`;
      case 'approval_required': return 'Human approval requested';
      case 'workflow_complete': return 'Workflow execution completed';
      default: return `Unknown event: ${event.type}`;
    }
  };

  const handleApprove = async (comment: string) => {
    if (!pendingApproval) return;
    try {
      await apiClient.submitApproval(pendingApproval.approvalId, 'approved', comment);
      clearApproval();
      // the SSE stream should continue automatically
    } catch (error) {
      console.error('Failed to submit approval:', error);
    }
  };

  const handleReject = async (comment: string) => {
    if (!pendingApproval) return;
    try {
      await apiClient.submitApproval(pendingApproval.approvalId, 'rejected', comment);
      clearApproval();
    } catch (error) {
      console.error('Failed to submit rejection:', error);
    }
  };

  const handleModify = async (comment: string) => {
    if (!pendingApproval) return;
    try {
      await apiClient.submitApproval(pendingApproval.approvalId, 'modify', comment);
      clearApproval();
    } catch (error) {
      console.error('Failed to request modification:', error);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-xl max-w-7xl mx-auto pt-md">
      <div className="lg:col-span-2 flex flex-col gap-lg">
        <section>
          <TaskInput onSubmit={handleTaskSubmit} isLoading={isLoading || workflowStatus === 'running'} />
        </section>

        {activeTaskId && (
          <section className="flex flex-col gap-md">
            <div className="flex justify-between items-center border-b border-outline-variant pb-xs">
              <h3 className="font-headline-sm text-headline-sm text-on-surface">Workflow Execution</h3>
              {workflowStatus === 'running' && <span className="font-label-sm text-label-sm px-2 py-1 bg-surface-variant text-on-surface-variant rounded uppercase font-bold tracking-wider animate-pulse flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-primary inline-block"></span> Running</span>}
              {workflowStatus === 'completed' && <span className="font-label-sm text-label-sm px-2 py-1 bg-primary text-on-primary rounded uppercase font-bold tracking-wider flex items-center gap-1"><span className="material-symbols-outlined text-[14px]">check_circle</span> Completed</span>}
              {workflowStatus === 'error' && <span className="font-label-sm text-label-sm px-2 py-1 bg-error text-on-error rounded uppercase font-bold tracking-wider flex items-center gap-1"><span className="material-symbols-outlined text-[14px]">error</span> Failed</span>}
            </div>
            
            <div className="flex flex-col gap-md">
              {activeWorkflow.steps.map((step, idx) => (
                <AgentCard 
                  key={step.id || idx}
                  agentName={step.agentName}
                  status={step.status}
                  activity={step.activity}
                  timeTakenMs={step.timeTakenMs}
                  toolsUsed={step.toolsUsed}
                  output={step.output}
                />
              ))}
              
              {workflowStatus === 'running' && !pendingApproval && activeWorkflow.steps.length > 0 && activeWorkflow.steps[activeWorkflow.steps.length - 1].status === 'completed' && (
                <div className="flex items-center gap-sm p-md text-on-surface-variant font-body-sm bg-surface-container-low rounded border border-outline-variant/50 border-dashed">
                  <span className="animate-spin material-symbols-outlined text-[18px]">progress_activity</span>
                  <span>Waiting for next agent...</span>
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      <div className="lg:col-span-1">
        <div className="bg-surface-container-lowest border border-outline-variant rounded p-lg flex flex-col h-[calc(100vh-120px)] sticky top-24 shadow-sm">
          <h3 className="font-headline-sm text-headline-sm text-on-surface mb-md border-b border-outline-variant pb-xs flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-primary">history</span> Live Audit Trail
          </h3>
          {auditLogs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center opacity-70">
              <span className="material-symbols-outlined text-[48px] text-outline mb-sm">receipt_long</span>
              <p className="font-body-md text-body-md text-on-surface-variant">No activity yet. Submit a task to begin.</p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto pr-sm flex flex-col gap-md relative">
              <div className="absolute left-3 top-2 bottom-2 w-px bg-outline-variant"></div>
              {auditLogs.map((log) => (
                <div key={log.id} className="relative pl-8">
                  <div className={`absolute left-0 w-6 h-6 rounded-full border-2 border-surface-container-lowest flex items-center justify-center z-10 ${log.type === 'error' ? 'bg-error' : 'bg-primary'}`}>
                    <span className="material-symbols-outlined text-[12px] text-on-primary">
                      {log.type === 'workflow_start' || log.type === 'workflow_complete' ? 'flag' : log.type === 'error' ? 'close' : 'check'}
                    </span>
                  </div>
                  <div className="bg-surface-container-low p-sm rounded border border-outline-variant/50 flex flex-col gap-xs">
                    <span className="font-label-sm text-label-sm text-on-surface-variant/80">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    <p className="font-body-sm text-body-sm text-on-surface">{log.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {pendingApproval && (
        <ApprovalDialog 
          approvalData={pendingApproval}
          onApprove={handleApprove}
          onReject={handleReject}
          onModify={handleModify}
        />
      )}
    </div>
  );
};

export default Workspace;
