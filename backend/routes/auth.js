import express from 'express';
import bcrypt from 'bcryptjs';
import getDatabase from '../db.js';
import { generateToken, verifyToken } from '../auth.js';

const router = express.Router();

// Helper for registration logic
async function handleRegister(req, res) {
  try {
    const { name, email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const displayName = name || email.split('@')[0] || 'User';

    const db = await getDatabase();
    const hashedPassword = await bcrypt.hash(password, 10);

    db.run(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
      [displayName, email, hashedPassword],
      function (err) {
        if (err) {
          if (err.message.includes('UNIQUE')) {
            return res.status(400).json({ error: 'Email already exists' });
          }
          return res.status(500).json({ error: 'Database error' });
        }

        const token = generateToken(this.lastID);

        // Log registration activity
        db.run(
          'INSERT INTO activity_logs (user_id, action) VALUES (?, ?)',
          [this.lastID, 'Registered'],
          (err) => { if (err) console.error('Failed to log activity', err); }
        );

        res.status(201).json({
          message: 'User registered successfully',
          userId: this.lastID,
          email,
          username: displayName,
          token
        });
      }
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// Register (legacy /register and alias /signup)
router.post('/register', handleRegister);
router.post('/signup', handleRegister);

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const db = await getDatabase();

    db.get('SELECT id, name, password FROM users WHERE email = ?', [email], async (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);

      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      // Update last login
      db.run('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);

      // Log login activity
      db.run(
        'INSERT INTO activity_logs (user_id, action) VALUES (?, ?)',
        [user.id, 'Logged in'],
        (err) => { if (err) console.error('Failed to log activity', err); }
      );

      const token = generateToken(user.id);
      res.json({
        message: 'Login successful',
        userId: user.id,
        email,
        username: user.name,
        token
      });
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /me - convenient alias for client to fetch authenticated user info
router.get('/me', async (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    const decoded = verifyToken(token);
    const userId = decoded.userId;
    const db = await getDatabase();
    db.get('SELECT id, name, email, created_at, last_login FROM users WHERE id = ?', [userId], (err, user) => {
      if (err) return res.status(500).json({ error: 'Database error' });
      if (!user) return res.status(404).json({ error: 'User not found' });
      res.json({ id: user.id, email: user.email, username: user.name, created_at: user.created_at, last_login: user.last_login });
    });
  } catch (e) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
});

export default router;
