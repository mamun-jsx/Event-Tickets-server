import Event from "../../models/Event.js";

// Create a new event in MongoDB
const createEvent = async (payload) => {
  // Default availableSeats to totalSeats if not explicitly provided
  const availableSeats =
    payload.availableSeats !== undefined
      ? payload.availableSeats
      : payload.totalSeats;

  const event = await Event.create({
    ...payload,
    availableSeats,
  });

  return event;
};

export default {
  createEvent,
};