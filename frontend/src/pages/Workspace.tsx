import React, { useState, useEffect } from 'react';
import TaskInput from '../components/TaskInput';
import ApprovalDialog from '../components/ApprovalDialog';
import { apiClient } from '../api/client';
import { useAppStore } from '../store/app-store';



const Workspace: React.FC = () => {
  const { 
    activeTaskId, setActiveTaskId,
    activeWorkflow, setWorkflowId, addStep, clearWorkflow,
    pendingApproval, setPendingApproval, clearApproval
  } = useAppStore();

  const [isLoading, setIsLoading] = useState(false);
  const [workflowStatus, setWorkflowStatus] = useState<'idle' | 'running' | 'completed' | 'error'>('idle');

  useEffect(() => {
    // If there's an active task but we just loaded the page, we might need to re-fetch its state
    // For now, assume a clean slate if we remount
  }, []);

  const handleTaskSubmit = async (description: string) => {
    setIsLoading(true);
    clearWorkflow();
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
    <div className="grid grid-cols-12 gap-xl max-w-7xl mx-auto pt-md">
      <div className="col-span-12">
        <TaskInput onSubmit={handleTaskSubmit} isLoading={isLoading || workflowStatus === 'running'} />
      </div>

      {activeTaskId && (
        <>
          {/* Orchestration Graph Container */}
          <div className="col-span-12 lg:col-span-8 flex flex-col gap-md">
            <div className="flex justify-between items-end mb-sm border-b border-outline-variant pb-sm">
              <div>
                <h2 className="font-headline-lg text-headline-lg text-on-surface">Execution Orchestration</h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-xs">Policy Analysis & Compliance Review Protocol</p>
              </div>
              <div className="flex gap-sm">
                <button className="border border-outline text-on-surface px-sm py-xs rounded-DEFAULT font-label-md text-label-md hover:bg-surface-container-low transition-colors disabled:opacity-50" disabled={workflowStatus !== 'running'}>Pause</button>
                <button className="bg-primary text-on-primary px-sm py-xs rounded-DEFAULT font-label-md text-label-md hover:bg-primary/90 transition-colors disabled:opacity-50" disabled={workflowStatus !== 'running'}>Terminate</button>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-lg relative overflow-x-auto min-h-[400px] flex items-center">
              <div className="flex items-center min-w-max mx-auto py-xl">
                {/* Always show a Request node */}
                <div className="flex flex-col items-center relative z-10 w-24">
                  <div className="w-10 h-10 rounded-full bg-surface-container-highest border border-outline-variant flex items-center justify-center mb-sm text-on-surface">
                    <span className="material-symbols-outlined text-[20px]">check</span>
                  </div>
                  <span className="font-label-sm text-label-sm text-on-surface uppercase tracking-wider text-center">Request</span>
                  <span className="font-label-sm text-label-sm text-outline mt-1 text-center">00:00:01</span>
                </div>
                
                {activeWorkflow.steps.length > 0 && <div className="w-16 h-[2px] bg-outline-variant -mx-4 z-0"></div>}

                {activeWorkflow.steps.map((step, idx) => {
                  const isCompleted = step.status === 'completed';
                  const isActive = step.status === 'active';
                  const isError = step.status === 'error';
                  const isWaiting = step.status === 'waiting';

                  return (
                    <React.Fragment key={step.id || idx}>
                      <div className={`flex flex-col items-center relative z-10 ${isActive ? 'w-32' : 'w-24'}`}>
                        {isActive && (
                          <div className="absolute -top-10 bg-primary/10 text-primary px-xs py-1 rounded font-label-sm text-label-sm border border-primary/20 whitespace-nowrap">PROCESSING</div>
                        )}
                        
                        {isCompleted && (
                          <div className="w-10 h-10 rounded-full bg-surface-container-highest border border-outline-variant flex items-center justify-center mb-sm text-on-surface">
                            <span className="material-symbols-outlined text-[20px]">check</span>
                          </div>
                        )}
                        
                        {isActive && (
                          <div className="w-12 h-12 rounded-full bg-primary-container border-2 border-primary animate-pulse flex items-center justify-center mb-sm text-on-primary-container">
                            <span className="material-symbols-outlined text-[24px]">gavel</span>
                          </div>
                        )}

                        {isError && (
                          <div className="w-10 h-10 rounded-full bg-error-container border border-error flex items-center justify-center mb-sm text-on-error-container">
                            <span className="material-symbols-outlined text-[20px]">error</span>
                          </div>
                        )}

                        {isWaiting && (
                          <div className="w-10 h-10 rounded-full bg-surface-container-low border border-outline-variant flex items-center justify-center mb-sm text-outline">
                            <span className="material-symbols-outlined text-[20px]">hourglass_empty</span>
                          </div>
                        )}

                        <span className={`font-label-sm text-label-sm ${isActive ? 'text-primary font-bold' : isError ? 'text-error font-bold' : 'text-on-surface'} uppercase tracking-wider text-center`}>
                          {step.agentName}
                        </span>
                        
                        {isActive && <span className="font-label-sm text-label-sm text-primary mt-1 text-center">Active</span>}
                        {isCompleted && <span className="font-label-sm text-label-sm text-outline mt-1 text-center">{(step.timeTakenMs ? step.timeTakenMs / 1000 : 0.0).toFixed(1)}s</span>}
                        {isError && <span className="font-label-sm text-label-sm text-error mt-1 text-center">Failed</span>}
                      </div>

                      {idx < activeWorkflow.steps.length - 1 && (
                         <div className={`w-16 h-[2px] -mx-4 z-0 ${step.status === 'completed' && activeWorkflow.steps[idx + 1].status === 'completed' ? 'bg-outline-variant' : step.status === 'completed' && activeWorkflow.steps[idx + 1].status === 'active' ? 'bg-primary/40' : 'border-t-2 border-dashed border-outline-variant'}`}></div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Side Panel: Agent Reasoning */}
          <div className="col-span-12 lg:col-span-4 flex flex-col h-[calc(100vh-140px)] sticky top-24 bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm">
            <div className="bg-surface-container-low border-b border-outline-variant p-sm flex items-center gap-sm">
              <span className="material-symbols-outlined text-primary text-[20px]">memory</span>
              <h3 className="font-label-md text-label-md uppercase tracking-wider font-bold text-on-surface">Agent Reasoning Log</h3>
            </div>
            
            <div className="flex-1 p-sm overflow-y-auto flex flex-col gap-sm bg-surface-container-lowest">
              <div className="text-xs text-outline font-label-sm text-center my-2">Execution Context Initiated</div>
              
              {activeWorkflow.steps.map((step, idx) => {
                const isActive = step.status === 'active';
                const isError = step.status === 'error';

                if (isActive) {
                  return (
                    <div key={step.id || idx} className="bg-primary/5 border border-primary/20 rounded p-sm relative shadow-sm transition-all">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                        <span className="font-label-sm text-label-sm text-primary font-bold">{step.agentName.charAt(0).toUpperCase() + step.agentName.slice(1)} Agent</span>
                        <span className="font-label-sm text-label-sm text-primary ml-auto">Active</span>
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface-variant mb-xs">{step.activity}</p>
                      
                      {step.streamedOutput && (
                         <div className="mt-2 font-label-sm text-label-sm text-on-surface-variant whitespace-pre-wrap truncate line-clamp-3 opacity-80">
                           {step.streamedOutput}
                         </div>
                      )}
                    </div>
                  );
                }
                
                if (isError) {
                  return (
                    <div key={step.id || idx} className="bg-error-container border border-error/50 rounded p-sm relative shadow-sm">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-2 h-2 rounded-full bg-error"></span>
                        <span className="font-label-sm text-label-sm text-error font-bold">{step.agentName.charAt(0).toUpperCase() + step.agentName.slice(1)} Agent</span>
                        <span className="font-label-sm text-label-sm text-error ml-auto">Failed</span>
                      </div>
                      <p className="font-body-sm text-body-sm text-on-error-container">{step.activity}</p>
                    </div>
                  );
                }

                // Completed step
                return (
                  <div key={step.id || idx} className="bg-surface-container-lowest border border-outline-variant rounded p-sm relative shadow-sm hover:border-outline-variant/80 transition-colors">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-2 h-2 rounded-full bg-secondary"></span>
                      <span className="font-label-sm text-label-sm text-on-surface font-bold">{step.agentName.charAt(0).toUpperCase() + step.agentName.slice(1)} Agent</span>
                      <span className="font-label-sm text-label-sm text-outline ml-auto">{(step.timeTakenMs ? step.timeTakenMs / 1000 : 0).toFixed(1)}s</span>
                    </div>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mb-sm">{step.activity}</p>
                    
                    {/* Render actual output here only for Assistant or final Document agents */}
                    {(step.output || step.streamedOutput) && (step.agentName.toLowerCase() === 'assistant' || step.agentName.toLowerCase() === 'document' || step.agentName.toLowerCase() === 'execution') && (
                      <div className="mt-2 p-sm bg-surface-container border border-outline-variant rounded font-body-sm text-body-sm text-on-surface whitespace-pre-wrap overflow-x-auto max-h-[300px] overflow-y-auto">
                        {typeof step.output === 'object' && step.output !== null
                          ? (step.output.content || step.output.summary || JSON.stringify(step.output, null, 2))
                          : (step.output || step.streamedOutput)}
                      </div>
                    )}

                    {step.toolsUsed && step.toolsUsed.length > 0 && (
                      <div className="mt-2 bg-surface-container-low p-2 rounded border border-outline-variant/50 font-label-sm text-label-sm text-on-surface-variant truncate flex gap-2">
                        <span className="material-symbols-outlined text-[14px]">build</span>
                        {step.toolsUsed.join(', ')}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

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
