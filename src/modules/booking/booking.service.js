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
      customer_email: userEmail, // Pre-fill the logged-in user's email in Stripe Checkout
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

export default {
  createCheckoutSession,
};
