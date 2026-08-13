import db from '../db/database';
import { PermissionCheck, PermissionResult, RiskLevel } from './types';

export class PermissionEngine {
  static async check(check: PermissionCheck): Promise<PermissionResult> {
    const users = await db`SELECT permissions FROM users WHERE id = ${check.userId}`;
    const user = users[0];
    
    if (!user) {
      return { allowed: false, reason: 'User not found', requiresApproval: false, riskLevel: 'LOW' };
    }

    const perms = JSON.parse(user.permissions || '[]');
    let riskLevel: RiskLevel = 'LOW';
    let requiresApproval = false;

    // A real implementation would do more thorough checking
    if (check.action.includes('delete') || check.action.includes('approve')) {
      riskLevel = 'HIGH';
      requiresApproval = true;
    } else if (check.action.includes('create') || check.action.includes('update')) {
      riskLevel = 'MEDIUM';
    }

    // Check if user has permission
    const hasPerm = perms.some((p: string) => {
      if (p === '*') return true;
      const [pAction, pResource] = p.split(':');
      if (check.action === pAction && (!pResource || check.resource === pResource)) return true;
      return false;
    });

    if (!hasPerm) {
      return { allowed: false, reason: 'User lacks permission', requiresApproval: false, riskLevel };
    }

    return { allowed: true, requiresApproval, riskLevel };
  }
}
