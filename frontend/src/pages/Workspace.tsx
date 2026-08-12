import React, { useState, useEffect } from 'react';
import TaskInput from '../components/TaskInput';
import AgentCard from '../components/AgentCard';
import ApprovalDialog from '../components/ApprovalDialog';
import { apiClient } from '../api/client';
import { useAppStore } from '../store/app-store';
import './Workspace.css';

interface AuditEvent {
  id: string;
  timestamp: string;
  type: string;
  description: string;
}

const Workspace: React.FC = () => {
  const { 
    activeTaskId, setActiveTaskId,
    activeWorkflow, setWorkflowId, addStep, updateStep, clearWorkflow,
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
          activity: `Starting task...`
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
        setWorkflowStatus('completed');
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
    <div className="workspace-page">
      <div className="workspace-main">
        <section className="input-section">
          <TaskInput onSubmit={handleTaskSubmit} isLoading={isLoading || workflowStatus === 'running'} />
        </section>

        {activeTaskId && (
          <section className="workflow-section">
            <div className="workflow-header">
              <h3>Workflow Execution</h3>
              {workflowStatus === 'running' && <span className="badge badge-info">Running</span>}
              {workflowStatus === 'completed' && <span className="badge badge-success">Completed</span>}
            </div>
            
            <div className="workflow-steps">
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
                <div className="waiting-indicator">
                  <div className="spinner"></div>
                  <span>Waiting for next step...</span>
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      <div className="workspace-sidebar">
        <div className="audit-timeline-container card">
          <h3 className="timeline-title">Live Audit Trail</h3>
          {auditLogs.length === 0 ? (
            <p className="empty-state">No activity yet. Submit a task to begin.</p>
          ) : (
            <div className="timeline">
              {auditLogs.map((log) => (
                <div key={log.id} className={`timeline-item type-${log.type.replace('_', '-')}`}>
                  <div className="timeline-dot"></div>
                  <div className="timeline-content">
                    <span className="timeline-time">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    <p className="timeline-desc">{log.description}</p>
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
