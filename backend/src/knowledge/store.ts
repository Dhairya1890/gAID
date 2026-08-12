import db from '../db/database';
import { semanticSearch, initRAG } from './rag';
import { Document } from '@langchain/core/documents';

export class KnowledgeStore {
  static async search(query: string) {
    try {
      const results = await semanticSearch(query);
      if (results && results.length > 0) {
        return results;
      }
    } catch (err) {
      console.warn("Semantic search failed, falling back to LIKE query:", err);
    }
    
    // Fallback to basic LIKE query
    const q = `%${query}%`;
    return db`SELECT * FROM knowledge_base WHERE title ILIKE ${q} OR content ILIKE ${q}`;
  }

  static async getDocument(id: string) {
    const result = await db`SELECT * FROM knowledge_base WHERE id = ${id}`;
    return result[0];
  }

  static async addDocument(doc: { id: string, title: string, content: string, type: string, department: string, source: string, tags: string }) {
    await db`
      INSERT INTO knowledge_base (id, title, content, type, department, source, tags)
      VALUES (${doc.id}, ${doc.title}, ${doc.content}, ${doc.type}, ${doc.department}, ${doc.source}, ${doc.tags})
    `;
    
    // Add to vector store
    await initRAG();
    const lcDoc = new Document({
      pageContent: `Title: ${doc.title}\n\n${doc.content}`,
      metadata: { id: doc.id, title: doc.title }
    });
    const { getVectorStore } = require('./rag');
    const vs = getVectorStore();
    if (vs) {
      await vs.addDocuments([lcDoc]);
    }
  }
}
