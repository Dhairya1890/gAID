import React, { useEffect, useState } from 'react';
import { apiClient } from '../api/client';


interface AuditLog {
  id: string;
  timestamp: string;
  agent_name: string;
  action: string;
  resource: string;
  approval_status: string;
  tool_used?: string;
  output_summary?: string;
}

const AuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filtered, setFiltered] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('');

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const data = await apiClient.getAuditEvents();
        setLogs(data);
        setFiltered(data);
      } catch (err) {
        console.error('Failed to fetch audit logs', err);
        setLogs([]);
        setFiltered([]);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  const handleDateFilter = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setDateFilter(val);
    if (!val) {
      setFiltered(logs);
    } else {
      setFiltered(logs.filter(log => {
        const logDate = new Date(log.timestamp).toISOString().substring(0, 10);
        return logDate === val;
      }));
    }
  };

  const handleExport = () => {
    const source = dateFilter ? filtered : logs;
    if (source.length === 0) return alert('No logs to export.');
    const header = ['Timestamp', 'Agent/User', 'Action', 'Resource', 'Tool Used', 'Status'];
    const csvContent = [
      header.join(','),
      ...source.map(log => [
        new Date(log.timestamp).toLocaleString().replace(/,/g, ''),
        log.agent_name || '',
        `"${(log.action || '').replace(/"/g, '""')}"`,
        `"${(log.resource || '').replace(/"/g, '""')}"`,
        log.tool_used || '',
        log.approval_status || 'N/A'
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `audit_logs${dateFilter ? '_' + dateFilter : ''}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const displayLogs = dateFilter ? filtered : logs;

  return (
    <div className="flex flex-col gap-xl max-w-6xl mx-auto pt-md">
      <div className="flex justify-between items-end border-b border-outline-variant pb-sm">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface mb-1">System Audit Trail</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">Immutable record of all AI actions, human approvals, and system changes.</p>
        </div>
        <div className="flex items-center gap-sm">
          <input
            type="date"
            className="bg-surface-container-low border border-outline-variant rounded px-sm py-xs font-body-sm text-on-surface focus:outline-none focus:border-primary"
            value={dateFilter}
            onChange={handleDateFilter}
            title="Filter by date"
          />
          {dateFilter && (
            <button className="bg-surface-container border border-outline-variant text-on-surface hover:bg-surface-variant transition-colors px-sm py-xs rounded font-label-md text-label-md" onClick={() => { setDateFilter(''); setFiltered(logs); }}>
              Clear
            </button>
          )}
          <button className="bg-primary text-on-primary font-label-md text-label-md px-md py-xs rounded hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1 border-none" onClick={handleExport}>
            <span className="material-symbols-outlined text-[18px]">download</span> Export CSV
          </button>
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded flex flex-col shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-xl text-center text-on-surface-variant font-body-md">Loading logs...</div>
        ) : displayLogs.length === 0 ? (
          <div className="p-xl text-center text-on-surface-variant font-body-md bg-surface-container-low/30 rounded m-md border border-outline-variant border-dashed">{dateFilter ? 'No logs for selected date.' : 'No audit events yet.'}</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="border-b border-outline-variant p-sm font-label-md text-label-md text-on-surface-variant">Timestamp</th>
                <th className="border-b border-outline-variant p-sm font-label-md text-label-md text-on-surface-variant">Agent/User</th>
                <th className="border-b border-outline-variant p-sm font-label-md text-label-md text-on-surface-variant">Action</th>
                <th className="border-b border-outline-variant p-sm font-label-md text-label-md text-on-surface-variant">Tool Used</th>
                <th className="border-b border-outline-variant p-sm font-label-md text-label-md text-on-surface-variant">Summary</th>
                <th className="border-b border-outline-variant p-sm font-label-md text-label-md text-on-surface-variant">Approval</th>
              </tr>
            </thead>
            <tbody>
              {displayLogs.map(log => (
                <tr key={log.id}>
                  <td className="border-b border-outline-variant p-sm font-body-sm text-body-sm text-on-surface" style={{ whiteSpace: 'nowrap' }}>{new Date(log.timestamp).toLocaleString()}</td>
                  <td className="border-b border-outline-variant p-sm font-body-sm text-body-sm text-on-surface"><span className="badge badge-neutral">{log.agent_name || '—'}</span></td>
                  <td className="border-b border-outline-variant p-sm font-body-sm text-body-sm text-on-surface">{log.action}</td>
                  <td className="border-b border-outline-variant p-sm font-body-sm text-body-sm text-on-surface">{log.tool_used ? <span className="font-label-sm text-label-sm px-2 py-1 bg-surface-variant text-on-surface-variant rounded uppercase font-bold tracking-wider">{log.tool_used}</span> : '—'}</td>
                  <td className="border-b border-outline-variant p-sm font-body-sm text-body-sm text-on-surface" style={{ maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{log.output_summary || log.resource || '—'}</td>
                  <td className="border-b border-outline-variant p-sm font-body-sm text-body-sm text-on-surface">
                    {log.approval_status
                      ? <span className={`badge badge-${log.approval_status === 'approved' ? 'success' : log.approval_status === 'rejected' ? 'danger' : 'neutral'}`}>{log.approval_status}</span>
                      : '—'}
                  </td>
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
