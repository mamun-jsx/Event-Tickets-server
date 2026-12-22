import express from "express";
import userController from "./user.controller.js";

const router = express.Router();

router.get("/", userController.getAllUsers);
router.get("/email/:email", userController.getUserByEmail);
router.get("/:id", userController.getUserById);
router.post("/", userController.createUser);

export default router;