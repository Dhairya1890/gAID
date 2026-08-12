import { Tool } from '../types';
import db from '../../db/database';

export const ReadFileTool: Tool = {
  name: 'read_file',
  description: 'Read a document or file by ID.',
  inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
  outputSchema: { type: 'object' },
  riskLevel: 'LOW',
  async execute(input: any, context: any) {
    return db.prepare('SELECT * FROM documents WHERE id = ?').get(input.id) || { error: 'Not found' };
  }
};
