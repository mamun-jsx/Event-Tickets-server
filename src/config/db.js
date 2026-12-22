import mongoose from 'mongoose';

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error('MONGODB_URI is not defined in environment variables');
    return null;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    if (error.message.includes('SSL alert number 80') || error.message.includes('tlsv1 alert')) {
      console.error(
        'Hint: Check MongoDB Atlas -> Network Access and make sure your current IP (or 0.0.0.0/0) is whitelisted.'
      );
    }
    return null;
  }
};

export default connectDB;
