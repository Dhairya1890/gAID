import db from '../db/database';

export class KnowledgeStore {
  static search(query: string) {
    const q = `%${query}%`;
    return db.prepare('SELECT * FROM knowledge_base WHERE title LIKE ? OR content LIKE ?').all(q, q);
  }

  static getDocument(id: string) {
    return db.prepare('SELECT * FROM knowledge_base WHERE id = ?').get(id);
  }

  static addDocument(doc: { id: string, title: string, content: string, type: string, department: string, source: string, tags: string }) {
    db.prepare(\`
      INSERT INTO knowledge_base (id, title, content, type, department, source, tags)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    \`).run(doc.id, doc.title, doc.content, doc.type, doc.department, doc.source, doc.tags);
  }
}
