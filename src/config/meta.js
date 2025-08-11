const config = require('./config');

const metaConfig = {
  apiVersion: 'v22.0',
  baseUrl: 'https://graph.facebook.com',
  token: process.env.META_TOKEN,
  phoneNumberId: process.env.PHONE_NUMBER_ID,
  verifyToken: process.env.VERIFY_TOKEN,
};

module.exports = metaConfig;


