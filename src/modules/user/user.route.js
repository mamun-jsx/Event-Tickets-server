import express from "express";
import userController from "./user.controller.js";

const router = express.Router();

router.get("/", userController.getAllUsers);
router.post("/", userController.createUser);

export default router;