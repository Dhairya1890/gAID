import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAppStore } from '../store/app-store';
import { apiClient } from '../api/client';

const Header: React.FC = () => {
  const location = useLocation();
  const { isSidebarOpen, toggleSidebar, user, loadUser } = useAppStore();
  const [showDropdown, setShowDropdown] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Fetch users for the switcher
    apiClient.getUsers().then(setUsersList).catch(() => {});
  }, []);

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
      default: return 'COGNIS AI';
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    if (showDropdown) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showDropdown]);

  const switchUser = async (email: string) => {
    if (user?.email === email) { setShowDropdown(false); return; }
    setSwitching(email);
    try {
      await apiClient.login(email);
      await loadUser();
      setShowDropdown(false);
      // Small delay to let Zustand state propagate before reload
      setTimeout(() => window.location.reload(), 100);
    } catch {
      alert('Failed to switch user. Please try again.');
    } finally {
      setSwitching(null);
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

      <div className="flex items-center gap-md relative" ref={dropdownRef}>
        <button
          className="flex items-center gap-2 bg-surface-container-low border border-outline-variant rounded-full px-3 py-1.5 hover:bg-surface-variant transition-colors"
          onClick={() => setShowDropdown(!showDropdown)}
        >
          <span className="material-symbols-outlined text-[18px]">account_circle</span>
          <span className="font-label-md text-on-surface">{user?.name || 'Login'}</span>
          <span className="material-symbols-outlined text-[16px]">arrow_drop_down</span>
        </button>

        {showDropdown && (
          <div className="absolute top-full right-0 mt-2 bg-surface-container-lowest border border-outline-variant rounded-lg shadow-lg w-[240px] py-2 z-50 overflow-hidden">
            <div className="px-3 py-2 border-b border-outline-variant mb-1">
              <span className="font-label-sm text-on-surface-variant uppercase tracking-wider block">Switch Account</span>
            </div>
            {usersList.length === 0 ? (
              <div className="px-3 py-2 font-body-sm text-on-surface-variant text-center">Loading users...</div>
            ) : usersList.map(u => {
              const isActive = user?.email === u.email;
              const isLoading = switching === u.email;
              return (
                <button
                  key={u.email}
                  className={`w-full text-left px-3 py-2.5 font-body-sm text-on-surface transition-colors flex items-center gap-3 ${isActive ? 'bg-primary/10' : 'hover:bg-surface-variant'}`}
                  onClick={() => switchUser(u.email)}
                  disabled={!!switching}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${isActive ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface'}`}>
                    {isLoading ? <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span> : (u.name || '?').charAt(0)}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-bold truncate">{u.name}</span>
                    <span className="text-on-surface-variant text-[11px] truncate">{u.role}</span>
                  </div>
                  {isActive && (
                    <span className="ml-auto material-symbols-outlined text-primary text-[18px]">check_circle</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
