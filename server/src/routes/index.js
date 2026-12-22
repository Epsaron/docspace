import { Router } from 'express';
import authRoutes from './auth.routes.js';
import documentRoutes from './document.routes.js';
import userRoutes from './user.routes.js';
import { getDBStatus } from '../config/db.js';

const router = Router();

router.get('/health', (_req, res) => {
  const dbStatus = getDBStatus();
  const isHealthy = dbStatus === 'connected';
  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    service: 'docspace-api',
    status: isHealthy ? 'ok' : 'degraded',
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/documents', documentRoutes);
router.use('/users', userRoutes);

export default router;
