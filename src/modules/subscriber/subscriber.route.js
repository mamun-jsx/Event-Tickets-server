import express from "express";
import subscriberController from "./subscriber.controller.js";
import { isLogin, checkRole } from "../../middlewares/auth.js";

const router = express.Router();

// Footer email submit (POST /subscribers)
router.post("/", subscriberController.createSubscriber);

// Get all submitted emails for Admin (GET /subscribers)
router.get("/", isLogin, checkRole("admin"), subscriberController.getAllSubscribers);

export default router;
