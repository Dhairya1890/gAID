import { Tool } from '../types';
import db from '../../db/database';
import { v4 as uuidv4 } from 'uuid';

export const CreateDocumentTool: Tool = {
  name: 'create_document',
  description: 'Create a new document in the system.',
  inputSchema: { type: 'object', properties: { title: { type: 'string' }, content: { type: 'string' }, type: { type: 'string' } }, required: ['title', 'content'] },
  outputSchema: { type: 'object' },
  riskLevel: 'MEDIUM',
  async execute(input: any, context: any) {
    const id = uuidv4();
    db.prepare('INSERT INTO documents (id, title, content, type, department, created_by) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, input.title, input.content, input.type || 'Draft', 'General', context.userId || 'system');
    return { id, title: input.title, status: 'created' };
  }
};
