import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../../models/User.js";

const loginUser = async ({ email, password }) => {
  // 1. Ensure both email and password are provided in the request body
  if (!email || !password) {
    const error = new Error("Email and password are required");
    error.status = 400;
    throw error;
  }

  // 2. Find the user by email and explicitly include password (since select: false is set in User schema)
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+password"
  );

  // 3. Reject if no user exists or user has no password (e.g., Google-only account)
  if (!user || !user.password) {
    const error = new Error("Invalid email or password");
    error.status = 401;
    throw error;
  }

  // 4. Prevent blocked users from logging in
  if (user.isBlocked) {
    const error = new Error("Your account is blocked. Please contact admin.");
    error.status = 403;
    throw error;
  }

  // 5. Compare plain-text password against the hashed password stored in MongoDB
  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    const error = new Error("Invalid email or password");
    error.status = 401;
    throw error;
  }

  // 6. Read JWT secret from environment variables
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  // 7. Generate signed JWT token containing user id, email, and role
  const token = jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );

  // 8. Convert Mongoose document to plain object and remove password before returning
  const userObj = user.toObject();
  delete userObj.password;

  return { token, user: userObj };
};

export default {
  loginUser,
};
