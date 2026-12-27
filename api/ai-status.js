const { getAIConfig } = require('./_ai-helper');

module.exports = async function handler(req, res) {
  const cfg = getAIConfig();
  res.status(200).json({
    configured: cfg.configured,
    provider: cfg.provider,
  });
};
