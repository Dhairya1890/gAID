import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/database';

const router = Router();

router.get('/', (req, res) => {
  const documents = db.prepare('SELECT * FROM documents ORDER BY created_at DESC').all();
  const kbDocs = db.prepare('SELECT * FROM knowledge_base ORDER BY created_at DESC').all();
  res.json([...documents, ...kbDocs]);
});

router.get('/:id', (req, res) => {
  const { id } = req.params;
  let doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(id);
  if (!doc) {
    doc = db.prepare('SELECT * FROM knowledge_base WHERE id = ?').get(id);
  }
  
  if (!doc) return res.status(404).json({ error: 'Document not found' });
  res.json(doc);
});

router.post('/', (req, res) => {
  const { title, content, type, department, tags } = req.body;
  const id = uuidv4();
  
  db.prepare(`
    INSERT INTO documents (id, title, content, type, department, tags, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, title, content, type, department, tags, 'user-1');
  
  res.json({ id, title });
});

export default router;
