import mongoose from "mongoose";
import Stripe from "stripe";
import Booking from "../../models/Booking.js";
import Event from "../../models/Event.js";

// Initialize Stripe using the secret key from .env
const getStripeClient = () => {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY is not configured");
  }
  return new Stripe(secretKey);
};

// Function 1: Create a pending booking and a Stripe Checkout Session
const createCheckoutSession = async ({
  userId,
  userEmail,
  eventId,
  quantity,
  clientOrigin,
}) => {
  // 1. Validate eventId and ticket quantity
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    const error = new Error("Invalid event ID");
    error.status = 400;
    throw error;
  }

  const ticketQty = Number(quantity);
  if (!Number.isInteger(ticketQty) || ticketQty < 1) {
    const error = new Error("Quantity must be at least 1");
    error.status = 400;
    throw error;
  }

  // 2. Find the event in MongoDB
  const event = await Event.findById(eventId);
  if (!event) {
    const error = new Error("Event not found");
    error.status = 404;
    throw error;
  }

  // 3. Business rule: block booking if event is cancelled or seats are not enough
  if (event.status === "cancelled") {
    const error = new Error("This event has been cancelled");
    error.status = 400;
    throw error;
  }

  if (event.availableSeats < ticketQty) {
    const error = new Error(
      `Only ${event.availableSeats} seat(s) available for this event`
    );
    error.status = 400;
    throw error;
  }

  // 4. Calculate total amount on the server (never trust price sent from client)
  const totalAmount = event.price * ticketQty;

  // 5. Create a pending Booking record in MongoDB
  const booking = await Booking.create({
    user: userId,
    event: event._id,
    quantity: ticketQty,
    totalAmount,
    paymentStatus: "pending",
    bookingStatus: "pending",
  });

  try {
    // 6. Determine frontend URL for Stripe redirect after payment
    const baseUrl =
      clientOrigin ||
      process.env.CLIENT_URL?.split(",")[0]?.trim() ||
      "http://localhost:3000";

    // 7. Create Stripe Checkout Session (Stripe v23+ manages payment methods automatically)
    const stripe = getStripeClient();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      allowed_payment_method_types: ["card"], // Show only Card payment method
      customer_email: userEmail, // Pre-fill the logged-in user's email in Stripe Checkout
      adaptive_pricing: {
        enabled: false, // Force USD only (disable automatic BDT currency conversion)
      },
      custom_text: {
        submit: {
          message: "Sandbox Test Card: 4242 4242 4242 4242 | Exp: 12/28 | CVC: 123",
        },
      },
      line_items: [
        {
          price_data: { 
            currency: "usd",
            product_data: {
              name: event.title,
              description: `${ticketQty} ticket(s) — ${event.location}`,
            },
            unit_amount: Math.round(event.price * 100), // Stripe expects amount in cents
          },
          quantity: ticketQty,
        },
      ],
      metadata: {
        bookingId: booking._id.toString(),
        eventId: event._id.toString(),
        userId: userId.toString(),
        quantity: String(ticketQty),
      },
      success_url: `${baseUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/events/${event._id}`,
    });

    // 8. Save Stripe session ID on the booking for later verification
    booking.stripeSessionId = session.id;
    await booking.save();

    return {
      checkoutUrl: session.url,
      sessionId: session.id,
      bookingId: booking._id,
    };
  } catch (stripeError) {
    // Rollback: remove pending booking if Stripe Checkout Session creation fails
    await Booking.findByIdAndDelete(booking._id);
    throw stripeError;
  }
};

