import React, { useEffect, useState } from 'react';
import { useAppStore } from '../store/app-store';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client';

const Dashboard: React.FC = () => {
  const { user } = useAppStore();
  const [metrics, setMetrics] = useState({
    activeTasks: 0,
    pendingApprovals: 0,
    completedTasks: 0,
    totalDocs: 0
  });
  const [recentTasks, setRecentTasks] = useState<any[]>([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [tasks, approvals, docs] = await Promise.all([
          apiClient.getTasks().catch(() => []),
          apiClient.getApprovals().catch(() => []),
          apiClient.getDocuments().catch(() => [])
        ]);

        const activeTasks = tasks.filter((t: any) => t.status === 'running' || t.status === 'in_progress').length;
        const completedTasks = tasks.filter((t: any) => t.status === 'completed').length;
        const pendingApprovals = approvals.filter((a: any) => a.status === 'pending').length;
        
        setMetrics({
          activeTasks,
          pendingApprovals,
          completedTasks,
          totalDocs: docs.length
        });

        setRecentTasks(tasks.slice(0, 3));
      } catch (err) {
        console.error('Failed to load dashboard data', err);
      }
    };
    fetchDashboardData();
  }, [user?.id]);

  return (
    <div>
      {/* Dashboard Header */}
      <div className="mb-lg">
        <h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Good morning, {user?.name?.split(' ')[0] || 'User'}.</h2>
        <p className="font-body-lg text-body-lg text-on-surface-variant">Your AI workforce has {metrics.activeTasks} active workflows.</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-md mb-xl">
        <div className="bg-surface-container-lowest border border-outline-variant p-md rounded flex flex-col justify-between h-[120px]">
          <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Active Workflows</span>
          <span className="font-display-lg text-display-lg text-primary">{metrics.activeTasks}</span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant p-md rounded flex flex-col justify-between h-[120px]">
          <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Pending Approvals</span>
          <div className="flex items-end gap-2">
            <span className="font-display-lg text-display-lg text-error">{metrics.pendingApprovals}</span>
            {metrics.pendingApprovals > 0 && <span className="font-label-sm text-label-sm text-error bg-error-container px-2 py-1 rounded mb-2">ACTION REQ</span>}
          </div>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant p-md rounded flex flex-col justify-between h-[120px]">
          <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Tasks Completed</span>
          <span className="font-display-lg text-display-lg text-on-surface">{metrics.completedTasks}</span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant p-md rounded flex flex-col justify-between h-[120px]">
          <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Knowledge Base Docs</span>
          <span className="font-display-lg text-display-lg text-on-surface">{metrics.totalDocs}</span>
        </div>
      </div>

      {/* Bento Grid Layout for Main Content */}
      <div className="grid grid-cols-12 gap-md mb-xl">
        
        {/* Active Workflows List (Col 8) */}
        <div className="col-span-8 bg-surface-container-lowest border border-outline-variant rounded flex flex-col">
          <div className="bg-surface-container-low border-b border-outline-variant p-sm px-md flex justify-between items-center">
            <h3 className="font-headline-md text-headline-md text-on-surface">Recent Tasks</h3>
            <Link to="/tasks" className="font-label-md text-label-md text-primary flex items-center gap-1 hover:underline">
              View All <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>
          <div className="p-0">
            {recentTasks.length === 0 ? (
              <div className="p-md text-on-surface-variant">No recent tasks found.</div>
            ) : (
              recentTasks.map(task => (
                <div key={task.id} className="p-md border-b border-outline-variant hover:bg-primary-fixed/30 transition-colors cursor-pointer group">
                  <div className="flex justify-between items-start mb-sm">
                    <div>
                      <h4 className="font-headline-md text-headline-md text-on-surface">{task.title}</h4>
                      <span className="font-label-sm text-label-sm text-on-surface-variant font-mono mt-1 block">ID: {task.id.slice(0,8)}</span>
                    </div>
                    <span className={`font-label-sm text-label-sm px-2 py-1 rounded border flex items-center gap-1 ${task.status === 'completed' ? 'bg-surface-variant text-on-surface-variant border-outline-variant' : 'bg-primary-fixed text-on-primary-fixed border-primary-fixed-dim'}`}>
                      {task.status === 'running' && <span className="w-2 h-2 rounded-full bg-primary pulse-indicator block"></span>}
                      {task.status}
                    </span>
                  </div>
                  <div className="flex items-center text-on-surface-variant font-label-md text-label-md mb-sm overflow-hidden">
                    <span className="flex items-center gap-1 text-primary">
                      <span className="material-symbols-outlined text-[16px]">smart_toy</span> Agent Work
                    </span>
                  </div>
                  <div className="w-full bg-surface-variant h-1 rounded-full overflow-hidden">
                    <div className="bg-primary h-full" style={{ width: task.status === 'completed' ? '100%' : '40%' }}></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Quick Actions Feed (Col 4) */}
        <div className="col-span-4 bg-surface-container-lowest border border-outline-variant rounded flex flex-col">
          <div className="bg-surface-container-low border-b border-outline-variant p-sm px-md">
            <h3 className="font-headline-md text-headline-md text-on-surface">Quick Actions</h3>
          </div>
          <div className="p-md flex flex-col gap-md">
            <Link to="/workspace" className="flex items-center gap-sm p-sm rounded bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container transition-colors font-bold text-center justify-center">
              <span className="material-symbols-outlined">add</span> New AI Task
            </Link>
            <Link to="/approvals" className="flex items-center gap-sm p-sm rounded border border-outline text-on-surface hover:bg-surface-variant transition-colors justify-center font-bold">
              <span className="material-symbols-outlined">fact_check</span> Review Approvals
            </Link>
            <Link to="/workflows" className="flex items-center gap-sm p-sm rounded border border-outline text-on-surface hover:bg-surface-variant transition-colors justify-center font-bold">
              <span className="material-symbols-outlined">account_tree</span> Browse Templates
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
