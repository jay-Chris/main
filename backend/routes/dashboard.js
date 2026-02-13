import express from 'express';
import getDatabase from '../db.js';
import { authMiddleware } from '../auth.js';

const router = express.Router();

// Protected dashboard route
router.get('/dashboard', authMiddleware, async (req, res) => {
  try {
    const db = await getDatabase();

    db.get(
      'SELECT id, name, email, created_at, last_login FROM users WHERE id = ?',
      [req.userId],
      (err, user) => {
        if (err || !user) {
          return res.status(404).json({ error: 'User not found' });
        }

        // Try to get todos count (Laravel table). If not present, fall back to activity_logs count.
        db.get('SELECT COUNT(*) as count FROM todos WHERE user_id = ?', [req.userId], (todoErr, todoCountRow) => {
          if (todoErr) {
            // Fallback to activity_logs
            db.get('SELECT COUNT(*) as count FROM activity_logs WHERE user_id = ?', [req.userId], (actErr, activityResult) => {
              if (actErr) return res.status(500).json({ error: 'Database error' });

              // Fetch recent activities from activity_logs
              db.all('SELECT id, action, created_at FROM activity_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 5', [req.userId], (err, activities) => {
                if (err) return res.status(500).json({ error: 'Database error' });

                res.json({
                  user: { id: user.id, email: user.email, username: user.name, lastLogin: user.last_login },
                  stats: {
                    activityCount: activityResult?.count || 0,
                    lastLogin: user.last_login || 'Never logged in before',
                    accountCreated: user.created_at,
                    usageSummary: 'Active user',
                    recentActivities: activities || []
                  }
                });
              });
            });
          } else {
            // We have todos table available
            const todoCount = todoCountRow?.count || 0;

            // Fetch recent todos as recent activities
            db.all('SELECT id, title, created_at FROM todos WHERE user_id = ? ORDER BY created_at DESC LIMIT 5', [req.userId], (err, todos) => {
              if (err) {
                return res.status(500).json({ error: 'Database error' });
              }

              const activities = (todos || []).map(t => ({ id: `todo-${t.id}`, action: `Todo: ${t.title}`, created_at: t.created_at }));

              res.json({
                user: { id: user.id, email: user.email, username: user.name, lastLogin: user.last_login },
                stats: {
                  activityCount: todoCount,
                  lastLogin: user.last_login || 'Never logged in before',
                  accountCreated: user.created_at,
                  usageSummary: 'You have ' + todoCount + ' todos',
                  recentActivities: activities
                }
              });
            });
          }
        });
      }
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// -------------------------
// Todos API (CRUD) — used by frontend
// -------------------------

// List todos for authenticated user
router.get('/todos', authMiddleware, async (req, res) => {
  try {
    const db = await getDatabase();
    db.all('SELECT id, title, description, completed, priority, due_date, labels, subtasks, created_at, updated_at FROM todos WHERE user_id = ? ORDER BY created_at DESC', [req.userId], (err, rows) => {
      if (err) return res.status(500).json({ error: 'Database error' });
      // Map column names to expected JSON keys (backend expects snake_case)
      const mapped = (rows || []).map(r => ({
        id: r.id,
        title: r.title,
        description: r.description,
        completed: !!r.completed,
        priority: r.priority,
        due_date: r.due_date,
        labels: r.labels ? (() => { try { return JSON.parse(r.labels); } catch { return [] } })() : [],
        subtasks: r.subtasks ? (() => { try { return JSON.parse(r.subtasks); } catch { return [] } })() : [],
        created_at: r.created_at,
        updated_at: r.updated_at
      }));
      res.json(mapped);
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new todo
router.post('/todos', authMiddleware, async (req, res) => {
  try {
    const { title, description, completed, priority, due_date } = req.body || {};
    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(422).json({ message: 'The title field is required.' });
    }
    const db = await getDatabase();
    const completedFlag = completed ? 1 : 0;
    const labelsStr = req.body.labels ? JSON.stringify(req.body.labels) : null;
    const subtasksStr = req.body.subtasks ? JSON.stringify(req.body.subtasks) : null;
    db.run(
      'INSERT INTO todos (user_id, title, description, completed, priority, due_date, labels, subtasks, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)',
      [req.userId, title.trim(), description || null, completedFlag, priority || 'normal', due_date || null, labelsStr, subtasksStr],
      function (err) {
        if (err) return res.status(500).json({ error: 'Database error' });
        db.get('SELECT id, title, description, completed, priority, due_date, labels, subtasks, created_at, updated_at FROM todos WHERE id = ?', [this.lastID], (err, row) => {
          if (err || !row) return res.status(500).json({ error: 'Database error' });
          res.status(201).json({
            id: row.id,
            title: row.title,
            description: row.description,
            completed: !!row.completed,
            priority: row.priority,
            due_date: row.due_date,
            labels: row.labels ? (() => { try { return JSON.parse(row.labels); } catch { return [] } })() : [],
            subtasks: row.subtasks ? (() => { try { return JSON.parse(row.subtasks); } catch { return [] } })() : [],
            created_at: row.created_at,
            updated_at: row.updated_at
          });
        });
      }
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update a todo
router.put('/todos/:id', authMiddleware, async (req, res) => {
  try {
    const id = req.params.id;
    const { title, description, completed, priority, due_date, labels, subtasks } = req.body || {};
    const db = await getDatabase();
    db.get('SELECT * FROM todos WHERE id = ?', [id], (err, row) => {
      if (err) return res.status(500).json({ error: 'Database error' });
      if (!row) return res.status(404).json({ error: 'Todo not found' });
      if (row.user_id !== req.userId) return res.status(403).json({ error: 'Forbidden' });
      const completedFlag = typeof completed === 'boolean' ? (completed ? 1 : 0) : row.completed;
      const labelsStr = typeof labels !== 'undefined' ? JSON.stringify(labels) : row.labels;
      const subtasksStr = typeof subtasks !== 'undefined' ? JSON.stringify(subtasks) : row.subtasks;
      db.run(
        'UPDATE todos SET title = ?, description = ?, completed = ?, priority = ?, due_date = ?, labels = ?, subtasks = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [title ?? row.title, description ?? row.description, completedFlag, priority ?? row.priority, due_date ?? row.due_date, labelsStr, subtasksStr, id],
        function (err) {
          if (err) return res.status(500).json({ error: 'Database error' });
          db.get('SELECT id, title, description, completed, priority, due_date, labels, subtasks, created_at, updated_at FROM todos WHERE id = ?', [id], (err, updated) => {
            if (err || !updated) return res.status(500).json({ error: 'Database error' });
            res.json({
              id: updated.id,
              title: updated.title,
              description: updated.description,
              completed: !!updated.completed,
              priority: updated.priority,
              due_date: updated.due_date,
              labels: updated.labels ? (() => { try { return JSON.parse(updated.labels); } catch { return [] } })() : [],
              subtasks: updated.subtasks ? (() => { try { return JSON.parse(updated.subtasks); } catch { return [] } })() : [],
              created_at: updated.created_at,
              updated_at: updated.updated_at
            });
          });
        }
      );
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete a todo
router.delete('/todos/:id', authMiddleware, async (req, res) => {
  try {
    const id = req.params.id;
    const db = await getDatabase();
    db.get('SELECT * FROM todos WHERE id = ?', [id], (err, row) => {
      if (err) return res.status(500).json({ error: 'Database error' });
      if (!row) return res.status(404).json({ error: 'Todo not found' });
      if (row.user_id !== req.userId) return res.status(403).json({ error: 'Forbidden' });
      db.run('DELETE FROM todos WHERE id = ?', [id], function (err) {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.status(204).send();
      });
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
