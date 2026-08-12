import React, { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import './Tasks.css';

interface Task {
  id: string;
  title: string;
  status: string;
  createdAt: string;
}

const Tasks: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const data = await apiClient.getTasks();
        setTasks(data);
      } catch (err) {
        console.error('Failed to fetch tasks', err);
        setTasks([
          { id: 'task-1', title: 'Prepare response to procurement request #2025-0847', status: 'completed', createdAt: new Date().toISOString() },
          { id: 'task-2', title: 'Analyze vendor proposals for CRM system', status: 'running', createdAt: new Date(Date.now() - 3600000).toISOString() }
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchTasks();
  }, []);

  return (
    <div className="tasks-page">
      <div className="page-header">
        <h2>Task History</h2>
      </div>

      <div className="table-container card">
        {loading ? (
          <div className="loading-state">Loading tasks...</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Task ID</th>
                <th>Description</th>
                <th>Status</th>
                <th>Created At</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => (
                <tr key={task.id}>
                  <td>{task.id.substring(0, 8)}...</td>
                  <td>{task.title}</td>
                  <td>
                    <span className={`badge badge-${task.status === 'completed' ? 'success' : task.status === 'running' ? 'info' : 'neutral'}`}>
                      {task.status}
                    </span>
                  </td>
                  <td>{new Date(task.createdAt).toLocaleString()}</td>
                  <td><button className="btn btn-ghost">View Details</button></td>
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
