import React, { useEffect, useState } from 'react';
import { apiClient } from '../api/client';

interface Approval {
  id: string;
  workflow_id: string;
  action_description: string;
  agent_id: string;
  created_at: string;
  status: string;
  reason?: string;
  proposed_changes?: string;
  target_user_id?: string;
  target_department_id?: string;
  target_department_name?: string;
}

const Approvals: React.FC = () => {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

  const fetchApprovals = async () => {
    setLoading(true);
    try {
      const data = await apiClient.getApprovals();
      setApprovals(data.filter((a: Approval) => a.status === 'pending'));
    } catch (err) {
      console.error('Failed to fetch approvals', err);
      setApprovals([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchApprovals(); }, []);

  const handleDecision = async (approval: Approval, decision: 'approved' | 'rejected') => {
    setProcessing(approval.id);
    try {
      await apiClient.submitApproval(approval.id, decision, `${decision} by officer`);
      await fetchApprovals();
    } catch (err) {
      console.error('Failed to submit decision', err);
      alert('Failed to submit decision. Please try again.');
    } finally {
      setProcessing(null);
    }
  };

  return (
    <div className="flex flex-col gap-md">
      <div className="flex justify-between items-center mb-sm">
        <h2 className="font-headline-lg text-headline-lg text-on-surface">Pending Approvals</h2>
        <button 
          className="font-label-md text-label-md px-md py-xs rounded border border-outline text-on-surface hover:bg-surface-variant transition-colors flex items-center gap-1" 
          onClick={fetchApprovals}
        >
          <span className="material-symbols-outlined text-[18px]">refresh</span> Refresh
        </button>
      </div>

      {loading ? (
        <div className="text-on-surface-variant p-md">Loading approvals...</div>
      ) : approvals.length === 0 ? (
        <div className="bg-surface-container-lowest border border-outline-variant p-xl text-center rounded text-on-surface-variant">
          <span className="material-symbols-outlined text-[48px] mb-sm opacity-50 block">done_all</span>
          No pending approvals. You're all caught up!
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-md">
          {approvals.map(approval => (
            <div key={approval.id} className="bg-surface-container-lowest border border-outline-variant rounded p-md flex flex-col gap-sm hover:border-primary transition-colors">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-headline-md text-headline-md text-on-surface">{approval.action_description}</h4>
                    {approval.target_department_name && (
                      <span className="font-label-sm text-label-sm px-2 py-0.5 bg-tertiary-container text-on-tertiary-container rounded-full flex items-center gap-1 border border-tertiary/20">
                        <span className="material-symbols-outlined text-[14px]">escalator</span>
                        Escalated: {approval.target_department_name}
                      </span>
                    )}
                  </div>
                  <span className="font-label-sm text-label-sm text-outline font-mono mt-1 block">Workflow: {approval.workflow_id?.substring(0, 8)}...</span>
                </div>
                <span className="font-label-sm text-label-sm px-2 py-1 bg-error-container text-on-error-container rounded font-bold tracking-wider uppercase">PENDING</span>
              </div>

              {approval.reason && (
                <div className="bg-surface-container-low p-sm rounded border border-outline-variant mt-sm">
                  <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider block mb-1">Reason</span>
                  <p className="font-body-sm text-body-sm text-on-surface">{approval.reason}</p>
                </div>
              )}

              {approval.proposed_changes && (
                <details className="mt-sm group">
                  <summary className="cursor-pointer font-label-md text-label-md text-primary flex items-center gap-1 hover:underline outline-none">
                    <span className="material-symbols-outlined text-[18px] group-open:rotate-90 transition-transform">chevron_right</span>
                    View Proposed Changes
                  </summary>
                  <div className="mt-xs bg-inverse-surface text-inverse-on-surface p-sm rounded font-mono text-xs overflow-x-auto max-h-[200px] overflow-y-auto">
                    <pre className="whitespace-pre-wrap">{approval.proposed_changes}</pre>
                  </div>
                </details>
              )}

              <div className="flex items-center gap-sm mt-sm pt-sm border-t border-outline-variant text-on-surface-variant font-label-sm text-label-sm font-mono">
                <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">smart_toy</span> Agent: {approval.agent_id}</span>
                <span>•</span>
                <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">schedule</span> {approval.created_at ? new Date(approval.created_at).toLocaleString() : '—'}</span>
              </div>

              <div className="flex gap-sm mt-md">
                <button
                  className="bg-primary text-on-primary font-label-md text-label-md px-md py-sm rounded hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 flex items-center justify-center gap-1 flex-1"
                  disabled={processing === approval.id}
                  onClick={() => handleDecision(approval, 'approved')}
                >
                  <span className="material-symbols-outlined text-[18px]">check</span>
                  {processing === approval.id ? 'Processing...' : 'Approve'}
                </button>
                <button
                  className="bg-error text-on-error font-label-md text-label-md px-md py-sm rounded hover:bg-error-container hover:text-on-error-container transition-colors disabled:opacity-50 flex items-center justify-center gap-1 flex-1"
                  disabled={processing === approval.id}
                  onClick={() => handleDecision(approval, 'rejected')}
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Approvals;
