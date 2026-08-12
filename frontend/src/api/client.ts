const API_BASE = 'http://localhost:3001/api';

export const apiClient = {
  async submitTask(description: string) {
    const res = await fetch(`${API_BASE}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: description }),
    });
    if (!res.ok) throw new Error('Failed to submit task');
    return res.json(); // { task, workflow }
  },

  streamTask(id: string, onEvent: (event: any) => void, onError?: (err: any) => void) {
    const eventSource = new EventSource(`${API_BASE}/tasks/${id}/stream`);
    
    eventSource.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        onEvent(data);
        if (data.type === 'workflow_complete') {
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
    const res = await fetch(`${API_BASE}/tasks`);
    if (!res.ok) throw new Error('Failed to fetch tasks');
    return res.json();
  },

  async getTaskById(id: string) {
    const res = await fetch(`${API_BASE}/tasks/${id}`);
    if (!res.ok) throw new Error('Failed to fetch task');
    return res.json();
  },

  async getApprovals() {
    const res = await fetch(`${API_BASE}/approvals`);
    if (!res.ok) throw new Error('Failed to fetch approvals');
    return res.json();
  },

  async submitApproval(id: string, decision: 'approved' | 'rejected' | 'modify', reason?: string) {
    const res = await fetch(`${API_BASE}/approvals/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision, comments: reason }),
    });
    if (!res.ok) throw new Error('Failed to submit approval');
    return res.json();
  },

  async getDocuments() {
    const res = await fetch(`${API_BASE}/documents`);
    if (!res.ok) throw new Error('Failed to fetch documents');
    return res.json();
  },

  async getAuditEvents() {
    const res = await fetch(`${API_BASE}/audit`);
    if (!res.ok) throw new Error('Failed to fetch audit events');
    return res.json();
  },
  
  async getAuditByWorkflow(workflowId: string) {
    const res = await fetch(`${API_BASE}/audit/workflow/${workflowId}`);
    if (!res.ok) throw new Error('Failed to fetch audit events');
    return res.json();
  },

  async login() {
    const res = await fetch(`${API_BASE}/auth/login`, { method: 'POST' });
    return res.json();
  },

  async getCurrentUser() {
    const res = await fetch(`${API_BASE}/auth/me`);
    if (!res.ok) return null;
    return res.json();
  }
};
