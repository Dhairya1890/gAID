import React from 'react';


const Workflows: React.FC = () => {
  const templates: any[] = [];

  return (
    <div className="workflows-page">
      <div className="flex justify-between items-center mb-lg border-b border-outline-variant pb-sm">
        <h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Workflow Templates</h2>
        <button className="bg-primary text-on-primary font-label-md text-label-md px-md py-xs rounded hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1 border-none" onClick={() => alert('Custom template creation is coming soon!')}>+ Create Template</button>
      </div>

      <div className="workflows-grid">
        {templates.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded p-md flex flex-col gap-sm shadow-sm hover:shadow-md transition-shadow">No custom templates defined yet.</div>
        ) : (
          templates.map(template => (
            <div key={template.id} className="bg-surface-container-lowest border border-outline-variant rounded p-md flex flex-col gap-sm shadow-sm hover:shadow-md transition-shadow">
              <h3 className="font-headline-md text-headline-md text-on-surface mb-xs">{template.name}</h3>
              <p className="font-body-md text-body-md text-on-surface mb-sm">{template.description}</p>
              <div className="template-meta">
                <div className="agents-list">
                  <span className="label">Agents:</span>
                  {template.agents.map((a: string) => <span key={a} className="badge badge-neutral">{a}</span>)}
                </div>
                <span className="est-time">Est: {template.time}</span>
              </div>
              <button className="bg-transparent text-on-surface-variant border border-outline-variant font-label-md text-label-md px-md py-xs rounded hover:bg-surface-variant hover:text-on-surface transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1">Use Template</button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Workflows;
