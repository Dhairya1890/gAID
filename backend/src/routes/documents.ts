import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import db from '../db/database';
import { KnowledgeStore } from '../knowledge/store';
import { parseFileToText } from '../utils/file-parser';

const router = Router();

// Multer config — store to temp dir
const upload = multer({
  dest: path.join(process.cwd(), 'tmp_uploads'),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['.pdf', '.txt', '.csv', '.docx', '.xlsx', '.xls', '.pptx', '.ppt'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${ext}. Allowed: ${allowed.join(', ')}`));
    }
  }
});

// GET /api/documents — list all docs + knowledge base entries
router.get('/', async (req: Request, res: Response) => {
  try {
    const documents = await db`SELECT * FROM documents ORDER BY created_at DESC`;
    const kbDocs = await db`SELECT * FROM knowledge_base ORDER BY created_at DESC`;
    res.json([...documents, ...kbDocs]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/documents/:id — fetch a single document
router.get('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  let docs = await db`SELECT * FROM documents WHERE id = ${id}`;
  if (docs.length === 0) {
    docs = await db`SELECT * FROM knowledge_base WHERE id = ${id}`;
  }
  if (docs.length === 0) return res.status(404).json({ error: 'Document not found' });
  res.json(docs[0]);
});

// POST /api/documents — create raw text document (agent-created)
router.post('/', async (req: Request, res: Response) => {
  const { title, content, type, department, tags } = req.body;
  const id = uuidv4();
  await db`
    INSERT INTO documents (id, title, content, type, department, tags, created_by)
    VALUES (${id}, ${title}, ${content}, ${type}, ${department}, ${tags}, 'user-1')
  `;
  res.json({ id, title });
});

// PUT /api/documents/:id — edit an existing document
router.put('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { title, content, tags } = req.body;

  try {
    let docs = await db`SELECT * FROM documents WHERE id = ${id}`;
    let table = 'documents';
    
    if (docs.length === 0) {
      docs = await db`SELECT * FROM knowledge_base WHERE id = ${id}`;
      table = 'knowledge_base';
    }

    if (docs.length === 0) return res.status(404).json({ error: 'Document not found' });
    const doc = docs[0];

    const newTitle = title ?? doc.title;
    const newContent = content ?? doc.content;
    const newTags = tags ? (typeof tags === 'string' ? tags : JSON.stringify(tags)) : doc.tags;

    if (table === 'documents') {
      await db`UPDATE documents SET title = ${newTitle}, content = ${newContent}, tags = ${newTags} WHERE id = ${id}`;
    } else {
      await db`UPDATE knowledge_base SET title = ${newTitle}, content = ${newContent}, tags = ${newTags} WHERE id = ${id}`;
    }

    res.json({ success: true, id, title: newTitle });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/documents/:id/download — download document as file
router.get('/:id/download', async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    let docs = await db`SELECT * FROM documents WHERE id = ${id}`;
    if (docs.length === 0) {
      docs = await db`SELECT * FROM knowledge_base WHERE id = ${id}`;
    }
    if (docs.length === 0) return res.status(404).json({ error: 'Document not found' });
    
    const doc = docs[0];
    const type = doc.type?.toLowerCase() || 'txt';
    let mimeType = 'text/plain';
    let ext = '.txt';

    if (type.includes('csv')) {
      mimeType = 'text/csv';
      ext = '.csv';
    } else if (type.includes('md') || type.includes('markdown')) {
      mimeType = 'text/markdown';
      ext = '.md';
    } else if (type.includes('json')) {
      mimeType = 'application/json';
      ext = '.json';
    }

    const filename = `${doc.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}${ext}`;
    
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', mimeType);
    res.send(doc.content);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/documents/upload-file — file upload with parsing + embedding
router.post('/upload-file', upload.single('file'), async (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const { title, type, department, source } = req.body;
  const id = uuidv4();
  const filePath = req.file.path;

  try {
    // Parse file to text
    const content = await parseFileToText(filePath, req.file.mimetype, req.file.originalname);

    if (!content || content.trim().length === 0) {
      return res.status(422).json({ error: 'Could not extract any text from the uploaded file.' });
    }

    const docTitle = title || req.file.originalname.replace(/\.[^/.]+$/, '');
    const ext = path.extname(req.file.originalname).toUpperCase().replace('.', '');

    await KnowledgeStore.addDocument({
      id,
      title: docTitle,
      content,
      type: type || ext,
      department: department || 'General',
      source: source || req.file.originalname,
      tags: JSON.stringify([ext.toLowerCase(), 'upload'])
    });

    res.json({ id, title: docTitle, success: true, characters: content.length });
  } catch (err: any) {
    console.error('Upload processing failed:', err);
    res.status(500).json({ error: err.message });
  } finally {
    // Clean up temp file
    try { fs.unlinkSync(filePath); } catch {}
  }
});

// POST /api/documents/upload — legacy text-body upload
router.post('/upload', async (req: Request, res: Response) => {
  const { title, content, type, department, source, tags } = req.body;
  const id = uuidv4();
  try {
    await KnowledgeStore.addDocument({
      id,
      title,
      content,
      type: type || 'Upload',
      department: department || 'General',
      source: source || 'User Upload',
      tags: tags ? JSON.stringify(tags) : '[]'
    });
    res.json({ id, title, success: true });
  } catch (err: any) {
    console.error('Failed to upload document to KB:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