// Function 2: Verify Stripe payment on the server and atomically deduct available seats
const verifyPaymentAndConfirm = async ({ sessionId, userId }) => {
  if (!sessionId) {
    const error = new Error("Stripe session ID is required");
    error.status = 400;
    throw error;
  }

  // 1. Find booking by stripeSessionId
  const booking = await Booking.findOne({ stripeSessionId: sessionId }).populate(
    "event"
  );
  if (!booking) {
    const error = new Error("Booking not found for this payment session");
    error.status = 404;
    throw error;
  }

  // 2. Ownership check: only the user who created the booking can verify it
  if (booking.user.toString() !== userId.toString()) {
    const error = new Error("Forbidden: You cannot verify this booking");
    error.status = 403;
    throw error;
  }

  // 3. Idempotency check: if already confirmed, return without deducting seats again
  if (
    booking.paymentStatus === "paid" &&
    booking.bookingStatus === "confirmed"
  ) {
    return booking;
  }

  // 4. Verify actual payment status directly with Stripe API
  const stripe = getStripeClient();
  const session = await stripe.checkout.sessions.retrieve(sessionId);

  if (session.payment_status !== "paid") {
    const error = new Error("Payment has not been completed yet");
    error.status = 400;
    throw error;
  }

  // 5. Atomically deduct availableSeats only if enough seats remain (prevents overbooking)
  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: booking.event._id,
      availableSeats: { $gte: booking.quantity },
    },
    {
      $inc: { availableSeats: -booking.quantity },
    },
    { new: true }
  );

  if (!updatedEvent) {
    const error = new Error("Not enough seats available to confirm booking");
    error.status = 400;
    throw error;
  }

  // 6. Mark booking as paid and confirmed
  booking.paymentStatus = "paid";
  booking.bookingStatus = "confirmed";
  await booking.save();

  await booking.populate("event");
  return booking;
};

// Function 3: Get all bookings for the logged-in Attendee (with full event details)
const getMyBookings = async (userId) => {
  const bookings = await Booking.find({ user: userId })
    .populate("event")
    .sort({ createdAt: -1 });
  return bookings;
};

// Function 4: Cancel a booking (ownership check + restore availableSeats)
const cancelBooking = async (bookingId, currentUser) => {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    const error = new Error("Invalid booking ID");
    error.status = 400;
    throw error;
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    const error = new Error("Booking not found");
    error.status = 404;
    throw error;
  }

  // Ownership check: only the booking owner (or an admin) can cancel it
  const isOwner = booking.user.toString() === currentUser._id.toString();
  if (!isOwner && currentUser.role !== "admin") {
    const error = new Error("Forbidden: You can only cancel your own bookings");
    error.status = 403;
    throw error;
  }

  if (booking.bookingStatus === "cancelled") {
    const error = new Error("Booking is already cancelled");
    error.status = 400;
    throw error;
  }

  // Restore seats to the event only if the booking had already deducted them (confirmed)
  if (booking.bookingStatus === "confirmed") {
    await Event.findByIdAndUpdate(booking.event, {
      $inc: { availableSeats: booking.quantity },
    });
  }

  booking.bookingStatus = "cancelled";
  if (booking.paymentStatus === "paid") {
    booking.paymentStatus = "refunded";
  }
  await booking.save();

  await booking.populate("event");
  return booking;
};

// Function 5: Get all bookings & payments for Admin (with filter & pagination)
const getAllBookings = async (query = {}) => {
  const { paymentStatus, page = 1, limit = 10 } = query;

  const filter = {};
  if (paymentStatus) {
    filter.paymentStatus = paymentStatus;
  }

  const pageNumber = Math.max(1, Number(page) || 1);
  const limitNumber = Math.max(1, Number(limit) || 10);
  const skip = (pageNumber - 1) * limitNumber;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate("user", "fullName email phone")
      .populate("event", "title date location price")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber),
    Booking.countDocuments(filter),
  ]);

  return {
    bookings,
    pagination: {
      total,
      page: pageNumber,
      limit: limitNumber,
      totalPages: Math.ceil(total / limitNumber),
    },
  };
};

export default {
  createCheckoutSession,
  verifyPaymentAndConfirm,
  getMyBookings,
  cancelBooking,
  getAllBookings,
};
