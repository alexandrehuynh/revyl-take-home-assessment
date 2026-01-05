/**
 * Lead Funnel Validation Tool - Backend Server
 *
 * This is the main entry point for the Express API server.
 * It provides endpoints for validating demo booking flows on landing pages.
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import validateRoutes from './routes/validate';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// API routes
app.use('/api/validate', validateRoutes);

// Error handling middleware
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error('Unhandled error:', err);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════════╗
║       Lead Funnel Validation Tool - Backend Server           ║
╠══════════════════════════════════════════════════════════════╣
║  Server running at: http://localhost:${PORT}                    ║
║  Health check:      http://localhost:${PORT}/health             ║
║  API endpoint:      http://localhost:${PORT}/api/validate       ║
╚══════════════════════════════════════════════════════════════╝
  `);
});

export default app;
