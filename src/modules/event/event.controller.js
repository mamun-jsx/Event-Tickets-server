import eventService from "./event.service.js";

// Handle POST /events request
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

// Handle GET /events request
const getAllEvents = async (req, res, next) => {
  try {
    const { events, pagination } = await eventService.getAllEvents(req.query);

    res.status(200).json({
      success: true,
      count: events.length,
      pagination,
      data: events,
    });
  } catch (error) {
    next(error);
  }
};

// Handle GET /events/:id request (event details)
const getEventById = async (req, res, next) => {
  try {
    const event = await eventService.getEventById(req.params.id);

    res.status(200).json({
      success: true,
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  createEvent,
  getAllEvents,
  getEventById,
};
