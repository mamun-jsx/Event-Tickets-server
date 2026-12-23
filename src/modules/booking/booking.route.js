import express from "express";
import bookingController from "./booking.controller.js";
import { isLogin } from "../../middlewares/auth.js";

const router = express.Router();

// Function 1: Create Stripe Checkout Session for an event booking
router.post("/checkout", isLogin, bookingController.createCheckoutSession);

export default router;
