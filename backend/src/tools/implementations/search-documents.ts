import { Tool } from '../types';
import { KnowledgeStore } from '../../knowledge/store';

export const SearchDocumentsTool: Tool = {
  name: 'search_documents',
  description: 'Search the knowledge base for documents based on a query.',
  inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
  outputSchema: { type: 'array' },
  riskLevel: 'LOW',
  async execute(input: { query: string }, context: any) {
    return KnowledgeStore.search(input.query);
  }
};
