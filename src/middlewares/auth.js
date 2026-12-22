import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Helper to read the "token" cookie from the Cookie header without extra packages
const getTokenFromCookie = (cookieHeader = "") => {
  const tokenCookie = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith("token="));

  return tokenCookie ? decodeURIComponent(tokenCookie.split("=")[1]) : null;
};

// 1. Middleware to check if the user is logged in (verifies JWT token)
export const isLogin = async (req, res, next) => {
  try {
    // Get token from "Authorization: Bearer <token>" header or from cookies
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;

    const token = bearerToken || getTokenFromCookie(req.headers.cookie);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Please login first",
      });
    }

    // Verify token using JWT_SECRET from .env
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find user in database to confirm account still exists and is not blocked
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: User no longer exists",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Your account is blocked",
      });
    }

    // Attach user info to request so next middlewares/controllers can use req.user
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: Invalid or expired token",
    });
  }
};

// 2. Middleware to check if the logged-in user has the required role(s)
// Example usage: router.get("/admin-only", isLogin, checkRole("admin"), controller)
export const checkRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Please login first",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You do not have permission to access this resource",
      });
    }

    next();
  };
};
