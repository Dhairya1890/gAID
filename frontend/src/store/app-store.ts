import { create } from 'zustand';
import { apiClient } from '../api/client';

interface User {
  id: string;
  name: string;
  email?: string;
  role: string;
  department: string;
  permissions?: string[];
}

interface Step {
  id: string;
  agentName: string;
  status: 'waiting' | 'active' | 'completed' | 'error';
  activity: string;
  output?: any;
  streamedOutput?: string;
  timeTakenMs?: number;
  toolsUsed?: string[];
}

interface AppState {
  user: User | null;
  isAuthenticated: boolean;
  userLoading: boolean;
  setUser: (user: User | null) => void;
  loadUser: () => Promise<void>;

  activeTaskId: string | null;
  setActiveTaskId: (id: string | null) => void;

  activeWorkflow: {
    id: string | null;
    steps: Step[];
  };
  setWorkflowId: (id: string) => void;
  addStep: (step: Step) => void;
  updateStep: (id: string, updates: Partial<Step>) => void;
  clearWorkflow: () => void;

  pendingApproval: any | null;
  setPendingApproval: (approval: any) => void;
  clearApproval: () => void;

  isSidebarOpen: boolean;
  toggleSidebar: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  isAuthenticated: false,
  userLoading: true,

  setUser: (user) => set({ user, isAuthenticated: !!user }),

  loadUser: async () => {
    set({ userLoading: true });
    try {
      const data = await apiClient.getCurrentUser();
      if (data?.user) {
        set({ user: data.user, isAuthenticated: true });
      }
    } catch (err) {
      console.error('Failed to load user', err);
    } finally {
      set({ userLoading: false });
    }
  },

  activeTaskId: null,
  setActiveTaskId: (id) => set({ activeTaskId: id }),

  activeWorkflow: { id: null, steps: [] },
  setWorkflowId: (id) => set((state) => ({ activeWorkflow: { ...state.activeWorkflow, id } })),
  addStep: (step) => set((state) => ({
    activeWorkflow: { ...state.activeWorkflow, steps: [...state.activeWorkflow.steps, step] }
  })),
  updateStep: (id, updates) => set((state) => ({
    activeWorkflow: {
      ...state.activeWorkflow,
      steps: state.activeWorkflow.steps.map(s => s.id === id ? { ...s, ...updates } : s)
    }
  })),
  clearWorkflow: () => set({ activeWorkflow: { id: null, steps: [] }, activeTaskId: null }),

  pendingApproval: null,
  setPendingApproval: (approval) => set({ pendingApproval: approval }),
  clearApproval: () => set({ pendingApproval: null }),

  isSidebarOpen: true,
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
}));
