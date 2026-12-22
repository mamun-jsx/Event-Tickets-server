import express from "express";
import eventController from "./event.controller.js";

const router = express.Router();

// Get all events (search, filter, sort, pagination) & create a new event
router.get("/", eventController.getAllEvents);
router.get("/:id", eventController.getEventById);
router.post("/", eventController.createEvent);

export default router;
