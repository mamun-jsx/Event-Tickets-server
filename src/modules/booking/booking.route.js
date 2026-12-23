import express from "express";
import bookingController from "./booking.controller.js";
import { isLogin, checkRole } from "../../middlewares/auth.js";

const router = express.Router();

// Booking routes will be added here

export default router;
