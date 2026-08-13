import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/database';
import { requireAdmin } from './auth';

const router = Router();

// GET /api/departments — list all departments with member count
router.get('/', async (_req, res) => {
  try {
    const departments = await db`
      SELECT
        d.*,
        COUNT(u.id)::int AS member_count,
        h.name AS head_name
      FROM departments d
      LEFT JOIN users u ON u.department_id = d.id
      LEFT JOIN users h ON h.id = d.head_user_id
      GROUP BY d.id, h.name
      ORDER BY d.name ASC
    `;
    res.json(departments);
  } catch (err) {
    console.error('Failed to fetch departments:', err);
    res.status(500).json({ error: 'Failed to fetch departments' });
  }
});

// GET /api/departments/:id — single department with its members
router.get('/:id', async (req, res) => {
  try {
    const depts = await db`
      SELECT d.*, h.name AS head_name
      FROM departments d
      LEFT JOIN users h ON h.id = d.head_user_id
      WHERE d.id = ${req.params.id}
    `;
    if (!depts[0]) return res.status(404).json({ error: 'Department not found' });

    const members = await db`
      SELECT id, name, email, role, department
      FROM users
      WHERE department_id = ${req.params.id}
      ORDER BY name ASC
    `;

    res.json({ ...depts[0], members });
  } catch (err) {
    console.error('Failed to fetch department:', err);
    res.status(500).json({ error: 'Failed to fetch department' });
  }
});

// POST /api/departments — create a new department
router.post('/', requireAdmin, async (req, res) => {
  try {
    const { name, description, headUserId } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Department name is required' });

    // Check for duplicate name
    const existing = await db`SELECT id FROM departments WHERE name = ${name.trim()}`;
    if (existing.length > 0) return res.status(409).json({ error: 'A department with this name already exists' });

    const id = `dept-${uuidv4().split('-')[0]}`;
    const dept = await db`
      INSERT INTO departments (id, name, description, head_user_id)
      VALUES (${id}, ${name.trim()}, ${description || null}, ${headUserId || null})
      RETURNING *
    `;

    res.status(201).json(dept[0]);
  } catch (err) {
    console.error('Failed to create department:', err);
    res.status(500).json({ error: 'Failed to create department' });
  }
});

// PUT /api/departments/:id — update name, description, or head
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { name, description, headUserId } = req.body;
    const { id } = req.params;

    const existing = await db`SELECT id FROM departments WHERE id = ${id}`;
    if (!existing[0]) return res.status(404).json({ error: 'Department not found' });

    const updated = await db`
      UPDATE departments
      SET
        name         = COALESCE(${name || null}, name),
        description  = COALESCE(${description ?? null}, description),
        head_user_id = COALESCE(${headUserId || null}, head_user_id)
      WHERE id = ${id}
      RETURNING *
    `;

    res.json(updated[0]);
  } catch (err) {
    console.error('Failed to update department:', err);
    res.status(500).json({ error: 'Failed to update department' });
  }
});

// PUT /api/departments/:id/assign-user — assign a user to a department
router.put('/:id/assign-user', requireAdmin, async (req, res) => {
  try {
    const { userId } = req.body;
    const { id } = req.params;

    if (!userId) return res.status(400).json({ error: 'userId is required' });

    const dept = await db`SELECT id FROM departments WHERE id = ${id}`;
    if (!dept[0]) return res.status(404).json({ error: 'Department not found' });

    await db`UPDATE users SET department_id = ${id} WHERE id = ${userId}`;

    res.json({ success: true });
  } catch (err) {
    console.error('Failed to assign user:', err);
    res.status(500).json({ error: 'Failed to assign user to department' });
  }
});

// DELETE /api/departments/:id — delete a department (only if it has no members)
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const members = await db`SELECT COUNT(*) as count FROM users WHERE department_id = ${req.params.id}`;
    if (parseInt(members[0].count) > 0) {
      return res.status(409).json({ error: 'Cannot delete a department that has members. Reassign members first.' });
    }
    await db`DELETE FROM departments WHERE id = ${req.params.id}`;
    res.json({ success: true });
  } catch (err) {
    console.error('Failed to delete department:', err);
    res.status(500).json({ error: 'Failed to delete department' });
  }
});

export default router;
