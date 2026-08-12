import React, { useState } from 'react';


interface ApprovalDialogProps {
  approvalData: {
    approvalId: string;
    actionDescription: string;
    reason: string;
    proposedDocument?: string;
    reviewResult?: any;
    sourcesUsed?: string[];
    riskLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
  };
  onApprove: (comment: string) => void;
  onReject: (comment: string) => void;
  onModify: (comment: string) => void;
}

const ApprovalDialog: React.FC<ApprovalDialogProps> = ({ approvalData, onApprove, onReject, onModify }) => {
  const [comment, setComment] = useState('');

  // Handle escape key to close could be added, but here we enforce action
  
  return (
    <div className="modal-overlay">
      <div className="bg-surface-container-lowest border border-outline-variant rounded p-md flex flex-col gap-sm shadow-sm hover:shadow-md transition-shadow">
        <div className="dialog-header">
          <div className="header-title">
            <span className="lock-icon"></span>
            <h3 className="font-headline-md text-headline-md text-on-surface mb-xs">Human Approval Required</h3>
          </div>
          {approvalData.riskLevel && (
            <span className={`badge badge-${approvalData.riskLevel === 'HIGH' ? 'danger' : approvalData.riskLevel === 'MEDIUM' ? 'warning' : 'info'}`}>
              {approvalData.riskLevel} RISK
            </span>
          )}
        </div>

        <div className="dialog-content">
          <section className="info-section">
            <h5 className="section-title">Proposed Action</h5>
            <p className="action-desc">{approvalData.actionDescription}</p>
          </section>

          <section className="info-section">
            <h5 className="section-title">Reasoning</h5>
            <p className="reason-desc">{approvalData.reason}</p>
          </section>

          {approvalData.proposedDocument && (
            <section className="info-section doc-preview-section">
              <h5 className="section-title">Draft Document Preview</h5>
              <div className="doc-preview">
                <pre>{approvalData.proposedDocument}</pre>
              </div>
            </section>
          )}

          {approvalData.sourcesUsed && approvalData.sourcesUsed.length > 0 && (
            <section className="info-section">
              <h5 className="section-title">Sources Consulted</h5>
              <ul className="sources-list">
                {approvalData.sourcesUsed.map((source, idx) => (
                  <li key={idx}>{source}</li>
                ))}
              </ul>
            </section>
          )}

          {approvalData.reviewResult && (
            <section className="info-section">
              <h5 className="section-title">Review Summary</h5>
              <div className="review-box">
                <pre>{JSON.stringify(approvalData.reviewResult, null, 2)}</pre>
              </div>
            </section>
          )}

          <section className="comment-section">
            <label className="section-title">Comments (Optional)</label>
            <textarea
              className="w-full bg-surface-container-low border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary min-h-[100px]"
              placeholder="Add instructions for modifications or reasoning for rejection..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
            />
          </section>
        </div>

        <div className="dialog-footer">
          <button className="bg-transparent text-on-surface-variant border border-outline-variant font-label-md text-label-md px-md py-xs rounded hover:bg-surface-variant hover:text-on-surface transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1" onClick={() => onModify(comment)}>
            ✎ Request Modifications
          </button>
          <div className="action-buttons">
            <button className="btn btn-danger" onClick={() => onReject(comment)}>
              ✗ Reject
            </button>
            <button className="btn btn-success" onClick={() => onApprove(comment)}>
              ✓ Approve
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApprovalDialog;
