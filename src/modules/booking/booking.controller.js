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

// Handle POST /bookings/verify-payment
const verifyPaymentAndConfirm = async (req, res, next) => {
  try {
    const { sessionId } = req.body;
    const booking = await bookingService.verifyPaymentAndConfirm({
      sessionId,
      userId: req.user._id,
    });

    res.status(200).json({
      success: true,
      message: "Payment verified and booking confirmed",
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

// Handle GET /bookings/my-bookings
const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await bookingService.getMyBookings(req.user._id);

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (error) {
    next(error);
  }
};

// Handle PATCH /bookings/:id/cancel
const cancelBooking = async (req, res, next) => {
  try {
    const booking = await bookingService.cancelBooking(
      req.params.id,
      req.user
    );

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

// Handle GET /bookings (Admin views all bookings & payments)
const getAllBookings = async (req, res, next) => {
  try {
    const { bookings, pagination } = await bookingService.getAllBookings(
      req.query
    );

    res.status(200).json({
      success: true,
      count: bookings.length,
      pagination,
      data: bookings,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  createCheckoutSession,
  verifyPaymentAndConfirm,
  getMyBookings,
  cancelBooking,
  getAllBookings,
};
