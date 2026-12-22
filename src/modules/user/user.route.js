import express from "express";
import userController from "./user.controller.js";
import { isLogin, checkRole } from "../../middlewares/auth.js";

const router = express.Router();

// Public route: user registration
router.post("/", userController.createUser);

// Protected routes: Admin only
router.get("/", isLogin, checkRole("admin"), userController.getAllUsers);
router.get(
  "/email/:email",
  isLogin,
  checkRole("admin"),
  userController.getUserByEmail
);
router.patch(
  "/:id/role",
  isLogin,
  checkRole("admin"),
  userController.updateUserRole
);
router.patch(
  "/:id/block",
  isLogin,
  checkRole("admin"),
  userController.toggleUserBlock
);

// Protected route: any logged-in user
router.get("/:id", isLogin, userController.getUserById);

export default router;
