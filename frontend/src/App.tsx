import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useAppStore } from './store/app-store';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import Workspace from './pages/Workspace';
import Tasks from './pages/Tasks';
import Approvals from './pages/Approvals';
import Documents from './pages/Documents';
import Workflows from './pages/Workflows';
import Chat from './pages/Chat';
import AuditLogs from './pages/AuditLogs';
import Settings from './pages/Settings';


function App() {
  const { loadUser, isSidebarOpen } = useAppStore();

  useEffect(() => {
    loadUser();
  }, []);
  
  return (
    <Router>
      <div className="flex bg-background min-h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col h-screen overflow-hidden transition-all duration-300">
          <Header />
          <main 
            className={`p-margin-desktop overflow-y-auto transition-all duration-300 flex-1 flex flex-col ${isSidebarOpen ? 'ml-[280px]' : 'ml-0'}`} 
            id="main-content"
          >
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/workspace" element={<Workspace />} />
              <Route path="/tasks" element={<Tasks />} />
              <Route path="/approvals" element={<Approvals />} />
              <Route path="/documents" element={<Documents />} />
              <Route path="/workflows" element={<Workflows />} />
              <Route path="/audit" element={<AuditLogs />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </main>
        </div>
      </div>
    </Router>
  );
}

export default App;
