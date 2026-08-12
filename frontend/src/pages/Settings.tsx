import React from 'react';
import { useAppStore } from '../store/app-store';
import './Settings.css';

const Settings: React.FC = () => {
  const { user } = useAppStore();

  return (
    <div className="settings-page">
      <div className="page-header">
        <h2>Settings</h2>
      </div>

      <div className="settings-grid">
        <div className="card settings-section">
          <h3>User Profile</h3>
          <div className="settings-form">
            <div className="form-group">
              <label>Full Name</label>
              <input type="text" className="input" defaultValue={user?.name} />
            </div>
            <div className="form-group">
              <label>Role</label>
              <input type="text" className="input" defaultValue={user?.role} disabled />
            </div>
            <div className="form-group">
              <label>Department</label>
              <input type="text" className="input" defaultValue={user?.department} disabled />
            </div>
            <button className="btn btn-primary">Save Changes</button>
          </div>
        </div>

        <div className="card settings-section">
          <h3>System Configuration</h3>
          <div className="settings-form">
            <div className="form-group">
              <label>LLM Provider</label>
              <select className="input">
                <option>Anthropic (Claude 3.5 Sonnet)</option>
                <option>OpenAI (GPT-4o)</option>
                <option>Google (Gemini 1.5 Pro)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Approval Threshold</label>
              <select className="input">
                <option>Require for HIGH and MEDIUM risk</option>
                <option>Require for ALL actions</option>
                <option>Require for HIGH risk only</option>
              </select>
            </div>
            <button className="btn btn-primary">Update Configuration</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
