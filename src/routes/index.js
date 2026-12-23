import express from 'express';
import healthRoutes from '../modules/health/health.route.js';
import userRoutes from '../modules/user/user.route.js';
import authRoutes from '../modules/auth/auth.route.js';
import eventRoutes from '../modules/event/event.route.js';
import bookingRoutes from '../modules/booking/booking.route.js';
import dashboardRoutes from '../modules/dashboard/dashboard.route.js';
import subscriberRoutes from '../modules/subscriber/subscriber.route.js';

const router = express.Router();

router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Event Tickets Server is running!',
  });
});

router.use('/health', healthRoutes);
router.use('/users', userRoutes);
router.use('/auth', authRoutes);
router.use('/events', eventRoutes);
router.use('/bookings', bookingRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/subscribers', subscriberRoutes);

export default router;