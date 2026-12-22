import express from "express";
import eventController from "./event.controller.js";

const router = express.Router();

// Create a new event (middleware will be added later)
router.post("/", eventController.createEvent);

export default router;
