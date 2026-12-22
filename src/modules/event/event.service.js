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

export default {
  createEvent,
  getAllEvents,
};
