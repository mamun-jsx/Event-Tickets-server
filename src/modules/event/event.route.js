import express from "express";
import eventController from "./event.controller.js";
import { isLogin, checkRole } from "../../middlewares/auth.js";

const router = express.Router();

// Get all events (public, with search/filter/sort/pagination)
router.get("/", eventController.getAllEvents);

// Get only the currently logged-in organizer's events (must be before "/:id")
router.get(
  "/my-events",
  isLogin,
  checkRole("organizer", "admin"),
  eventController.getMyEvents
);

// Get single event details by ID (public)
router.get("/:id", eventController.getEventById);

// Create a new event
router.post("/", eventController.createEvent);

// Update an event (only event owner or admin)
router.patch(
  "/:id",
  isLogin,
  checkRole("organizer", "admin"),
  eventController.updateEvent
);

export default router;
