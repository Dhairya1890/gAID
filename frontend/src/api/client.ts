const API_BASE = 'http://localhost:3001/api';

const getAuthHeader = (): Record<string, string> => {
  const token = localStorage.getItem('auth_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const apiClient = {
  async submitTask(description: string) {
    const res = await fetch(`${API_BASE}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ title: description }),
    });
    if (!res.ok) throw new Error('Failed to submit task');
    return res.json();
  },

  streamTask(id: string, onEvent: (event: any) => void, onError?: (err: any) => void) {
    const token = localStorage.getItem('auth_token');
    const url = `${API_BASE}/tasks/${id}/stream${token ? `?token=${token}` : ''}`;
    const eventSource = new EventSource(url);

    eventSource.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        onEvent(data);
        if (data.type === 'workflow_complete' || data.type === 'error') {
          eventSource.close();
        }
      } catch (err) {
        console.error('Failed to parse SSE', err);
      }
    };

    eventSource.onerror = (err) => {
      console.error('SSE Error', err);
      if (onError) onError(err);
      eventSource.close();
    };

    return () => eventSource.close();
  },

  async getTasks() {
    const res = await fetch(`${API_BASE}/tasks`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to fetch tasks');
    return res.json();
  },

  async getTaskById(id: string) {
    const res = await fetch(`${API_BASE}/tasks/${id}`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to fetch task');
    return res.json();
  },

  async getApprovals() {
    const res = await fetch(`${API_BASE}/approvals`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to fetch approvals');
    return res.json();
  },

  async submitApproval(id: string, decision: 'approved' | 'rejected' | 'modify', reason?: string) {
    const res = await fetch(`${API_BASE}/approvals/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ decision, comments: reason }),
    });
    if (!res.ok) throw new Error('Failed to submit approval');
    return res.json();
  },

  async getDocuments() {
    const res = await fetch(`${API_BASE}/documents`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to fetch documents');
    return res.json();
  },

  async getDocumentById(id: string) {
    const res = await fetch(`${API_BASE}/documents/${id}`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Document not found');
    return res.json();
  },

  async getAuditEvents() {
    const res = await fetch(`${API_BASE}/audit`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to fetch audit events');
    return res.json();
  },

  async getAuditByWorkflow(workflowId: string) {
    const res = await fetch(`${API_BASE}/audit/workflow/${workflowId}`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to fetch audit events');
    return res.json();
  },

  async login(email: string) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) throw new Error('Login failed');
    const data = await res.json();
    if (data.token) {
      localStorage.setItem('auth_token', data.token);
    }
    return data;
  },

  async getCurrentUser() {
    const res = await fetch(`${API_BASE}/auth/me`, { headers: getAuthHeader() });
    if (!res.ok) return null;
    return res.json();
  },

  async getUsers() {
    const res = await fetch(`${API_BASE}/auth/users`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to fetch users');
    return res.json();
  },

  async updateProfile(name: string) {
    const res = await fetch(`${API_BASE}/auth/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) throw new Error('Failed to update profile');
    return res.json();
  },

  async uploadDocumentFile(formData: FormData) {
    const token = localStorage.getItem('auth_token');
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(`${API_BASE}/documents/upload-file`, {
      method: 'POST',
      headers,
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Upload failed' }));
      throw new Error(err.error || 'Upload failed');
    }
    return res.json();
  },

  async uploadDocument(docData: any) {
    const res = await fetch(`${API_BASE}/documents/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(docData),
    });
    if (!res.ok) throw new Error('Failed to upload document');
    return res.json();
  },

  async getConfig() {
    const res = await fetch(`${API_BASE}/config`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to fetch config');
    return res.json();
  },

  async updateConfig(config: any) {
    const res = await fetch(`${API_BASE}/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(config),
    });
    if (!res.ok) throw new Error('Failed to update config');
    return res.json();
  },

  async getOllamaModels() {
    const res = await fetch(`${API_BASE}/config/ollama/models`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to fetch ollama models');
    return res.json();
  },

  async getDepartments() {
    const res = await fetch(`${API_BASE}/departments`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to fetch departments');
    return res.json();
  },

  async getDepartment(id: string) {
    const res = await fetch(`${API_BASE}/departments/${id}`, { headers: getAuthHeader() });
    if (!res.ok) throw new Error('Failed to fetch department');
    return res.json();
  },

  async createDepartment(data: { name: string; description?: string; headUserId?: string }) {
    const res = await fetch(`${API_BASE}/departments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Failed to create department' }));
      throw new Error(err.error || 'Failed to create department');
    }
    return res.json();
  },

  async createDocument(data: { title: string; content: string; type?: string; tags?: string[] }) {
    const res = await fetch(`${API_BASE}/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create document');
    return res.json();
  },

  async updateDocument(id: string, data: { title?: string; content?: string; tags?: string[] }) {
    const res = await fetch(`${API_BASE}/documents/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update document');
    return res.json();
  },

  getDocumentDownloadUrl(id: string) {
    return `${API_BASE}/documents/${id}/download`;
  },

  async updateDepartment(id: string, data: { name?: string; description?: string; headUserId?: string }) {
    const res = await fetch(`${API_BASE}/departments/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update department');
    return res.json();
  },

  async deleteDepartment(id: string) {
    const res = await fetch(`${API_BASE}/departments/${id}`, {
      method: 'DELETE',
      headers: getAuthHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Failed to delete department' }));
      throw new Error(err.error || 'Failed to delete department');
    }
    return res.json();
  },

  async assignUserToDepartment(departmentId: string, userId: string) {
    const res = await fetch(`${API_BASE}/departments/${departmentId}/assign-user`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ userId }),
    });
    if (!res.ok) throw new Error('Failed to assign user to department');
    return res.json();
  },

  logout() {
    localStorage.removeItem('auth_token');
  }
};
