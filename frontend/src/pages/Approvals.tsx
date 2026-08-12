import React, { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import './Approvals.css';

interface Approval {
  id: string;
  workflowId: string;
  actionDescription: string;
  requestingAgent: string;
  timestamp: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
}

const Approvals: React.FC = () => {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchApprovals = async () => {
      try {
        const data = await apiClient.getApprovals();
        setApprovals(data);
      } catch (err) {
        console.error('Failed to fetch approvals', err);
        setApprovals([
          { id: '1', workflowId: 'wf-123', actionDescription: 'Send vendor rejection email', requestingAgent: 'Coordinator', timestamp: new Date().toISOString(), riskLevel: 'MEDIUM' },
          { id: '2', workflowId: 'wf-124', actionDescription: 'Publish finalized Q3 report', requestingAgent: 'Writer', timestamp: new Date(Date.now() - 3600000).toISOString(), riskLevel: 'HIGH' }
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchApprovals();
  }, []);

  return (
    <div className="approvals-page">
      <div className="page-header">
        <h2>Pending Approvals</h2>
      </div>

      {loading ? (
        <div className="loading-state">Loading approvals...</div>
      ) : approvals.length === 0 ? (
        <div className="empty-state card">No pending approvals. You're all caught up!</div>
      ) : (
        <div className="approvals-list">
          {approvals.map(approval => (
            <div key={approval.id} className="approval-card card">
              <div className="approval-card-header">
                <div>
                  <h4>{approval.actionDescription}</h4>
                  <span className="workflow-ref">Workflow: {approval.workflowId}</span>
                </div>
                <span className={`badge badge-${approval.riskLevel === 'HIGH' ? 'danger' : approval.riskLevel === 'MEDIUM' ? 'warning' : 'info'}`}>
                  {approval.riskLevel} RISK
                </span>
              </div>
              <div className="approval-meta">
                <span>Requested by: <strong>{approval.requestingAgent}</strong></span>
                <span>{new Date(approval.timestamp).toLocaleString()}</span>
              </div>
              <div className="approval-actions">
                <button className="btn btn-primary">Review Details</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Approvals;
