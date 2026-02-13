import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
import fs from 'fs';

// Prefer using the Laravel app database if it exists so the backends share data
const laravelDbPath = path.join(__dirname, '..', 'todobackend', 'database.sqlite');
const localDbPath = path.join(__dirname, 'database.sqlite');
const dbPath = fs.existsSync(laravelDbPath) ? laravelDbPath : localDbPath;

let db = null;

const getDatabase = () => {
  return new Promise((resolve, reject) => {
    if (db) {
      resolve(db);
      return;
    }

    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Database connection failed:', err);
        reject(err);
      } else {
        console.log('Connected to SQLite database at', dbPath);
        initializeTables();
        resolve(db);
      }
    });

    db.configure('busyTimeout', 5000);
  });
};

const initializeTables = () => {
  db.serialize(() => {
    // If `users` table exists (Laravel), ensure it has a last_login column.
    db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='users'", (err, row) => {
      if (err) {
        console.error('Error checking users table:', err);
        return;
      }

      if (row) {
        // Check columns
        db.all('PRAGMA table_info(users)', (err, cols) => {
          if (err) {
            console.error('Error reading users table info:', err);
            return;
          }

          const hasLastLogin = cols.some(c => c.name === 'last_login');
          if (!hasLastLogin) {
            db.run('ALTER TABLE users ADD COLUMN last_login DATETIME', (err) => {
              if (err) console.error('Error adding last_login column:', err);
              else console.log('Added last_login column to users table.');
            });
          }
        });
      } else {
        // Create a simple users table for standalone backend usage
        db.run(`
          CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            last_login DATETIME
          )
        `, (err) => {
          if (err) console.error('Error creating users table:', err);
        });
      }

      // Create activity_logs table if it doesn't exist. This is used by the Node backend
      db.run(`
        CREATE TABLE IF NOT EXISTS activity_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          action TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `, (err) => {
        if (err) console.error('Error creating activity_logs table:', err);
      });

      // Ensure a todos table exists so the Node backend can operate standalone
      db.run(`
        CREATE TABLE IF NOT EXISTS todos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          title TEXT NOT NULL,
          description TEXT,
          completed INTEGER DEFAULT 0,
          priority TEXT DEFAULT 'normal',
          due_date DATE,
          labels TEXT,
          subtasks TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `, (err) => {
        if (err) console.error('Error creating todos table:', err);
      });
    });
  });
};

export default getDatabase;
