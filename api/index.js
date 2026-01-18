// Vercel serverless function wrapper for Express app
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '../server/.env' });

// Import routes
import authRoutes from '../server/routes/auth.js';
import profilesRoutes from '../server/routes/profiles.js';
import reachoutsRoutes from '../server/routes/reachouts.js';
import salesRoutes from '../server/routes/sales.js';
import collegesRoutes from '../server/routes/colleges.js';
import placesRoutes from '../server/routes/places.js';
import dashboardRoutes from '../server/routes/dashboard.js';

// Import middleware
import { authMiddleware } from '../server/middleware/auth.js';
import { errorHandler } from '../server/middleware/errorHandler.js';

const app = express();

// CORS configuration
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);

    // Allow any vercel.app subdomain for preview/production deployments
    if (origin.endsWith('.vercel.app')) {
      return callback(null, true);
    }

    // Allow localhost for development
    if (origin.startsWith('http://localhost')) {
      return callback(null, true);
    }

    callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Parse JSON bodies
app.use(express.json());

// Health check endpoint (no auth required)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'production'
  });
});

// Auth routes (no middleware)
app.use('/api/auth', authRoutes);

// Protected routes (require authentication)
app.use('/api/profiles', authMiddleware, profilesRoutes);
app.use('/api/reachouts', authMiddleware, reachoutsRoutes);
app.use('/api/sales', authMiddleware, salesRoutes);
app.use('/api/colleges', authMiddleware, collegesRoutes);
app.use('/api/places', authMiddleware, placesRoutes);
app.use('/api/dashboard', authMiddleware, dashboardRoutes);

// Error handling
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

export default app;
