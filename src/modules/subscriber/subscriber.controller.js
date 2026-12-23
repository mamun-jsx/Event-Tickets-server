import subscriberService from "./subscriber.service.js";

// Handle POST /subscribers
const createSubscriber = async (req, res, next) => {
  try {
    const emailFromFooter = req.body?.email;
    const result = await subscriberService.createSubscriber(emailFromFooter);

    res.status(201).json({
      success: true,
      message: "Subscriber created successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Handle GET /subscribers
const getAllSubscribers = async (req, res, next) => {
  try {
    const getEmails = await subscriberService.getAllSubscribers();
    res.status(200).json({ success: true, data: getEmails });
  } catch (error) {
    next(error);
  }
};

export default {
  createSubscriber,
  getAllSubscribers,
};
