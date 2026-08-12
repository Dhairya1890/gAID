export interface Tool {
  name: string;
  description: string;
  inputSchema: any;
  outputSchema: any;
  requiredPermission?: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  execute(input: any, context: any): Promise<any>;
}
