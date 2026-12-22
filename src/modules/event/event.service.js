import mongoose from "mongoose";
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

// Get all events with optional search, filter, sort, and pagination
const getAllEvents = async (query = {}) => {
  const {
    search,
    category,
    status,
    organizer,
    minPrice,
    maxPrice,
    sortBy = "createdAt",
    sortOrder = "desc",
    page = 1,
    limit = 10,
  } = query;

  // Build MongoDB filter object
  const filter = {};

  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { location: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }

  if (category) filter.category = category;
  if (status) filter.status = status;
  if (organizer) filter.organizer = organizer;

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = Number(minPrice);
    if (maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
  }

  // Pagination calculation
  const pageNumber = Math.max(1, Number(page) || 1);
  const limitNumber = Math.max(1, Number(limit) || 10);
  const skip = (pageNumber - 1) * limitNumber;

  // Sort configuration
  const allowedSortFields = ["price", "date", "createdAt", "availableSeats"];
  const sortField = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";
  const sortDirection = sortOrder === "asc" ? 1 : -1;

  const [events, total] = await Promise.all([
    Event.find(filter)
      .populate("organizer", "fullName email")
      .sort({ [sortField]: sortDirection })
      .skip(skip)
      .limit(limitNumber),
    Event.countDocuments(filter),
  ]);

  return {
    events,
    pagination: {
      total,
      page: pageNumber,
      limit: limitNumber,
      totalPages: Math.ceil(total / limitNumber),
    },
  };
};

// Get single event details by ID
const getEventById = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const error = new Error("Invalid event ID");
    error.status = 400;
    throw error;
  }

  const event = await Event.findById(id).populate(
    "organizer",
    "fullName email"
  );
  if (!event) {
    const error = new Error("Event not found");
    error.status = 404;
    throw error;
  }

  return event;
};

// Get only the events created by a specific logged-in organizer (with pagination)
const getEventsByOrganizer = async (organizerId, query = {}) => {
  const pageNumber = Math.max(1, Number(query.page) || 1);
  const limitNumber = Math.max(1, Number(query.limit) || 9);
  const skip = (pageNumber - 1) * limitNumber;

  const filter = { organizer: organizerId };

  const [events, total] = await Promise.all([
    Event.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber),
    Event.countDocuments(filter),
  ]);

  return {
    events,
    pagination: {
      total,
      page: pageNumber,
      limit: limitNumber,
      totalPages: Math.ceil(total / limitNumber),
    },
  };
};

// Update an event by ID (only the event owner or an admin can update)
const updateEvent = async (eventId, payload, currentUser) => {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    const error = new Error("Invalid event ID");
    error.status = 400;
    throw error;
  }

  const event = await Event.findById(eventId);
  if (!event) {
    const error = new Error("Event not found");
    error.status = 404;
    throw error;
  }

  // Ownership check: only the organizer who created this event (or an admin) can edit it
  const isOwner = event.organizer.toString() === currentUser._id.toString();
  if (!isOwner && currentUser.role !== "admin") {
    const error = new Error("Forbidden: You can only update your own events");
    error.status = 403;
    throw error;
  }

  // Recalculate availableSeats safely if totalSeats is changed
  let nextAvailableSeats = event.availableSeats;
  if (payload.totalSeats !== undefined) {
    const newTotalSeats = Number(payload.totalSeats);
    const bookedSeats = event.totalSeats - event.availableSeats;
    if (newTotalSeats < bookedSeats) {
      const error = new Error(
        `Total seats cannot be less than already booked seats (${bookedSeats})`
      );
      error.status = 400;
      throw error;
    }
    nextAvailableSeats = newTotalSeats - bookedSeats;
  }

  const allowedUpdates = {
    ...(payload.title !== undefined && { title: payload.title }),
    ...(payload.description !== undefined && {
      description: payload.description,
    }),
    ...(payload.category !== undefined && { category: payload.category }),
    ...(payload.location !== undefined && { location: payload.location }),
    ...(payload.date !== undefined && { date: payload.date }),
    ...(payload.price !== undefined && { price: payload.price }),
    ...(payload.totalSeats !== undefined && {
      totalSeats: payload.totalSeats,
      availableSeats: nextAvailableSeats,
    }),
    ...(payload.status !== undefined && { status: payload.status }),
    ...(payload.image !== undefined && { image: payload.image }),
  };

  const updatedEvent = await Event.findByIdAndUpdate(eventId, allowedUpdates, {
    new: true,
    runValidators: true,
  });

  return updatedEvent;
};

// Delete an event by ID (only the event owner or an admin can delete)
const deleteEvent = async (eventId, currentUser) => {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    const error = new Error("Invalid event ID");
    error.status = 400;
    throw error;
  }

  const event = await Event.findById(eventId);
  if (!event) {
    const error = new Error("Event not found");
    error.status = 404;
    throw error;
  }

  // Ownership check: only the organizer who created this event (or an admin) can delete it
  const isOwner = event.organizer.toString() === currentUser._id.toString();
  if (!isOwner && currentUser.role !== "admin") {
    const error = new Error("Forbidden: You can only delete your own events");
    error.status = 403;
    throw error;
  }

  await Event.findByIdAndDelete(eventId);
  return event;
};

export default {
  createEvent,
  getAllEvents,
  getEventById,
  getEventsByOrganizer,
  updateEvent,
  deleteEvent,
};
