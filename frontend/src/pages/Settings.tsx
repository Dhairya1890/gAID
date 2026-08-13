import React, { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../api/client';
import { useAppStore } from '../store/app-store';

interface Department {
  id: string;
  name: string;
  description: string;
  head_user_id: string | null;
  head_name: string | null;
  member_count: number;
}

interface DepartmentDetail extends Department {
  members: { id: string; name: string; email: string; role: string; department: string }[];
}

const Settings: React.FC = () => {
  const { user } = useAppStore();
  const isAdmin = user?.role === 'Admin' || user?.role === 'Senior Officer' || user?.id === 'user-1';

  // ── Profile ────────────────────────────────────────
  const [newName, setNewName] = useState(user?.name || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // ── AI Config ──────────────────────────────────────
  const [config, setConfig] = useState<any>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [configSaved, setConfigSaved] = useState(false);
  const [configError, setConfigError] = useState('');

  // ── Departments ────────────────────────────────────
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loadingDepts, setLoadingDepts] = useState(true);
  const [expandedDept, setExpandedDept] = useState<string | null>(null);
  const [deptDetail, setDeptDetail] = useState<Record<string, DepartmentDetail>>({});
  const [showNewDeptForm, setShowNewDeptForm] = useState(false);
  const [newDept, setNewDept] = useState({ name: '', description: '' });
  const [deptError, setDeptError] = useState('');
  const [savingDept, setSavingDept] = useState(false);
  const [deletingDept, setDeletingDept] = useState<string | null>(null);

  // ── Tool permissions (local state) ────────────────
  const [tools, setTools] = useState([
    { id: 'tool_doc_search_v2',       desc: 'Semantic search over unclassified policy documents.', risk: 'LOW',    auth: false },
    { id: 'tool_draft_memo',          desc: 'Generates inter-departmental memo drafts for review.',  risk: 'MEDIUM', auth: false },
    { id: 'tool_update_procurement',  desc: 'Modifies active procurement database records.',          risk: 'HIGH',   auth: true  },
  ]);
  const toggleToolAuth = (id: string) =>
    setTools(tools.map(t => t.id === id ? { ...t, auth: !t.auth } : t));

  // ── Fetch helpers ──────────────────────────────────
  const fetchConfig = useCallback(async () => {
    try {
      const data = await apiClient.getConfig();
      setConfig(data);
    } catch (err) {
      console.error('Failed to load config', err);
    } finally {
      setLoadingConfig(false);
    }
  }, []);

  const fetchDepartments = useCallback(async () => {
    setLoadingDepts(true);
    try {
      const data = await apiClient.getDepartments();
      setDepartments(data);
    } catch (err) {
      console.error('Failed to load departments', err);
    } finally {
      setLoadingDepts(false);
    }
  }, []);

  const fetchDeptDetail = useCallback(async (id: string) => {
    if (deptDetail[id]) return;
    try {
      const data = await apiClient.getDepartment(id);
      setDeptDetail(prev => ({ ...prev, [id]: data }));
    } catch (err) {
      console.error('Failed to load department detail', err);
    }
  }, [deptDetail]);

  useEffect(() => {
    fetchConfig();
    if (isAdmin) {
      fetchDepartments();
    }
  }, [isAdmin]);

  const toggleDept = (id: string) => {
    if (expandedDept === id) {
      setExpandedDept(null);
    } else {
      setExpandedDept(id);
      fetchDeptDetail(id);
    }
  };

  // ── Actions ────────────────────────────────────────
  const handleProfileSave = async () => {
    if (!newName.trim()) return;
    setSavingProfile(true);
    try {
      await apiClient.updateProfile(newName);
      alert('Profile updated! Please refresh the page to see changes.');
    } catch {
      alert('Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleConfigSave = async () => {
    setConfigError('');
    try {
      await apiClient.updateConfig(config);
      setConfigSaved(true);
      setTimeout(() => setConfigSaved(false), 3000);
    } catch {
      setConfigError('Failed to save configuration.');
    }
  };

  const handleCreateDept = async () => {
    setDeptError('');
    if (!newDept.name.trim()) { setDeptError('Department name is required'); return; }
    setSavingDept(true);
    try {
      await apiClient.createDepartment({ name: newDept.name.trim(), description: newDept.description.trim() });
      setNewDept({ name: '', description: '' });
      setShowNewDeptForm(false);
      await fetchDepartments();
    } catch (err: any) {
      setDeptError(err.message || 'Failed to create department');
    } finally {
      setSavingDept(false);
    }
  };

  const handleDeleteDept = async (id: string) => {
    if (!window.confirm('Are you sure? This will permanently delete the department.')) return;
    setDeletingDept(id);
    try {
      await apiClient.deleteDepartment(id);
      setDepartments(prev => prev.filter(d => d.id !== id));
      if (expandedDept === id) setExpandedDept(null);
    } catch (err: any) {
      alert(err.message || 'Failed to delete department');
    } finally {
      setDeletingDept(null);
    }
  };

  const riskBadge = (risk: string) => {
    const cls =
      risk === 'LOW'    ? 'bg-green-50 text-green-700 border-green-200' :
      risk === 'MEDIUM' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                          'bg-red-50 text-red-700 border-red-200';
    return <span className={`px-3 py-1 border rounded text-[11px] font-bold tracking-wider ${cls}`}>{risk}</span>;
  };

  return (
    <div className="flex flex-col gap-lg max-w-5xl mx-auto pt-md pb-xl">
      <div className="flex flex-col gap-xs mb-sm">
        <h2 className="font-headline-lg text-headline-lg text-on-surface">
          {isAdmin ? 'Admin Control Center' : 'User Settings'}
        </h2>
        <p className="font-body-md text-body-md text-on-surface-variant max-w-3xl">
          {isAdmin
            ? 'Configure global intelligence parameters, manage autonomous tool permissions, and define structural access controls for the platform.'
            : 'Manage your personal profile and account settings.'}
        </p>
      </div>

      {/* ── Personal Profile (visible to all) ── */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded flex flex-col shadow-sm">
        <div className="flex items-center gap-sm border-b border-outline-variant p-md bg-surface/50">
          <span className="material-symbols-outlined text-primary">person</span>
          <h3 className="font-headline-md text-headline-md text-on-surface">Personal Profile</h3>
        </div>
        <div className="p-md grid grid-cols-2 gap-md">
          <div className="flex flex-col gap-xs">
            <label className="font-label-sm text-label-sm text-on-surface-variant tracking-wider">Full Name</label>
            <input
              type="text"
              className="w-full bg-surface border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label-sm text-label-sm text-on-surface-variant tracking-wider">Email (Read Only)</label>
            <input
              type="text"
              className="w-full bg-surface-container-low border border-outline-variant rounded p-sm font-body-md text-on-surface-variant cursor-not-allowed"
              value={user?.email || ''}
              readOnly
              disabled
            />
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label-sm text-label-sm text-on-surface-variant tracking-wider">Department</label>
            <input
              type="text"
              className="w-full bg-surface-container-low border border-outline-variant rounded p-sm font-body-md text-on-surface-variant cursor-not-allowed"
              value={user?.department || ''}
              readOnly
              disabled
            />
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label-sm text-label-sm text-on-surface-variant tracking-wider">Role</label>
            <input
              type="text"
              className="w-full bg-surface-container-low border border-outline-variant rounded p-sm font-body-md text-on-surface-variant cursor-not-allowed"
              value={user?.role || ''}
              readOnly
              disabled
            />
          </div>
        </div>
        <div className="flex items-center gap-md p-md border-t border-outline-variant bg-surface/30">
          <button
            className="bg-primary text-on-primary font-label-md px-lg py-sm rounded hover:bg-primary-container transition-colors disabled:opacity-50 cursor-pointer border-none"
            onClick={handleProfileSave}
            disabled={savingProfile}
          >
            {savingProfile ? 'Saving...' : 'Update Profile'}
          </button>
        </div>
      </div>

      {/* ── AI Brain Configuration (Visible to all) ── */}
      {loadingConfig ? (
        <div className="p-xl text-center font-body-md text-on-surface-variant">Loading configuration...</div>
      ) : (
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
                  value={config?.llmProvider || 'google'}
                  onChange={(e) => setConfig({ ...config, llmProvider: e.target.value })}
                >
                  <option value="ollama">Local Inference (Ollama)</option>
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
                value={config?.ollamaBaseUrl || 'http://localhost:11434'}
                onChange={(e) => setConfig({ ...config, ollamaBaseUrl: e.target.value })}
              />
            </div>
          </div>
          <div className="flex items-center gap-md p-md border-t border-outline-variant bg-surface/30">
            <button className="bg-primary text-on-primary font-label-md px-lg py-sm rounded hover:bg-primary-container transition-colors disabled:opacity-50 cursor-pointer border-none" onClick={handleConfigSave}>
              {configSaved ? '✓ Config Saved' : 'Save Configuration'}
            </button>
            {configError && <span className="font-label-sm text-error">{configError}</span>}
          </div>
        </div>
      )}

      {/* ── Admin-only sections ── */}
      {isAdmin && (
        <>


          {/* Department Management */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded flex flex-col shadow-sm">
            <div className="flex justify-between items-center border-b border-outline-variant p-md bg-surface/50">
              <div className="flex items-center gap-sm">
                <span className="material-symbols-outlined text-primary">corporate_fare</span>
                <h3 className="font-headline-md text-headline-md text-on-surface">Department Management</h3>
              </div>
              <button
                className="bg-primary text-on-primary font-label-md px-md py-2 rounded flex items-center gap-2 hover:bg-primary-container transition-colors cursor-pointer border-none"
                onClick={() => { setShowNewDeptForm(v => !v); setDeptError(''); }}
              >
                <span className="material-symbols-outlined text-[18px]">{showNewDeptForm ? 'close' : 'add'}</span>
                {showNewDeptForm ? 'Cancel' : 'New Department'}
              </button>
            </div>

            {showNewDeptForm && (
              <div className="p-md border-b border-outline-variant bg-surface-container-low flex flex-col gap-md">
                <div className="grid grid-cols-2 gap-md">
                  <div className="flex flex-col gap-xs">
                    <label className="font-label-sm text-on-surface-variant uppercase tracking-wider">Department Name *</label>
                    <input
                      type="text"
                      autoFocus
                      className={`w-full bg-surface border rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary ${deptError && !newDept.name ? 'border-error' : 'border-outline-variant'}`}
                      placeholder="e.g. Operations"
                      value={newDept.name}
                      onChange={e => setNewDept(p => ({ ...p, name: e.target.value }))}
                    />
                  </div>
                  <div className="flex flex-col gap-xs">
                    <label className="font-label-sm text-on-surface-variant uppercase tracking-wider">Description</label>
                    <input
                      type="text"
                      className="w-full bg-surface border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary"
                      placeholder="What does this department handle?"
                      value={newDept.description}
                      onChange={e => setNewDept(p => ({ ...p, description: e.target.value }))}
                    />
                  </div>
                </div>
                {deptError && <p className="font-label-sm text-error">{deptError}</p>}
                <div className="flex items-center gap-sm">
                  <button
                    disabled={savingDept}
                    onClick={handleCreateDept}
                    className="bg-primary text-on-primary font-label-md px-lg py-sm rounded hover:bg-primary-container transition-colors cursor-pointer border-none disabled:opacity-50"
                  >
                    {savingDept ? 'Creating...' : 'Create Department'}
                  </button>
                </div>
              </div>
            )}

            {loadingDepts ? (
              <div className="p-lg text-center font-body-sm text-on-surface-variant">Loading departments...</div>
            ) : departments.length === 0 ? (
              <div className="p-lg text-center font-body-sm text-on-surface-variant">No departments found.</div>
            ) : (
              <div className="divide-y divide-outline-variant">
                {departments.map(dept => (
                  <div key={dept.id}>
                    <div
                      className="flex items-center gap-md p-md hover:bg-surface-container-low transition-colors cursor-pointer group"
                      onClick={() => toggleDept(dept.id)}
                    >
                      <span className={`material-symbols-outlined text-[18px] text-on-surface-variant transition-transform ${expandedDept === dept.id ? 'rotate-90' : ''}`}>
                        chevron_right
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-label-md text-on-surface">{dept.name}</span>
                          <span className="bg-surface-container-high text-on-surface-variant font-label-sm px-2 py-0.5 rounded border border-outline-variant text-[11px]">
                            {dept.member_count} {dept.member_count === 1 ? 'member' : 'members'}
                          </span>
                        </div>
                        {dept.description && (
                          <p className="font-body-sm text-on-surface-variant mt-0.5 truncate">{dept.description}</p>
                        )}
                      </div>
                      {dept.head_name && (
                        <div className="hidden md:flex items-center gap-1 text-on-surface-variant font-label-sm shrink-0">
                          <span className="material-symbols-outlined text-[15px]">manage_accounts</span>
                          <span>Head: {dept.head_name}</span>
                        </div>
                      )}
                      <button
                        onClick={e => { e.stopPropagation(); handleDeleteDept(dept.id); }}
                        disabled={deletingDept === dept.id}
                        className="opacity-0 group-hover:opacity-100 text-on-surface-variant hover:text-error transition-all cursor-pointer bg-transparent border-none p-1 disabled:opacity-50"
                        title="Delete department"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>

                    {expandedDept === dept.id && (
                      <div className="bg-surface-container-low border-t border-outline-variant px-md pb-md">
                        {!deptDetail[dept.id] ? (
                          <div className="py-md text-center font-body-sm text-on-surface-variant">Loading members...</div>
                        ) : deptDetail[dept.id].members.length === 0 ? (
                          <div className="py-md text-center font-body-sm text-on-surface-variant">No members assigned to this department yet.</div>
                        ) : (
                          <table className="w-full text-left mt-sm">
                            <thead>
                              <tr>
                                <th className="pb-xs font-label-sm text-on-surface-variant uppercase tracking-wider text-[11px]">Name</th>
                                <th className="pb-xs font-label-sm text-on-surface-variant uppercase tracking-wider text-[11px]">Email</th>
                                <th className="pb-xs font-label-sm text-on-surface-variant uppercase tracking-wider text-[11px]">Role</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant">
                              {deptDetail[dept.id].members.map(m => (
                                <tr key={m.id} className="hover:bg-surface-container transition-colors">
                                  <td className="py-xs font-label-md text-on-surface flex items-center gap-2 pr-md">
                                    <div className="w-7 h-7 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-xs shrink-0">
                                      {m.name.charAt(0)}
                                    </div>
                                    {m.name}
                                  </td>
                                  <td className="py-xs font-body-sm text-on-surface-variant">{m.email}</td>
                                  <td className="py-xs">
                                    <span className="font-label-sm text-primary uppercase tracking-wider text-[11px]">{m.role}</span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tool Risk & Permission Matrix */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded flex flex-col shadow-sm">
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
                  <th className="border-b border-outline-variant p-md font-label-sm text-on-surface-variant uppercase tracking-wider text-center">Mandatory<br />Human Auth</th>
                </tr>
              </thead>
              <tbody>
                {tools.map(tool => (
                  <tr key={tool.id} className="border-b border-outline-variant hover:bg-surface-container-low transition-colors">
                    <td className="p-md font-label-md text-on-surface font-mono text-sm">{tool.id}</td>
                    <td className="p-md font-body-sm text-on-surface-variant">{tool.desc}</td>
                    <td className="p-md">{riskBadge(tool.risk)}</td>
                    <td className="p-md text-center">
                      <button
                        onClick={() => toggleToolAuth(tool.id)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none cursor-pointer border-none ${tool.auth ? 'bg-primary' : 'bg-surface-variant/50'}`}
                      >
                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${tool.auth ? 'translate-x-6' : 'translate-x-1'}`} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default Settings;
