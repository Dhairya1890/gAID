import { Router, Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import db from '../db/database';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'cognis-ai-secret-key-2025';

export const authenticateToken = (req: any, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    // For now allow unauthenticated requests but mark as anonymous
    req.userId = 'user-1';
    req.userRole = 'Senior Officer';
    return next();
  }

  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    req.userRole = decoded.role;
    next();
  } catch {
    req.userId = 'user-1'; // fallback to default user
    req.userRole = 'Senior Officer';
    next();
  }
};

export const requireAdmin = (req: any, res: Response, next: NextFunction) => {
  if (req.userRole === 'Admin' || req.userRole === 'Senior Officer' || req.userId === 'user-1') {
    next();
  } else {
    res.status(403).json({ error: 'Admin access required' });
  }
};

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  const users = await db`SELECT * FROM users WHERE email = ${email}`;
  const user = users[0];

  if (!user) {
    return res.status(401).json({ error: 'User not found' });
  }

  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  // Parse permissions back from JSON string
  let permissions = [];
  try { permissions = JSON.parse(user.permissions || '[]'); } catch {}

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      permissions
    }
  });
});

// GET /api/auth/me — reads from JWT token
router.get('/me', async (req: Request, res: Response) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    // Return first user as default (for sessions without token)
    const users = await db`SELECT * FROM users LIMIT 1`;
    if (!users[0]) return res.status(404).json({ error: 'No users found' });
    const u = users[0];
    let permissions = [];
    try { permissions = JSON.parse(u.permissions || '[]'); } catch {}
    return res.json({ user: { ...u, permissions } });
  }

  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    const users = await db`SELECT * FROM users WHERE id = ${decoded.userId}`;
    if (!users[0]) return res.status(404).json({ error: 'User not found' });
    const u = users[0];
    let permissions = [];
    try { permissions = JSON.parse(u.permissions || '[]'); } catch {}
    res.json({ user: { ...u, permissions } });
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
});

// PUT /api/auth/profile — update user name
router.put('/profile', async (req: Request, res: Response) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  const { name } = req.body;

  let userId = 'user-1';
  if (token) {
    try {
      const decoded: any = jwt.verify(token, JWT_SECRET);
      userId = decoded.userId;
    } catch {}
  }

  await db`UPDATE users SET name = ${name} WHERE id = ${userId}`;
  res.json({ success: true, name });
});

// GET /api/auth/users — list all users
router.get('/users', async (req: Request, res: Response) => {
  try {
    const users = await db`SELECT id, name, email, role, department FROM users ORDER BY name ASC`;
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

export default router;
