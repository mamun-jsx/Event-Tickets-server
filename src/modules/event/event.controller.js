import eventService from "./event.service.js";

// Handle POST /events request
const createEvent = async (req, res, next) => {
  try {
    const event = await eventService.createEvent({
      ...req.body,
      organizer: req.user._id,
    });
    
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

// Handle GET /events/:id request (event details) public api 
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

// Handle GET /events/my-events (only logged-in organizer's events)
const getMyEvents = async (req, res, next) => {
  try {
    // req.user._id comes from isLogin middleware (verified JWT)
    const { events, pagination } = await eventService.getEventsByOrganizer(
      req.user._id,
      req.query
    );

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

// Handle PATCH /events/:id (update event with ownership check)
const updateEvent = async (req, res, next) => {
  try {
    const updatedEvent = await eventService.updateEvent(
      req.params.id,
      req.body,
      req.user
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: updatedEvent,
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      error.status = 400;
    }
    next(error);
  }
};

// Handle DELETE /events/:id (delete event with ownership check)
const deleteEvent = async (req, res, next) => {
  try {
    const deletedEvent = await eventService.deleteEvent(
      req.params.id,
      req.user
    );

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: deletedEvent,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  createEvent,
  getAllEvents,
  getEventById,
  getMyEvents,
  updateEvent,
  deleteEvent,
};
