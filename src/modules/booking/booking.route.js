import express from "express";
import bookingController from "./booking.controller.js";
import { isLogin } from "../../middlewares/auth.js";

const router = express.Router();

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

export default router;
