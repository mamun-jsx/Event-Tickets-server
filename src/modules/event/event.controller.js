import eventService from "./event.service.js";

// Handle POST /events request
//! ================ create a single event===============
const createEvent = async (req, res, next) => {
  try {
    const event = await eventService.createEvent(req.body);

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event,
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      error.status = 400;
    }
    next(error);
  }
};

export default {
  createEvent,
};
