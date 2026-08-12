import { Tool } from '../types';
import db from '../../db/database';

export const ReadFileTool: Tool = {
  name: 'read_file',
  description: 'Read a document by its ID from the knowledge base or documents table.',
  inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
  outputSchema: { type: 'object' },
  riskLevel: 'LOW',
  async execute(input: any, context: any) {
    // Search both documents and knowledge_base tables
    let result = await db`SELECT id, title, content, type, department FROM documents WHERE id = ${input.id}`;
    if (result.length === 0) {
      result = await db`SELECT id, title, content, type, department FROM knowledge_base WHERE id = ${input.id}`;
    }
    if (result.length === 0) {
      return { error: `Document with id '${input.id}' not found.` };
    }
    return result[0];
  }
};
