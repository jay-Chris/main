import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import getDatabase from './db.js';
import authRoutes from './routes/auth.js';
import dashboardRoutes from './routes/dashboard.js';
import userRoutes from './routes/user.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware - CORS
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests from localhost origins (any port) during development
    if (!origin) return callback(null, true);
    const allowed = [/^https?:\/\/localhost(:\d+)?$/, /^https?:\/\/127\.0\.0\.1(:\d+)?$/];
    if (allowed.some(r => r.test(origin))) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['Authorization']
}));
// Respond to preflight OPTIONS for all routes
app.options('*', cors());
app.use(express.json());

// Initialize database
await getDatabase();

// Routes
app.use('/api/auth', authRoutes);
app.use('/auth', authRoutes); // alias supported (dev convenience)
app.use('/api', dashboardRoutes);

// User info endpoints
app.use('/api/user', userRoutes);
app.use('/user', userRoutes); // alias supported (dev convenience)

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
