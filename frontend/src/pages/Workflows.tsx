import React from 'react';
import './Workflows.css';

const Workflows: React.FC = () => {
  const templates = [
    { id: '1', name: 'Document Analysis & Summary', description: 'Extract key points, risks, and action items from long PDF documents.', agents: ['Researcher', 'Writer'], time: '~2 mins' },
    { id: '2', name: 'Procurement Request Processing', description: 'Validate incoming requests against policies, draft response, seek approval.', agents: ['Coordinator', 'Researcher', 'Writer', 'Reviewer'], time: '~5 mins' },
    { id: '3', name: 'Vendor Comparison', description: 'Analyze multiple vendor proposals and generate a comparative matrix.', agents: ['Researcher', 'Reviewer'], time: '~4 mins' },
  ];

  return (
    <div className="workflows-page">
      <div className="page-header">
        <h2>Workflow Templates</h2>
        <button className="btn btn-primary">+ Create Template</button>
      </div>

      <div className="workflows-grid">
        {templates.map(template => (
          <div key={template.id} className="workflow-template-card card">
            <h3>{template.name}</h3>
            <p>{template.description}</p>
            <div className="template-meta">
              <div className="agents-list">
                <span className="label">Agents:</span>
                {template.agents.map(a => <span key={a} className="badge badge-neutral">{a}</span>)}
              </div>
              <span className="est-time">Est: {template.time}</span>
            </div>
            <button className="btn btn-ghost w-full mt-auto">Use Template</button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Workflows;
