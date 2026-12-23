import Subscriber from "../../models/Subscriber.js";

const createSubscriber = async (email) => {
  const normalizedEmail = email?.trim().toLowerCase();
  if (!normalizedEmail) {
    const err = new Error("Please provide a valid email");
    err.status = 400;
    throw err;
  }

  const existing = await Subscriber.findOne({ email: normalizedEmail });
  if (existing) {
    const err = new Error("This email is already subscribed");
    err.status = 409;
    throw err;
  }

  const saveToDB = await Subscriber.create({ email: normalizedEmail });
  return saveToDB;
};

const getAllSubscribers = async () => {
  return await Subscriber.find().sort({ createdAt: -1 });
};
export default { createSubscriber, getAllSubscribers };
