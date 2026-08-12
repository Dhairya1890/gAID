export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface Permission {
  action: string;
  resource: string;
}

export interface PermissionCheck {
  userId: string;
  agentId: string;
  action: string;
  resource?: string;
}

export interface PermissionResult {
  allowed: boolean;
  reason?: string;
  requiresApproval: boolean;
  riskLevel: RiskLevel;
}
