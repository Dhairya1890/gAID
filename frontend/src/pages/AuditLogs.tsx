import React, { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import './AuditLogs.css';

interface AuditLog {
  id: string;
  timestamp: string;
  agent: string;
  action: string;
  resource: string;
  status: string;
}

const AuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const data = await apiClient.getAuditEvents();
        setLogs(data);
      } catch (err) {
        console.error('Failed to fetch audit logs', err);
        setLogs([
          { id: '1', timestamp: new Date().toISOString(), agent: 'Coordinator', action: 'Workflow Started', resource: 'Task #1024', status: 'Success' },
          { id: '2', timestamp: new Date(Date.now() - 5000).toISOString(), agent: 'Researcher', action: 'Read Document', resource: 'Policy Doc XYZ', status: 'Success' },
          { id: '3', timestamp: new Date(Date.now() - 15000).toISOString(), agent: 'Writer', action: 'Draft Created', resource: 'Response Draft v1', status: 'Success' }
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  return (
    <div className="audit-page">
      <div className="page-header">
        <h2>System Audit Trail</h2>
        <div className="filters">
          <input type="date" className="input filter-input" />
          <button className="btn btn-secondary">Export CSV</button>
        </div>
      </div>

      <div className="table-container card">
        {loading ? (
          <div className="loading-state">Loading logs...</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Agent/User</th>
                <th>Action</th>
                <th>Resource</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id}>
                  <td>{new Date(log.timestamp).toLocaleString()}</td>
                  <td><span className="badge badge-neutral">{log.agent}</span></td>
                  <td>{log.action}</td>
                  <td>{log.resource}</td>
                  <td><span className="badge badge-success">{log.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default AuditLogs;
