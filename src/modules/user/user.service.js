import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../../models/User.js";

const createUser = async (payload) => {
  const existingUser = await User.findOne({ email: payload.email });
  if (existingUser) {
    const error = new Error("User with this email already exists");
    error.status = 409;
    throw error;
  }

  let hashedPassword = payload.password; // take password from the request
  if (payload.password) {
    // Validation for password
    if (payload.password.length < 8) {
      const error = new Error("Password must be at least 8 characters");
      error.status = 400;
      throw error;
    }
    // Password hashing 10
    const salt = await bcrypt.genSalt(10);
    // Hashed password send to the user object
    hashedPassword = await bcrypt.hash(payload.password, salt);
  }
  //
  const user = await User.create({
    ...payload,
    password: hashedPassword,
  });

  const userObj = user.toObject();
  // remove password from json (not to show in api response)
  delete userObj.password;

  return userObj;
};

const getAllUsers = async () => {
  const users = await User.find().sort({ createdAt: -1 });
  return users;
};

const getUserById = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const error = new Error("Invalid user ID");
    error.status = 400;
    throw error;
  }

  const user = await User.findById(id);
  if (!user) {
    const error = new Error("User not found");
    error.status = 404;
    throw error;
  }

  return user;
};

const getUserByEmail = async (email) => {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    const error = new Error("User not found");
    error.status = 404;
    throw error;
  }

  return user;
};

export default {
  createUser,
  getAllUsers,
  getUserById,
  getUserByEmail,
};
