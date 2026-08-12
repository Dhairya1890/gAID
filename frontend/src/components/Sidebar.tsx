import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAppStore } from '../store/app-store';
import './Sidebar.css';

const Sidebar: React.FC = () => {
  const { user } = useAppStore();

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="logo-container">
          <div className="logo-icon">G</div>
          <span className="logo-text">GovFlow AI</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`} end>
          <span className="nav-icon">📊</span>
          <span className="nav-label">Dashboard</span>
        </NavLink>
        <NavLink to="/workspace" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">✨</span>
          <span className="nav-label">Workspace</span>
        </NavLink>
        <NavLink to="/tasks" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">📋</span>
          <span className="nav-label">Tasks</span>
        </NavLink>
        <NavLink to="/approvals" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">✓</span>
          <span className="nav-label">Approvals</span>
          <span className="nav-badge">3</span>
        </NavLink>
        <NavLink to="/documents" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">📄</span>
          <span className="nav-label">Documents</span>
        </NavLink>
        <NavLink to="/workflows" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">⚡</span>
          <span className="nav-label">Workflows</span>
        </NavLink>
        <NavLink to="/audit" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
          <span className="nav-icon">🔍</span>
          <span className="nav-label">Audit Logs</span>
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <NavLink to="/settings" className="nav-item settings-link">
          <span className="nav-icon">⚙️</span>
          <span className="nav-label">Settings</span>
        </NavLink>
        <div className="user-profile">
          <div className="user-avatar">PS</div>
          <div className="user-info">
            <div className="user-name">{user?.name || 'Priyanka Shahani'}</div>
            <div className="user-role">{user?.role || 'Senior Officer, Procurement'}</div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
