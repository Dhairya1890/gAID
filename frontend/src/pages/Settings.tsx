import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/app-store';
import { apiClient } from '../api/client';

const Settings: React.FC = () => {
  const { user } = useAppStore();
  
  const [config, setConfig] = useState<any>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [configSaved, setConfigSaved] = useState(false);
  const [configError, setConfigError] = useState('');

  // Mock Tool Data for the UI
  const [tools, setTools] = useState([
    { id: 'tool_doc_search_v2', desc: 'Semantic search over unclassified policy documents.', risk: 'LOW', auth: false },
    { id: 'tool_draft_memo', desc: 'Generates inter-departmental memo drafts for review.', risk: 'MEDIUM', auth: false },
    { id: 'tool_update_procurement', desc: 'Modifies active procurement database records.', risk: 'HIGH', auth: true },
  ]);

  const toggleToolAuth = (id: string) => {
    setTools(tools.map(t => t.id === id ? { ...t, auth: !t.auth } : t));
  };

  const fetchConfig = async () => {
    try {
      const configData = await apiClient.getConfig();
      setConfig(configData);
    } catch (err) {
      console.error('Failed to load config', err);
    } finally {
      setLoadingConfig(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleConfigSave = async () => {
    setConfigError('');
    try {
      await apiClient.updateConfig(config);
      setConfigSaved(true);
      setTimeout(() => setConfigSaved(false), 3000);
    } catch (err) {
      setConfigError('Failed to save configuration.');
    }
  };

  if (loadingConfig) {
    return <div className="p-xl text-center font-body-md text-on-surface-variant">Loading Admin Center...</div>;
  }

  return (
    <div className="flex flex-col gap-lg max-w-5xl mx-auto pt-md pb-xl">
      <div className="flex flex-col gap-xs mb-sm">
        <h2 className="font-headline-lg text-headline-lg text-on-surface">Admin Control Center</h2>
        <p className="font-body-md text-body-md text-on-surface-variant max-w-3xl">
          Configure global intelligence parameters, manage autonomous tool permissions, and define structural access controls for the platform.
        </p>
      </div>

      {/* AI Brain Configuration */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded flex flex-col shadow-sm">
        <div className="flex justify-between items-center border-b border-outline-variant p-md bg-surface/50">
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-primary">memory</span>
            <h3 className="font-headline-md text-headline-md text-on-surface">AI Brain Configuration</h3>
          </div>
          <div className="flex items-center gap-xs bg-green-100 text-green-800 px-3 py-1 rounded text-[11px] font-bold tracking-wider border border-green-200">
            <div className="w-1.5 h-1.5 rounded-full bg-green-600"></div>
            CONNECTED: SECURE ENCLAVE
          </div>
        </div>
        
        <div className="p-md grid grid-cols-2 gap-md">
          <div className="flex flex-col gap-xs">
            <label className="font-label-sm text-label-sm text-on-surface-variant tracking-wider">Inference Engine</label>
            <div className="relative">
              <select 
                className="w-full bg-surface border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary appearance-none cursor-pointer"
                value={config?.llmProvider || 'ollama'}
                onChange={(e) => setConfig({ ...config, llmProvider: e.target.value })}
              >
                <option value="ollama">Local Inference (Lens 70B Quantized)</option>
                <option value="google">Cloud API (Google Gemini)</option>
                <option value="openai">Cloud API (OpenAI GPT-4)</option>
                <option value="anthropic">Cloud API (Anthropic Claude)</option>
              </select>
              <span className="material-symbols-outlined absolute right-sm top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">expand_more</span>
            </div>
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label-sm text-label-sm text-on-surface-variant tracking-wider">Endpoint URL / Access URI</label>
            <input 
              type="text" 
              className="w-full bg-surface border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary"
              value={config?.ollamaBaseUrl || 'https://lens-inference.internal.gov/v1'}
              onChange={(e) => setConfig({ ...config, ollamaBaseUrl: e.target.value })}
            />
          </div>
          <div className="flex flex-col gap-xs col-span-2 mt-2">
            <div className="flex justify-between items-center">
              <label className="font-label-sm text-label-sm text-on-surface-variant tracking-wider">Authentication Key</label>
              <span className="font-label-sm text-[11px] text-on-surface-variant">Last rotated: 12 days ago</span>
            </div>
            <div className="flex gap-sm">
              <input 
                type="password" 
                className="flex-1 bg-surface border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary tracking-widest text-lg"
                defaultValue="supersecretkeythatisverylong12345"
              />
              <button className="bg-surface-variant text-on-surface-variant border border-outline-variant font-label-md px-lg py-sm rounded hover:bg-surface-container transition-colors cursor-pointer">
                Rotate
              </button>
            </div>
          </div>
        </div>

        {/* Hidden save button for functionality, since design didn't explicitly show it */}
        <div className="flex items-center gap-md p-md border-t border-outline-variant bg-surface/30">
           <button className="bg-primary text-on-primary font-label-md px-lg py-sm rounded hover:bg-primary-container transition-colors disabled:opacity-50 cursor-pointer" onClick={handleConfigSave}>
             {configSaved ? '✓ Config Saved' : 'Save Configuration'}
           </button>
           {configError && <span className="font-label-sm text-error">{configError}</span>}
        </div>
      </div>

      {/* Tool Risk & Permission Matrix */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded flex flex-col shadow-sm mt-sm">
        <div className="flex flex-col border-b border-outline-variant p-md bg-surface/50 gap-1">
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-primary">build_circle</span>
            <h3 className="font-headline-md text-headline-md text-on-surface">Tool Risk & Permission Matrix</h3>
          </div>
          <p className="font-body-sm text-on-surface-variant">Define autonomous execution boundaries for internal agent tools.</p>
        </div>
        
        <table className="w-full text-left border-collapse">
          <thead>
            <tr>
              <th className="border-b border-outline-variant p-md font-label-sm text-on-surface-variant uppercase tracking-wider w-1/4">Tool Registry ID</th>
              <th className="border-b border-outline-variant p-md font-label-sm text-on-surface-variant uppercase tracking-wider w-2/4">Description</th>
              <th className="border-b border-outline-variant p-md font-label-sm text-on-surface-variant uppercase tracking-wider">Risk Vector</th>
              <th className="border-b border-outline-variant p-md font-label-sm text-on-surface-variant uppercase tracking-wider text-center">Mandatory<br/>Human Auth</th>
            </tr>
          </thead>
          <tbody>
            {tools.map(tool => (
              <tr key={tool.id} className="border-b border-outline-variant hover:bg-surface-container-low transition-colors">
                <td className="p-md font-label-md text-on-surface font-mono text-sm">{tool.id}</td>
                <td className="p-md font-body-sm text-on-surface-variant">{tool.desc}</td>
                <td className="p-md">
                  {tool.risk === 'LOW' && <span className="px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded text-[11px] font-bold tracking-wider">LOW</span>}
                  {tool.risk === 'MEDIUM' && <span className="px-3 py-1 bg-orange-50 text-orange-700 border border-orange-200 rounded text-[11px] font-bold tracking-wider">MEDIUM</span>}
                  {tool.risk === 'HIGH' && <span className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded text-[11px] font-bold tracking-wider">HIGH</span>}
                </td>
                <td className="p-md text-center">
                  <button 
                    onClick={() => toggleToolAuth(tool.id)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none cursor-pointer ${tool.auth ? 'bg-primary' : 'bg-surface-variant/50'}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${tool.auth ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Personnel & Access Control */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded flex flex-col shadow-sm mt-md">
        <div className="flex justify-between items-center border-b border-outline-variant p-md bg-surface/50">
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-primary">badge</span>
            <h3 className="font-headline-md text-headline-md text-on-surface">Personnel & Access Control</h3>
          </div>
          <button className="bg-primary text-on-primary font-label-md px-md py-2 rounded flex items-center gap-2 hover:bg-primary-container transition-colors cursor-pointer border-none">
            <span className="material-symbols-outlined text-[18px]">person_add</span>
            Provision Identity
          </button>
        </div>
        
        <table className="w-full text-left border-collapse">
          <thead>
            <tr>
              <th className="border-b border-outline-variant p-md font-label-sm text-on-surface-variant uppercase tracking-wider">Personnel Name</th>
              <th className="border-b border-outline-variant p-md font-label-sm text-on-surface-variant uppercase tracking-wider">Department</th>
              <th className="border-b border-outline-variant p-md font-label-sm text-on-surface-variant uppercase tracking-wider">System Role</th>
              <th className="border-b border-outline-variant p-md font-label-sm text-on-surface-variant uppercase tracking-wider">Clearance Status</th>
              <th className="border-b border-outline-variant p-md font-label-sm text-on-surface-variant uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-outline-variant hover:bg-surface-container-low transition-colors">
              <td className="p-md font-label-md text-on-surface flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-surface-variant flex items-center justify-center overflow-hidden">
                  <img src="https://ui-avatars.com/api/?name=Sarah+Jenkins&background=random" alt="Sarah Jenkins" className="w-full h-full object-cover" />
                </div>
                <div className="flex flex-col">
                  <span>Sarah Jenkins</span>
                </div>
              </td>
              <td className="p-md font-body-sm text-on-surface-variant font-mono uppercase">DEPT_OF_TRANSPORTATION</td>
              <td className="p-md font-label-sm text-primary uppercase tracking-wider">ADMINISTRATOR</td>
              <td className="p-md">
                <span className="px-3 py-1 bg-surface-variant/50 text-on-surface-variant border border-outline-variant rounded text-[11px] font-bold tracking-wider">ACTIVE</span>
              </td>
              <td className="p-md text-right">
                <button className="text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer bg-transparent border-none">
                  <span className="material-symbols-outlined">more_vert</span>
                </button>
              </td>
            </tr>
            <tr className="border-b border-outline-variant hover:bg-surface-container-low transition-colors">
              <td className="p-md font-label-md text-on-surface flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[#e8eaf6] text-[#3f51b5] flex items-center justify-center font-bold text-sm">
                  MR
                </div>
                <div className="flex flex-col">
                  <span>Marcus Reed</span>
                </div>
              </td>
              <td className="p-md font-body-sm text-on-surface-variant font-mono uppercase">PROCUREMENT_DIV_4</td>
              <td className="p-md font-label-sm text-on-surface-variant uppercase tracking-wider">APPROVER</td>
              <td className="p-md">
                <span className="px-3 py-1 bg-surface-variant/50 text-on-surface-variant border border-outline-variant rounded text-[11px] font-bold tracking-wider">ACTIVE</span>
              </td>
              <td className="p-md text-right">
                <button className="text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer bg-transparent border-none">
                  <span className="material-symbols-outlined">more_vert</span>
                </button>
              </td>
            </tr>
            <tr className="border-b border-outline-variant hover:bg-surface-container-low transition-colors">
              <td className="p-md font-label-md text-on-surface flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-surface-variant flex items-center justify-center overflow-hidden">
                  <img src="https://ui-avatars.com/api/?name=David+Chen&background=random" alt="David Chen" className="w-full h-full object-cover" />
                </div>
                <div className="flex flex-col">
                  <span>David Chen</span>
                </div>
              </td>
              <td className="p-md font-body-sm text-on-surface-variant font-mono uppercase">POLICY_RESEARCH</td>
              <td className="p-md font-label-sm text-on-surface-variant uppercase tracking-wider">USER_STANDARD</td>
              <td className="p-md">
                <span className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded text-[11px] font-bold tracking-wider">SUSPENDED</span>
              </td>
              <td className="p-md text-right">
                <button className="text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer bg-transparent border-none">
                  <span className="material-symbols-outlined">more_vert</span>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

    </div>
  );
};

export default Settings;
