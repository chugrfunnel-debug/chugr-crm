import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Import routes
import authRoutes from './routes/auth.js';
import profilesRoutes from './routes/profiles.js';
import reachoutsRoutes from './routes/reachouts.js';
import salesRoutes from './routes/sales.js';
import collegesRoutes from './routes/colleges.js';
import placesRoutes from './routes/places.js';
import dashboardRoutes from './routes/dashboard.js';

// Import middleware
import { authMiddleware } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 3001;

// CORS configuration
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'https://chugr-crm.vercel.app',
  // Add your custom domain here when ready
];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.some(allowed => origin.startsWith(allowed.replace('/*', '')))) {
      return callback(null, true);
    }
    
    // Also allow any vercel.app subdomain for preview deployments
    if (origin.endsWith('.vercel.app')) {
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

// Request logging
app.use(morgan('dev'));

// Parse JSON bodies
app.use(express.json());

// Health check endpoint (no auth required)
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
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

// Start server
app.listen(PORT, () => {
  console.log(`🚀 ChugR CRM API running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
});

export default app;
