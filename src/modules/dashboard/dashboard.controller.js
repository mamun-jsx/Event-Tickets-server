import dashboardService from "./dashboard.service.js";

// Handle GET /dashboard/stats
const getStats = async (req, res, next) => {
  try {
    const stats = await dashboardService.getDashboardStats(req.user);

    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getStats,
};
