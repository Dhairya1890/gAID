import { Tool } from '../types';

export const RequestApprovalTool: Tool = {
  name: 'request_approval',
  description: 'Request human approval for a specific action or document.',
  inputSchema: { type: 'object', properties: { reason: { type: 'string' } }, required: ['reason'] },
  outputSchema: { type: 'object' },
  riskLevel: 'HIGH',
  async execute(input: any, context: any) {
    // Will be intercepted by workflow engine
    return { status: 'pending_approval', reason: input.reason };
  }
};
