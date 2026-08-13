import React, { useState } from 'react';
import { useAppStore } from '../store/app-store';

interface TemplateStep {
  id: string;
  agent: string;
  provider: string;
  task: string;
}

const AVAILABLE_AGENTS = [
  { id: 'research', label: 'Research Agent' },
  { id: 'policy', label: 'Policy Agent' },
  { id: 'document', label: 'Document Agent' },
  { id: 'review', label: 'Review Agent' },
  { id: 'approval', label: 'Human Approval' },
  { id: 'execution', label: 'Execution Agent' },
];

const AVAILABLE_PROVIDERS = [
  { id: 'system', label: 'Inherit from System Settings' },
  { id: 'google', label: 'Cloud (Google Gemini)' },
  { id: 'ollama', label: 'Local (Ollama)' },
  { id: 'anthropic', label: 'Cloud (Anthropic)' },
  { id: 'openai', label: 'Cloud (OpenAI)' },
];

const Workflows: React.FC = () => {
  const { user } = useAppStore();
  const [templates, setTemplates] = useState<any[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  
  const isAdmin = user?.role === 'Admin' || user?.role === 'Senior Officer' || user?.id === 'user-1';

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-full pt-20">
        <h2 className="text-headline-lg font-headline-lg text-on-surface">Access Denied</h2>
        <p className="text-body-md text-on-surface-variant mt-sm">You do not have permission to view or manage workflow templates.</p>
      </div>
    );
  }
  
  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [steps, setSteps] = useState<TemplateStep[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const generateId = () => Math.random().toString(36).substr(2, 9);

  const addStep = () => {
    setSteps([...steps, { id: generateId(), agent: 'research', provider: 'system', task: '' }]);
  };

  const removeStep = (id: string) => {
    setSteps(steps.filter(step => step.id !== id));
  };

  const updateStep = (id: string, field: keyof TemplateStep, value: string) => {
    setSteps(steps.map(step => step.id === id ? { ...step, [field]: value } : step));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = 'Template name is required';
    if (steps.length === 0) newErrors.steps = 'At least one agent step is required';
    
    steps.forEach((step) => {
      if (!step.task.trim()) {
        newErrors[`step-${step.id}`] = 'Task description is required';
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    
    const newTemplate = {
      id: generateId(),
      name,
      description,
      agents: steps.map(s => s.agent),
      steps,
      time: 'TBD'
    };
    
    setTemplates([...templates, newTemplate]);
    setIsCreating(false);
    setName('');
    setDescription('');
    setSteps([]);
    setErrors({});
  };

  const handleCancel = () => {
    setIsCreating(false);
    setErrors({});
  };

  if (isCreating) {
    return (
      <div className="flex flex-col gap-xl max-w-4xl mx-auto pt-md pb-xl">
        <div className="flex justify-between items-center border-b border-outline-variant pb-sm">
          <h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Create Workflow Template</h2>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded p-lg flex flex-col gap-lg shadow-sm">
          <div className="flex flex-col gap-md">
            <div className="flex flex-col gap-xs">
              <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Template Name</label>
              <input
                type="text"
                className={`w-full max-w-md bg-surface-container-low border rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary ${errors.name ? 'border-l-2 border-l-error border-y-outline-variant border-r-outline-variant' : 'border-outline-variant'}`}
                placeholder="e.g. Standard Procurement Review"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              {errors.name && <span className="font-label-sm text-error">{errors.name}</span>}
            </div>

            <div className="flex flex-col gap-xs">
              <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Description (Optional)</label>
              <textarea
                className="w-full bg-surface-container-low border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary resize-y min-h-[80px]"
                placeholder="Describe what this workflow accomplishes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="border-t border-outline-variant pt-lg">
            <div className="flex justify-between items-center mb-md">
              <h3 className="font-headline-md text-headline-md text-on-surface">Agent Sequence</h3>
              <button 
                className="bg-surface text-primary border border-outline-variant font-label-md px-md py-xs rounded hover:bg-surface-variant transition-colors inline-flex items-center gap-1 cursor-pointer"
                onClick={addStep}
              >
                <span className="material-symbols-outlined text-[18px]">add</span> Add Agent
              </button>
            </div>
            
            {errors.steps && <div className="font-body-sm text-error mb-md">{errors.steps}</div>}

            <div className="flex flex-col gap-md">
              {steps.map((step, index) => (
                <div key={step.id} className="bg-surface-container p-md rounded border border-outline-variant flex flex-col gap-md relative">
                  <div className="absolute top-md right-md">
                    <button 
                      onClick={() => removeStep(step.id)}
                      className="text-on-surface-variant hover:text-error transition-colors cursor-pointer"
                      title="Remove Step"
                    >
                      <span className="material-symbols-outlined">delete</span>
                    </button>
                  </div>
                  
                  <div className="flex items-center gap-2 mb-xs">
                    <div className="bg-primary text-on-primary rounded-full w-6 h-6 flex items-center justify-center font-label-sm">{index + 1}</div>
                    <h4 className="font-label-md text-on-surface">Step Configuration</h4>
                  </div>

                  <div className="grid grid-cols-2 gap-md pr-xl">
                    <div className="flex flex-col gap-xs">
                      <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Agent Role</label>
                      <select 
                        className="w-full bg-surface-container-lowest border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                        value={step.agent}
                        onChange={(e) => updateStep(step.id, 'agent', e.target.value)}
                      >
                        {AVAILABLE_AGENTS.map(a => (
                          <option key={a.id} value={a.id}>{a.label}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="flex flex-col gap-xs">
                      <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">AI Provider</label>
                      <select 
                        className="w-full bg-surface-container-lowest border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                        value={step.provider}
                        onChange={(e) => updateStep(step.id, 'provider', e.target.value)}
                        disabled={step.agent === 'approval'}
                      >
                        {AVAILABLE_PROVIDERS.map(p => (
                          <option key={p.id} value={p.id}>{p.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-xs pr-xl">
                    <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Task Instructions</label>
                    <textarea
                      className={`w-full bg-surface-container-lowest border rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary resize-y min-h-[60px] ${errors[`step-${step.id}`] ? 'border-l-2 border-l-error border-y-outline-variant border-r-outline-variant' : 'border-outline-variant'}`}
                      placeholder="e.g. Research internal policies regarding software procurement..."
                      value={step.task}
                      onChange={(e) => updateStep(step.id, 'task', e.target.value)}
                    />
                    {errors[`step-${step.id}`] && <span className="font-label-sm text-error">{errors[`step-${step.id}`]}</span>}
                  </div>
                </div>
              ))}
              
              {steps.length === 0 && (
                <div className="text-center p-xl border border-dashed border-outline-variant rounded text-on-surface-variant font-body-sm">
                  No agents added yet. Click "Add Agent" to start building your workflow.
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-md pt-lg border-t border-outline-variant">
            <button 
              className="bg-primary text-on-primary font-label-md px-lg py-sm rounded hover:bg-primary-container hover:text-on-primary-container transition-colors cursor-pointer border-none"
              onClick={handleSave}
            >
              Save Template
            </button>
            <button 
              className="bg-transparent border border-outline-variant text-on-surface font-label-md px-lg py-sm rounded hover:bg-surface-variant transition-colors cursor-pointer"
              onClick={handleCancel}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-xl max-w-4xl mx-auto pt-md pb-xl">
      <div className="flex justify-between items-center mb-lg border-b border-outline-variant pb-sm">
        <h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Workflow Templates</h2>
        <button 
          className="bg-primary text-on-primary font-label-md px-md py-xs rounded hover:bg-primary-container hover:text-on-primary-container transition-colors cursor-pointer border-none inline-flex items-center justify-center gap-1" 
          onClick={() => setIsCreating(true)}
        >
          + Create Template
        </button>
      </div>

      <div className="grid grid-cols-1 gap-md">
        {templates.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded p-xl flex flex-col items-center justify-center gap-sm text-center">
            <span className="material-symbols-outlined text-outline text-[48px] mb-xs">account_tree</span>
            <h3 className="font-headline-md text-on-surface">No templates found</h3>
            <p className="font-body-sm text-on-surface-variant max-w-md">Create your first preconfigured workflow template to automate repetitive multi-agent tasks.</p>
          </div>
        ) : (
          templates.map(template => (
            <div key={template.id} className="bg-surface-container-lowest border border-outline-variant rounded p-md flex flex-col gap-sm shadow-sm hover:border-primary transition-colors">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-headline-md text-headline-md text-on-surface mb-xs">{template.name}</h3>
                  <p className="font-body-md text-body-md text-on-surface-variant mb-sm">{template.description}</p>
                </div>
                <button className="bg-transparent text-primary border border-primary font-label-md px-md py-xs rounded hover:bg-primary-fixed hover:text-on-primary-fixed transition-colors cursor-pointer">
                  Use Template
                </button>
              </div>
              
              <div className="flex items-center gap-md border-t border-outline-variant pt-sm mt-xs">
                <div className="flex items-center gap-2">
                  <span className="font-label-sm text-on-surface-variant uppercase tracking-wider">Agents:</span>
                  <div className="flex gap-1 flex-wrap">
                    {template.agents.map((a: string, i: number) => (
                      <span key={i} className="bg-surface-container-high text-on-surface font-label-sm px-2 py-0.5 rounded border border-outline-variant capitalize">{a}</span>
                    ))}
                  </div>
                </div>
                <div className="ml-auto flex items-center gap-1 text-on-surface-variant">
                  <span className="material-symbols-outlined text-[16px]">schedule</span>
                  <span className="font-label-sm">{template.time}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Workflows;
