import tls from "tls";
import mongoose from "mongoose";

// Node.js 26+ TLS 1.3 handshake can trigger SSL alert 80 on MongoDB Atlas
tls.DEFAULT_MAX_VERSION = "TLSv1.2";

let connectionPromise = null;

const connectDB = async () => {
  // Reuse existing active connection (essential for Vercel serverless)
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not defined in environment variables");
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 10000,
      })
      .then((conn) => {
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        return conn.connection;
      })
      .catch((error) => {
        connectionPromise = null;
        console.error("MongoDB connection error:", error.message);
        throw error;
      });
  }

  return connectionPromise;
};

export default connectDB;
