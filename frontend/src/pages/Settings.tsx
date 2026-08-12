import React, { useState } from 'react';
import { useAppStore } from '../store/app-store';
import { apiClient } from '../api/client';


const Settings: React.FC = () => {
  const { user, setUser } = useAppStore();
  const [profileSaved, setProfileSaved] = useState(false);
  const [configSaved, setConfigSaved] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [nameInput, setNameInput] = useState(user?.name || '');

  const handleProfileSave = async () => {
    if (!nameInput.trim()) return setProfileError('Name cannot be empty');
    setProfileError('');
    try {
      await apiClient.updateProfile(nameInput.trim());
      // Update Zustand store so it reflects immediately everywhere
      if (user) setUser({ ...user, name: nameInput.trim() });
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } catch (err) {
      setProfileError('Failed to save. Please try again.');
    }
  };

  const handleConfigSave = () => {
    // Config values (LLM provider, approval threshold) are stored in backend .env
    // This section is informational for now — future: POST to /api/config
    setConfigSaved(true);
    setTimeout(() => setConfigSaved(false), 3000);
  };
  return (
    <div className="flex flex-col gap-xl max-w-4xl mx-auto pt-md">
      <div className="flex justify-between items-center border-b border-outline-variant pb-sm">
        <h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Settings</h2>
      </div>

      <div className="flex flex-col gap-lg">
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
              <button className="bg-primary text-on-primary font-label-md text-label-md px-lg py-sm rounded hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1 border-none" onClick={handleProfileSave}>
                {profileSaved ? '✓ Saved!' : 'Save Profile'}
              </button>
              {profileError && <span className="font-label-sm text-label-sm text-error">{profileError}</span>}
            </div>
          </div>
        </div>

        <div>
          <h3 className="font-headline-md text-headline-md text-on-surface mb-sm">System Configuration</h3>
          <div className="bg-surface-container-lowest border border-outline-variant rounded p-lg flex flex-col gap-md shadow-sm">
            <div className="flex flex-col gap-md">
              <div className="flex flex-col gap-xs">
                <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">LLM Provider</label>
                <select className="w-full max-w-md bg-surface border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary appearance-none cursor-pointer">
                  <option>Google (Gemini 3.5 Flash)</option>
                  <option>Anthropic (Claude 3.5 Sonnet)</option>
                  <option>OpenAI (GPT-4o)</option>
                </select>
              </div>
              <div className="flex flex-col gap-xs">
                <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Approval Threshold</label>
                <select className="w-full max-w-md bg-surface border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary appearance-none cursor-pointer">
                  <option>Require for HIGH and MEDIUM risk</option>
                  <option>Require for ALL actions</option>
                  <option>Require for HIGH risk only</option>
                </select>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant bg-surface-container-low p-sm rounded border border-outline-variant">
                <span className="material-symbols-outlined text-[16px] inline-block align-text-bottom mr-1">info</span>
                Note: LLM provider and approval threshold are controlled in backend <code>.env</code>. UI controls coming soon.
              </p>
            </div>
            
            <div className="flex items-center gap-md pt-sm border-t border-outline-variant mt-xs">
              <button className="bg-primary text-on-primary font-label-md text-label-md px-lg py-sm rounded hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1 border-none" onClick={handleConfigSave}>
                {configSaved ? '✓ Saved!' : 'Update Configuration'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
