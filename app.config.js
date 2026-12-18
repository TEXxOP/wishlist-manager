const fs = require('node:fs');

module.exports = ({ config }) => {
  // EAS file variable or a local Firebase client configuration for native builds.
  const file = process.env.GOOGLE_SERVICES_JSON || './google-services.json';
  if (fs.existsSync(file)) config.android.googleServicesFile = file;
  return config;
};
