import express from "express";
import bookingController from "./booking.controller.js";
import { isLogin, checkRole } from "../../middlewares/auth.js";

const router = express.Router();

// Function 5: Get all bookings & payments (Admin only)
router.get("/", isLogin, checkRole("admin"), bookingController.getAllBookings);

// Function 1: Create Stripe Checkout Session for an event booking
router.post("/checkout", isLogin, bookingController.createCheckoutSession);

// Function 2: Verify Stripe payment and confirm booking + deduct seats
router.post(
  "/verify-payment",
  isLogin,
  bookingController.verifyPaymentAndConfirm
);

// Function 3: Get all bookings for the logged-in Attendee
router.get("/my-bookings", isLogin, bookingController.getMyBookings);

// Function 4: Cancel a booking (ownership check + restore availableSeats)
router.patch("/:id/cancel", isLogin, bookingController.cancelBooking);

export default router;
