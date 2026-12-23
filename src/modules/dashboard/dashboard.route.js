import express from "express";
import dashboardController from "./dashboard.controller.js";
import { isLogin } from "../../middlewares/auth.js";

const router = express.Router();

// Get role-based dashboard statistics for the logged-in user
router.get("/stats", isLogin, dashboardController.getStats);

export default router;
