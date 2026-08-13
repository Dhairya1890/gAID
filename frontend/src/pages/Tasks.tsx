import React, { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { useNavigate } from 'react-router-dom';


interface Task {
  id: string;
  title: string;
  status: string;
  created_at: string;
}

const Tasks: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const data = await apiClient.getTasks();
        setTasks(data);
      } catch (err) {
        console.error('Failed to fetch tasks', err);
        setTasks([]);
      } finally {
        setLoading(false);
      }
    };
    fetchTasks();
  }, []);

  return (
    <div className="tasks-page">
      <div className="flex justify-between items-center mb-lg border-b border-outline-variant pb-sm">
        <h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Task History</h2>
        <a href="/workspace" className="bg-primary text-on-primary font-label-md text-label-md px-md py-xs rounded hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1 border-none">+ New Task</a>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded p-md flex flex-col gap-sm shadow-sm hover:shadow-md transition-shadow">
        {loading ? (
          <div className="loading-state">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="loading-state">No tasks yet. Submit one from the Workspace.</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="border-b border-outline-variant p-sm font-label-md text-label-md text-on-surface-variant">Task ID</th>
                <th className="border-b border-outline-variant p-sm font-label-md text-label-md text-on-surface-variant">Description</th>
                <th className="border-b border-outline-variant p-sm font-label-md text-label-md text-on-surface-variant">Status</th>
                <th className="border-b border-outline-variant p-sm font-label-md text-label-md text-on-surface-variant">Created At</th>
                <th className="border-b border-outline-variant p-sm font-label-md text-label-md text-on-surface-variant">Action</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => (
                <tr key={task.id}>
                  <td className="border-b border-outline-variant p-sm font-body-sm text-body-sm text-on-surface">{task.id.substring(0, 8)}...</td>
                  <td className="border-b border-outline-variant p-sm font-body-sm text-body-sm text-on-surface">{task.title}</td>
                  <td className="border-b border-outline-variant p-sm font-body-sm text-body-sm text-on-surface">
                    <span className={`badge badge-${task.status === 'completed' ? 'success' : task.status === 'in_progress' || task.status === 'running' ? 'info' : task.status === 'failed' || task.status === 'rejected' ? 'danger' : 'neutral'}`}>
                      {task.status}
                    </span>
                  </td>
                  <td className="border-b border-outline-variant p-sm font-body-sm text-body-sm text-on-surface">{task.created_at ? new Date(task.created_at).toLocaleString() : '—'}</td>
                  <td className="border-b border-outline-variant p-sm font-body-sm text-body-sm text-on-surface">
                    <button
                      className="bg-transparent text-on-surface-variant border border-outline-variant font-label-md text-label-md px-md py-xs rounded hover:bg-surface-variant hover:text-on-surface transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1"
                      onClick={() => navigate('/workspace', { state: { taskId: task.id } })}
                    >
                      View Details
                    </button>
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

export default Tasks;
