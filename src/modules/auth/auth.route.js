import express from "express";
import authController from "./auth.controller.js";

const router = express.Router();

// Email & password login
router.post("/login", authController.login);

// Google OAuth ID token login
router.post("/google", authController.googleLogin);

// Clear auth cookie on logout
router.post("/logout", authController.logout);

export default router;
