import healthService from './health.service.js';

const checkHealth = (req, res) => {
  const data = healthService.getHealthStatus();
  res.status(200).json({
    success: true,
    ...data,
  });
};

export default {
  checkHealth,
};
