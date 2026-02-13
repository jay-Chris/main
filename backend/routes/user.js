import express from 'express';
import getDatabase from '../db.js';
import { authMiddleware } from '../auth.js';

const router = express.Router();

// GET /me - return basic authenticated user info
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const db = await getDatabase();
    db.get('SELECT id, name, email, created_at, last_login FROM users WHERE id = ?', [req.userId], (err, user) => {
      if (err) return res.status(500).json({ error: 'Database error' });
      if (!user) return res.status(404).json({ error: 'User not found' });
      res.json({ id: user.id, email: user.email, username: user.name, created_at: user.created_at, last_login: user.last_login });
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
