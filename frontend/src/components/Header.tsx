import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAppStore } from '../store/app-store';

const Header: React.FC = () => {
  const location = useLocation();
  const { isSidebarOpen, toggleSidebar } = useAppStore();
  
  const getPageTitle = () => {
    switch (location.pathname) {
      case '/': return 'DASHBOARD / OVERVIEW';
      case '/workspace': return 'WORKSPACE / AI AGENTS';
      case '/tasks': return 'WORKSPACE / TASK HISTORY';
      case '/approvals': return 'APPROVALS / PROCUREMENT';
      case '/documents': return 'KNOWLEDGE BASE / DOCUMENTS';
      case '/workflows': return 'WORKFLOWS / TEMPLATES';
      case '/audit': return 'SYSTEM / AUDIT LOGS';
      case '/settings': return 'SYSTEM / SETTINGS';
      default: return 'GOVFLOW AI';
    }
  };

  return (
    <header 
      className={`bg-surface dark:bg-surface-dim top-0 sticky z-40 border-b border-outline-variant dark:border-outline flex justify-between items-center px-margin-desktop py-md transition-all duration-300 ${isSidebarOpen ? 'ml-[280px] w-[calc(100%-280px)]' : 'ml-0 w-full'}`} 
      id="header"
    >
      <div className="flex items-center gap-sm">
        <button 
          id="sidebar-toggle" 
          onClick={toggleSidebar} 
          className="text-on-surface hover:text-primary transition-colors focus:outline-none flex items-center justify-center mr-sm"
        >
          <span className="material-symbols-outlined" data-icon="menu">menu</span>
        </button>
        <span className="font-label-sm text-label-sm font-semibold text-on-surface-variant uppercase tracking-widest">
          {getPageTitle()}
        </span>
      </div>
      <div className="flex items-center gap-md">
        {/* Intentionally left blank to match the minimalist reference design and user request */}
      </div>
    </header>
  );
};

export default Header;
