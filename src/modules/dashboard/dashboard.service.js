import User from "../../models/User.js";
import Event from "../../models/Event.js";
import Booking from "../../models/Booking.js";

// Helper to sum quantity & totalAmount from an array of booking documents
const summarizeBookings = (bookings) => {
  return bookings.reduce(
    (acc, b) => {
      acc.count += 1;
      acc.tickets += b.quantity || 0;
      acc.amount += b.totalAmount || 0;
      return acc;
    },
    { count: 0, tickets: 0, amount: 0 }
  );
};

// Get real-time database statistics tailored to the logged-in user's role
const getDashboardStats = async (currentUser) => {
  const role = currentUser.role;

  if (role === "admin") {
    const [
      totalUsers,
      totalOrganizers,
      totalAttendees,
      totalEvents,
      confirmedBookings,
      cancelledBookings,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "organizer" }),
      User.countDocuments({ role: "attendee" }),
      Event.countDocuments(),
      Booking.find({ bookingStatus: "confirmed", paymentStatus: "paid" }),
      Booking.find({ bookingStatus: "cancelled" }),
    ]);

    const soldSummary = summarizeBookings(confirmedBookings);
    const cancelledSummary = summarizeBookings(cancelledBookings);

    return {
      role,
      totalUsers,
      totalOrganizers,
      totalAttendees,
      totalEvents,
      ticketsSold: soldSummary.tickets,
      totalRevenue: soldSummary.amount,
      cancelledBookings: cancelledSummary.count,
      cancelledTickets: cancelledSummary.tickets,
      cancelledAmount: cancelledSummary.amount,
    };
  }

  if (role === "organizer") {
    const myEvents = await Event.find({ organizer: currentUser._id }).select(
      "_id"
    );
    const myEventIds = myEvents.map((e) => e._id);

    const [confirmedBookings, cancelledBookings] = await Promise.all([
      Booking.find({
        event: { $in: myEventIds },
        bookingStatus: "confirmed",
        paymentStatus: "paid",
      }),
      Booking.find({
        event: { $in: myEventIds },
        bookingStatus: "cancelled",
      }),
    ]);

    const soldSummary = summarizeBookings(confirmedBookings);
    const cancelledSummary = summarizeBookings(cancelledBookings);

    return {
      role,
      publishedEvents: myEvents.length,
      ticketsSold: soldSummary.tickets,
      totalRevenue: soldSummary.amount,
      cancelledTickets: cancelledSummary.tickets,
      cancelledAmount: cancelledSummary.amount,
    };
  }

  // Default: attendee
  const [confirmedBookings, cancelledBookings, upcomingEvents] =
    await Promise.all([
      Booking.find({
        user: currentUser._id,
        bookingStatus: "confirmed",
        paymentStatus: "paid",
      }),
      Booking.find({
        user: currentUser._id,
        bookingStatus: "cancelled",
      }),
      Event.countDocuments({ status: "upcoming" }),
    ]);

  const confirmedSummary = summarizeBookings(confirmedBookings);
  const cancelledSummary = summarizeBookings(cancelledBookings);

  return {
    role,
    totalBookings: confirmedSummary.count,
    ticketsBought: confirmedSummary.tickets,
    totalSpent: confirmedSummary.amount,
    cancelledBookings: cancelledSummary.count,
    cancelledAmount: cancelledSummary.amount,
    upcomingEvents,
  };
};

export default {
  getDashboardStats,
};
