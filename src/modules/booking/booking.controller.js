import bookingService from "./booking.service.js";

// Handle POST /bookings/checkout
const createCheckoutSession = async (req, res, next) => {
  try {
    const { eventId, quantity } = req.body;

    // Pass logged-in user's ID & email (from isLogin middleware) and request origin
    const result = await bookingService.createCheckoutSession({
      userId: req.user._id,
      userEmail: req.user.email,
      eventId,
      quantity,
      clientOrigin: req.headers.origin,
    });

    res.status(200).json({
      success: true,
      message: "Stripe checkout session created",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  createCheckoutSession,
};
