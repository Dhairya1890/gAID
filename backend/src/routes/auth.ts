import { Router } from 'express';
import db from '../db/database';

const router = Router();

router.post('/login', (req, res) => {
  const { email } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  
  if (!user) {
    return res.status(401).json({ error: 'User not found' });
  }
  
  res.json({ token: 'mock-jwt-token', user });
});

router.get('/me', (req, res) => {
  const user = db.prepare('SELECT * FROM users LIMIT 1').get();
  res.json({ user });
});

export default router;
