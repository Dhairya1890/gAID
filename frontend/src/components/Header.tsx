import React from 'react';
import { useLocation } from 'react-router-dom';
import './Header.css';

const Header: React.FC = () => {
  const location = useLocation();
  
  const getPageTitle = () => {
    switch (location.pathname) {
      case '/': return 'Dashboard';
      case '/workspace': return 'AI Workspace';
      case '/tasks': return 'Task History';
      case '/approvals': return 'Pending Approvals';
      case '/documents': return 'Knowledge Base';
      case '/workflows': return 'Workflow Templates';
      case '/audit': return 'Audit Logs';
      case '/settings': return 'Settings';
      default: return 'GovFlow AI';
    }
  };

  return (
    <header className="header">
      <div className="header-left">
        <h1 className="page-title">{getPageTitle()}</h1>
      </div>
      <div className="header-right">
        <div className="search-container">
          <span className="search-icon">🔍</span>
          <input type="text" placeholder="Search tasks, documents..." className="search-input" />
        </div>
        <button className="notification-btn">
          <span className="notification-icon">🔔</span>
          <span className="notification-dot"></span>
        </button>
      </div>
    </header>
  );
};

export default Header;
