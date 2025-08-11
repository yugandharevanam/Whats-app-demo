const express = require('express');
const { sendMessage } = require('../../controllers/sendMessage');
const { verifyWebhook, receiveWebhook } = require('../../controllers/receiveWebhook');

const router = express.Router();

// Send message
router.post('/send', sendMessage);

// Webhook verify (GET) and receive (POST)
router.get('/webhook', verifyWebhook);
router.post('/webhook', express.json({ type: '*/*' }), receiveWebhook);

module.exports = router;


