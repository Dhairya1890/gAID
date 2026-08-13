import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAppStore } from '../store/app-store';

const Sidebar: React.FC = () => {
  const { user, isSidebarOpen } = useAppStore();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token) return;

    const fetchPendingCount = async () => {
      try {
        const response = await fetch('http://localhost:3001/api/approvals', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          const count = data.filter((a: any) => a.status === 'pending').length;
          setPendingCount(count);
        }
      } catch (err) {
        // silently ignore error on sidebar
      }
    };

    fetchPendingCount();
    const interval = setInterval(fetchPendingCount, 15000);
    return () => clearInterval(interval);
  }, [user]);

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-sm px-sm py-xs rounded-lg transition-colors ${
      isActive
        ? 'bg-primary text-on-primary font-bold opacity-100'
        : 'text-surface/70 hover:bg-surface/10 hover:text-surface'
    }`;

  const isAdmin = user?.role === 'Admin' || user?.role === 'Senior Officer' || user?.id === 'user-1';

  return (
    <nav
      className={`bg-on-surface text-surface font-body-sm text-body-sm label:font-label-md text-label-md w-[280px] h-screen fixed left-0 top-0 border-r border-outline-variant flat no shadows flex flex-col p-sm gap-xs z-50 transition-transform duration-300 ${
        !isSidebarOpen ? '-translate-x-full' : ''
      }`}
      id="sidebar"
    >
      <div className="px-sm py-md mb-md border-b border-surface-variant/20">
        <h1 className="font-headline-md text-headline-md font-bold text-inverse-on-surface dark:text-on-surface">Cognis AI</h1>
        <p className="font-label-sm text-label-sm text-inverse-on-surface/60 uppercase mt-1 tracking-wider">
          Institutional Workforce
        </p>
      </div>
      <div className="flex-1 overflow-y-auto flex flex-col gap-1">
        <NavLink to="/" className={navItemClass} end>
          <span className="material-symbols-outlined text-[20px]">dashboard</span>
          Overview
        </NavLink>
        <NavLink to="/chat" className={navItemClass}>
          <span className="material-symbols-outlined text-[20px]">forum</span>
          Chat
        </NavLink>
        <NavLink to="/workspace" className={navItemClass}>
          <span className="material-symbols-outlined text-[20px]">smart_toy</span>
          AI Workforce
        </NavLink>
        {isAdmin && (
          <NavLink to="/workflows" className={navItemClass}>
            <span className="material-symbols-outlined text-[20px]">account_tree</span>
            Workflows
          </NavLink>
        )}
        <NavLink to="/tasks" className={navItemClass}>
          <span className="material-symbols-outlined text-[20px]">assignment</span>
          Tasks
        </NavLink>
        <NavLink to="/documents" className={navItemClass}>
          <span className="material-symbols-outlined text-[20px]">description</span>
          Documents
        </NavLink>
        <NavLink to="/approvals" className={navItemClass}>
          <span className="material-symbols-outlined text-[20px]">fact_check</span>
          Approvals
          {pendingCount > 0 && <span className="ml-auto bg-error text-on-error rounded-full px-2 py-0.5 text-xs">{pendingCount}</span>}
        </NavLink>
        {isAdmin && (
          <NavLink to="/audit" className={navItemClass}>
            <span className="material-symbols-outlined text-[20px]">history</span>
            Audit Logs
          </NavLink>
        )}
      </div>
      <div className="mt-auto border-t border-surface-variant/20 pt-sm">
        <NavLink to="/settings" className={navItemClass}>
          <span className="material-symbols-outlined text-[20px]">
            {isAdmin ? 'admin_panel_settings' : 'settings'}
          </span>
          {isAdmin ? (user?.name || 'Admin Panel') : 'Settings'}
        </NavLink>
      </div>
    </nav>
  );
};

export default Sidebar;
