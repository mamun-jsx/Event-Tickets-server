import express from "express";
import eventController from "./event.controller.js";
import { isLogin, checkRole } from "../../middlewares/auth.js";

const router = express.Router();

// Public routes: browse all events and view event details
router.get("/", eventController.getAllEvents);

// Protected route: get only the currently logged-in organizer's events (must be before "/:id")
router.get(
  "/my-events",
  isLogin,
  checkRole("organizer", "admin"),
  eventController.getMyEvents
);

// Public route: get single event details by ID
router.get("/:id", eventController.getEventById);

// Protected route: only organizers or admins can create events
router.post(
  "/",
  isLogin,
  checkRole("organizer", "admin"),
  eventController.createEvent
);

// Protected route: update an event (only event owner or admin)
router.patch(
  "/:id",
  isLogin,
  checkRole("organizer", "admin"),
  eventController.updateEvent
);

// Protected route: delete an event (only event owner or admin)
router.delete(
  "/:id",
  isLogin,
  checkRole("organizer", "admin"),
  eventController.deleteEvent
);

export default router;
