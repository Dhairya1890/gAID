import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { Document } from "@langchain/core/documents";
import db from '../db/database';

class SimpleMemoryVectorStore {
  documents: { doc: Document, embedding: number[] }[] = [];
  constructor(private embeddings: GoogleGenerativeAIEmbeddings) {}

  async addDocuments(docs: Document[]) {
    const vectors = await this.embeddings.embedDocuments(docs.map(d => d.pageContent));
    for (let i = 0; i < docs.length; i++) {
      this.documents.push({ doc: docs[i], embedding: vectors[i] });
    }
  }

  async similaritySearch(query: string, limit = 3): Promise<Document[]> {
    const queryEmbedding = await this.embeddings.embedQuery(query);
    
    const cosineSim = (A: number[], B: number[]) => {
      let dotproduct = 0, mA = 0, mB = 0;
      for(let i = 0; i < A.length; i++){
          dotproduct += (A[i] * B[i]);
          mA += (A[i]*A[i]);
          mB += (B[i]*B[i]);
      }
      return dotproduct / (Math.sqrt(mA) * Math.sqrt(mB));
    };

    const scored = this.documents.map(d => ({
      doc: d.doc,
      score: cosineSim(queryEmbedding, d.embedding)
    }));

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit).map(s => s.doc);
  }
}

let vectorStore: SimpleMemoryVectorStore | null = null;

export async function initRAG() {
  if (vectorStore) return;
  
  let embeddings: any;
  const provider = process.env.LLM_PROVIDER || 'google';
  
  if (process.env.GOOGLE_API_KEY) {
    embeddings = new GoogleGenerativeAIEmbeddings({
      model: "gemini-embedding-2", 
    });
  } else {
    console.warn("Using mock embeddings because GOOGLE_API_KEY is missing");
    embeddings = {
      embedQuery: async (q: string) => new Array(768).fill(0.1),
      embedDocuments: async (docs: string[]) => docs.map(() => new Array(768).fill(0.1))
    };
  }

  vectorStore = new SimpleMemoryVectorStore(embeddings);

  // Load knowledge base documents — store department in metadata for scoping
  const docs = await db`SELECT id, title, content, department FROM knowledge_base`;
  
  const lcDocs = docs.map(d => new Document({
    pageContent: `Title: ${d.title}\n\n${d.content}`,
    metadata: { id: d.id, title: d.title, department: d.department || 'shared' }
  }));

  if (lcDocs.length > 0) {
    await vectorStore.addDocuments(lcDocs);
  }
}

/**
 * Semantic search with optional department scoping.
 * Strategy:
 *   1. Search documents matching the department first (dept-specific KB)
 *   2. If fewer than `limit` results found, backfill from shared/cross-dept docs
 * This ensures department agents get contextually relevant docs while still
 * having access to shared policies when the dept KB is sparse.
 */
export async function semanticSearch(query: string, limit = 3, departmentName?: string) {
  if (!vectorStore) await initRAG();
  if (!vectorStore) return [];

  const results = await vectorStore.similaritySearch(query, limit * 3); // over-fetch to allow filtering

  if (departmentName) {
    // Split into dept-specific and shared/other docs
    const deptDocs    = results.filter(r => r.metadata.department?.toLowerCase() === departmentName.toLowerCase());
    const sharedDocs  = results.filter(r =>
      !r.metadata.department ||
      r.metadata.department.toLowerCase() === 'shared' ||
      r.metadata.department.toLowerCase() !== departmentName.toLowerCase()
    );

    // Prioritise dept docs, backfill with shared
    const merged = [...deptDocs, ...sharedDocs].slice(0, limit);

    return merged.map(r => ({
      id: r.metadata.id,
      title: r.metadata.title,
      department: r.metadata.department,
      relevantExcerpts: [r.pageContent.substring(0, 800)],
      relevance: 'HIGH'
    }));
  }

  return results.slice(0, limit).map(r => ({
    id: r.metadata.id,
    title: r.metadata.title,
    department: r.metadata.department,
    relevantExcerpts: [r.pageContent.substring(0, 800)],
    relevance: 'HIGH'
  }));
}

export function getVectorStore() {
  return vectorStore;
}
