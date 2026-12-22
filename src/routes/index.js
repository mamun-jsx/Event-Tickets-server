import express from 'express';
import healthRoutes from '../modules/health/health.route.js';

const router = express.Router();

router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Event Tickets Server is running!',
  });
});

router.use('/health', healthRoutes);

export default router;
