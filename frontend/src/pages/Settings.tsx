import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/app-store';
import { apiClient } from '../api/client';

const Settings: React.FC = () => {
  const { user, setUser } = useAppStore();
  const [profileSaved, setProfileSaved] = useState(false);
  const [configSaved, setConfigSaved] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [configError, setConfigError] = useState('');
  const [nameInput, setNameInput] = useState(user?.name || '');
  
  const [config, setConfig] = useState<any>(null);
  const [ollamaModels, setOllamaModels] = useState<any[]>([]);
  const [ollamaError, setOllamaError] = useState<string | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [refreshingModels, setRefreshingModels] = useState(false);

  const updateModelIfMissing = (currentConfig: any, modelsList: any[]) => {
    if (modelsList.length > 0 && currentConfig) {
      const validNames = modelsList.map(m => m.name);
      if (!validNames.includes(currentConfig.ollamaModel)) {
        setConfig({ ...currentConfig, ollamaModel: validNames[0] });
      }
    }
  };

  const fetchConfig = async () => {
    try {
      const [configData, ollamaData] = await Promise.all([
        apiClient.getConfig(),
        apiClient.getOllamaModels()
      ]);
      setConfig(configData);
      if (ollamaData && ollamaData.error) {
        setOllamaError(ollamaData.error === 'connection_failed' ? 'Connection refused' : ollamaData.error);
        setOllamaModels([]);
      } else if (ollamaData && ollamaData.models) {
        setOllamaError(null);
        setOllamaModels(ollamaData.models);
        updateModelIfMissing(configData, ollamaData.models);
      }
    } catch (err) {
      console.error('Failed to load config', err);
    } finally {
      setLoadingConfig(false);
    }
  };

  const handleRefreshModels = async () => {
    setRefreshingModels(true);
    try {
      const ollamaData = await apiClient.getOllamaModels();
      if (ollamaData && ollamaData.error) {
        setOllamaError(ollamaData.error === 'connection_failed' ? 'Connection refused' : ollamaData.error);
        setOllamaModels([]);
      } else if (ollamaData && ollamaData.models) {
        setOllamaError(null);
        setOllamaModels(ollamaData.models);
        updateModelIfMissing(config, ollamaData.models);
      } else {
        setOllamaModels([]);
      }
    } catch (err) {
      console.error('Failed to refresh models', err);
      setOllamaError('API Error');
      setOllamaModels([]);
    } finally {
      setRefreshingModels(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleProfileSave = async () => {
    if (!nameInput.trim()) return setProfileError('Name cannot be empty');
    setProfileError('');
    try {
      await apiClient.updateProfile(nameInput.trim());
      if (user) setUser({ ...user, name: nameInput.trim() });
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } catch (err) {
      setProfileError('Failed to save. Please try again.');
    }
  };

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
    return <div className="p-xl text-center font-body-md text-on-surface-variant">Loading settings...</div>;
  }

  return (
    <div className="flex flex-col gap-xl max-w-4xl mx-auto pt-md pb-xl">
      <div className="flex justify-between items-center border-b border-outline-variant pb-sm">
        <h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Settings</h2>
      </div>

      <div className="flex flex-col gap-lg pb-xl">
        <div>
          <h3 className="font-headline-md text-headline-md text-on-surface mb-sm">User Profile</h3>
          <div className="bg-surface-container-lowest border border-outline-variant rounded p-lg flex flex-col gap-md shadow-sm">
            <div className="grid grid-cols-2 gap-md">
              <div className="flex flex-col gap-xs">
                <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Full Name</label>
                <input
                  type="text"
                  className="w-full bg-surface-container-low border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-xs">
                <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Email</label>
                <input type="text" className="w-full bg-surface-container-low border border-outline-variant rounded p-sm font-body-md text-on-surface opacity-60" defaultValue={user?.email || ''} disabled />
              </div>
              <div className="flex flex-col gap-xs">
                <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Role</label>
                <input type="text" className="w-full bg-surface-container-low border border-outline-variant rounded p-sm font-body-md text-on-surface opacity-60" defaultValue={user?.role} disabled />
              </div>
              <div className="flex flex-col gap-xs">
                <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Department</label>
                <input type="text" className="w-full bg-surface-container-low border border-outline-variant rounded p-sm font-body-md text-on-surface opacity-60" defaultValue={user?.department} disabled />
              </div>
            </div>
            
            <div className="flex items-center gap-md pt-sm border-t border-outline-variant mt-xs">
              <button className="bg-primary text-on-primary font-label-md text-label-md px-lg py-sm rounded hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1 border-none cursor-pointer" onClick={handleProfileSave}>
                {profileSaved ? '✓ Saved!' : 'Save Profile'}
              </button>
              {profileError && <span className="font-label-sm text-label-sm text-error">{profileError}</span>}
            </div>
          </div>
        </div>

        <div>
          <h3 className="font-headline-md text-headline-md text-on-surface mb-sm">System Configuration</h3>
          <div className="bg-surface-container-lowest border border-outline-variant rounded p-lg flex flex-col gap-md shadow-sm">
            {config && (
              <div className="flex flex-col gap-md">
                <div className="flex flex-col gap-xs">
                  <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">LLM Provider</label>
                  <select 
                    className="w-full max-w-md bg-surface border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary appearance-none cursor-pointer"
                    value={config.llmProvider}
                    onChange={(e) => setConfig({ ...config, llmProvider: e.target.value })}
                  >
                    <option value="google">Cloud (Google Gemini)</option>
                    <option value="ollama">Local (Ollama)</option>
                    <option value="openai">Cloud (OpenAI)</option>
                    <option value="anthropic">Cloud (Anthropic)</option>
                  </select>
                </div>

                {config.llmProvider === 'ollama' && (
                  <div className="flex flex-col gap-xs bg-surface-container p-md rounded border border-outline-variant">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="material-symbols-outlined text-primary text-[20px]">dns</span>
                      <h4 className="font-label-md text-on-surface">Local LLM Settings</h4>
                      <span className="bg-primary text-on-primary font-label-sm px-2 py-0.5 rounded ml-auto">Cloud Paused</span>
                    </div>
                    
                    <div className="flex items-center gap-2 mt-2">
                      <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider mb-0 mt-0">Installed Models</label>
                      <button 
                        onClick={handleRefreshModels} 
                        disabled={refreshingModels}
                        className="bg-transparent border-none text-primary cursor-pointer hover:text-primary-container p-0 flex items-center justify-center transition-colors disabled:opacity-50"
                        title="Refresh Models"
                      >
                        <span className={`material-symbols-outlined text-[16px] ${refreshingModels ? 'animate-spin' : ''}`}>refresh</span>
                      </button>
                    </div>
                    {ollamaError ? (
                      <div className="font-body-sm text-error bg-error-container p-sm rounded border border-error max-w-md">
                        <strong>Could not connect to Ollama.</strong> Ensure the server is running at {config.ollamaBaseUrl}.
                      </div>
                    ) : ollamaModels.length > 0 ? (
                      <select 
                        className="w-full max-w-md bg-surface border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary appearance-none cursor-pointer"
                        value={config.ollamaModel}
                        onChange={(e) => setConfig({ ...config, ollamaModel: e.target.value })}
                      >
                        {ollamaModels.map((m: any) => (
                          <option key={m.name} value={m.name}>{m.name}</option>
                        ))}
                      </select>
                    ) : (
                      <div className="font-body-sm text-error bg-error-container p-sm rounded border border-error max-w-md">
                        Ollama is running, but no local models found. You must pull a model first (e.g., run `ollama pull llama3` in your terminal).
                      </div>
                    )}
                    
                    <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider mt-sm">Ollama Base URL</label>
                    <input
                      type="text"
                      className="w-full max-w-md bg-surface border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary"
                      value={config.ollamaBaseUrl}
                      onChange={(e) => setConfig({ ...config, ollamaBaseUrl: e.target.value })}
                    />
                  </div>
                )}

                <div className="flex flex-col gap-xs mt-sm">
                  <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Approval Threshold</label>
                  <select 
                    className="w-full max-w-md bg-surface border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary appearance-none cursor-pointer"
                    value={config.approvalThreshold}
                    onChange={(e) => setConfig({ ...config, approvalThreshold: e.target.value })}
                  >
                    <option value="HIGH_AND_MEDIUM">Require for HIGH and MEDIUM risk</option>
                    <option value="ALL">Require for ALL actions</option>
                    <option value="HIGH_ONLY">Require for HIGH risk only</option>
                  </select>
                </div>
              </div>
            )}
            
            <div className="flex items-center gap-md pt-sm border-t border-outline-variant mt-xs">
              <button className="bg-primary text-on-primary font-label-md text-label-md px-lg py-sm rounded hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1 border-none cursor-pointer" onClick={handleConfigSave}>
                {configSaved ? '✓ Config Saved!' : 'Update Configuration'}
              </button>
              {configError && <span className="font-label-sm text-label-sm text-error">{configError}</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
