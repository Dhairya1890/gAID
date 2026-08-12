import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';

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
  
  return (
    <div className="fixed inset-0 bg-surface-dim/80 backdrop-blur-sm z-50 flex items-center justify-center p-lg overflow-y-auto">
      <div className="bg-background border border-outline-variant rounded-xl shadow-lg flex flex-col max-w-7xl w-full my-auto overflow-hidden">
        
        {/* High Prominence Banner */}
        <div className="bg-error-container border-b border-error/20 p-md flex items-start gap-4">
          <span className="material-symbols-outlined text-error mt-0.5">warning</span>
          <div>
            <h2 className="font-headline-md text-headline-md font-semibold text-on-error-container">Human Approval Required</h2>
            <p className="font-body-md text-body-md text-on-error-container/80 mt-1">This workflow step requires manual authorization before execution can proceed.</p>
          </div>
          <div className="ml-auto text-right font-label-sm text-label-sm text-on-error-container/60 mt-1">
            Req ID: <code className="bg-error/10 px-1 py-0.5 rounded">{approvalData.approvalId || 'PRQ-PENDING'}</code>
          </div>
        </div>

        <div className="p-lg grid grid-cols-1 lg:grid-cols-12 gap-xl max-h-[70vh] overflow-y-auto">
          {/* Left Column: Context & Metadata */}
          <div className="lg:col-span-4 flex flex-col gap-lg">
            
            {/* Proposed Action Card */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded overflow-hidden shadow-sm">
              <div className="bg-surface-container-low border-b border-outline-variant px-sm py-3">
                <h3 className="font-label-md text-label-md font-semibold text-on-surface uppercase tracking-wider">Proposed Action</h3>
              </div>
              <div className="p-md">
                <p className="font-body-lg text-body-lg font-medium text-on-surface mb-2">{approvalData.actionDescription}</p>
                <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">{approvalData.reason}</p>
                
                {approvalData.riskLevel && (
                  <div className={`inline-flex items-center gap-1 px-2 py-1 rounded font-label-sm text-label-sm border ${approvalData.riskLevel === 'HIGH' ? 'bg-error-container text-on-error-container border-error/50' : approvalData.riskLevel === 'MEDIUM' ? 'bg-[#FFD54F]/20 text-[#8D6E00] border-[#FFD54F]/50' : 'bg-primary-container text-on-primary-container border-primary/50'}`}>
                    <span className="material-symbols-outlined text-[14px]">shield</span>
                    {approvalData.riskLevel} RISK
                  </div>
                )}
              </div>
            </div>

            {/* AI Agents Chain of Custody / Sources */}
            {(approvalData.sourcesUsed?.length || approvalData.reviewResult) && (
              <div className="bg-surface-container-lowest border border-outline-variant rounded overflow-hidden shadow-sm">
                <div className="bg-surface-container-low border-b border-outline-variant px-sm py-3">
                  <h3 className="font-label-md text-label-md font-semibold text-on-surface uppercase tracking-wider">Why & How</h3>
                </div>
                <div className="p-md">
                  {approvalData.sourcesUsed && approvalData.sourcesUsed.length > 0 && (
                    <div className="mb-4">
                      <p className="font-label-sm text-label-sm text-on-surface-variant mb-2">SOURCES CONSULTED</p>
                      <ul className="space-y-2">
                        {approvalData.sourcesUsed.map((source, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="material-symbols-outlined text-[16px] text-primary mt-0.5">link</span>
                            <span className="font-body-sm text-body-sm text-on-surface truncate">{source}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {approvalData.reviewResult && (
                    <div>
                       <p className="font-label-sm text-label-sm text-on-surface-variant mb-2">REVIEW SUMMARY</p>
                       <div className="bg-surface-container-low border border-outline-variant/50 p-2 rounded font-label-sm text-label-sm text-on-surface whitespace-pre-wrap">
                         {typeof approvalData.reviewResult === 'object' ? JSON.stringify(approvalData.reviewResult, null, 2) : approvalData.reviewResult}
                       </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Document Preview & Comments */}
          <div className="lg:col-span-8 flex flex-col gap-lg">
            
            {/* Document Preview Area */}
            {approvalData.proposedDocument && (
              <div className="flex-1 bg-surface-container-lowest border border-outline-variant rounded overflow-hidden flex flex-col min-h-[300px] shadow-sm">
                <div className="bg-surface-container-low border-b border-outline-variant px-sm py-2 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-on-surface-variant">
                    <span className="material-symbols-outlined text-[20px]">description</span>
                    <span className="font-label-sm text-label-sm">Draft_Document_Preview.txt</span>
                  </div>
                </div>
                <div className="flex-1 bg-surface-dim overflow-y-auto p-md flex justify-center">
                  <div className="bg-surface-container-lowest w-full shadow-sm border border-outline-variant p-md">
                    <div className="markdown-body">
                      <ReactMarkdown>{approvalData.proposedDocument}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Comment Section */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded p-md shadow-sm">
              <label className="font-label-md text-label-md font-semibold text-on-surface mb-2 block">Comments (Optional)</label>
              <textarea
                className="w-full bg-surface-container-low border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary min-h-[100px] resize-y"
                placeholder="Add instructions for modifications or reasoning for rejection..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Actions Bar */}
        <div className="bg-surface-container-lowest border-t border-outline-variant p-lg flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex gap-4 w-full sm:w-auto">
            <button className="flex-1 sm:flex-none px-6 py-2 border border-secondary text-on-surface font-label-md text-label-md rounded hover:bg-error-container hover:text-on-error-container hover:border-error transition-colors flex items-center justify-center gap-2" onClick={() => onReject(comment)}>
              <span className="material-symbols-outlined text-[18px]">close</span> Reject
            </button>
            <button className="flex-1 sm:flex-none px-6 py-2 border border-secondary text-on-surface font-label-md text-label-md rounded hover:bg-surface-variant transition-colors flex items-center justify-center gap-2" onClick={() => onModify(comment)}>
              <span className="material-symbols-outlined text-[18px]">edit</span> Modify
            </button>
          </div>
          <button className="w-full sm:w-auto px-8 py-2 bg-primary text-on-primary font-label-md text-label-md rounded hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 shadow-sm" onClick={() => onApprove(comment)}>
            <span className="material-symbols-outlined text-[18px]">done_all</span> Approve & Execute
          </button>
        </div>
      </div>
    </div>
  );
};

export default ApprovalDialog;
