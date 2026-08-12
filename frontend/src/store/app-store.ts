import { create } from 'zustand';

interface User {
  id: string;
  name: string;
  role: string;
  department: string;
}

interface Step {
  id: string;
  agentName: string;
  status: 'waiting' | 'active' | 'completed' | 'error';
  activity: string;
  output?: any;
  timeTakenMs?: number;
  toolsUsed?: string[];
}

interface AppState {
  user: User | null;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;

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
}

export const useAppStore = create<AppState>((set) => ({
  user: {
    id: '1',
    name: 'Priyanka Shahani',
    role: 'Senior Officer, Procurement',
    department: 'Procurement'
  },
  isAuthenticated: true,
  setUser: (user) => set({ user, isAuthenticated: !!user }),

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
}));
