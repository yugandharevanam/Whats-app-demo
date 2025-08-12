const meta = require('../config/meta');
const Message = require('../models/Message');
const Contact = require('../models/Contact');
const logger = require('../config/logger');
const Task = require('../models/Task');

function verifyWebhook(req, res) {
  const verifyToken = meta.verifyToken;
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token && mode === 'subscribe' && token === verifyToken) {
    logger.info('Webhook verify OK');
    return res.status(200).send(challenge);
  }
  logger.error('Webhook verify failed');
  return res.sendStatus(403);
}

async function receiveWebhook(req, res) {
  try {
    const body = req.body;
    try {
      logger.info('Incoming WhatsApp webhook: %s', JSON.stringify(body));
    } catch (_) {}
    if (body.object !== 'whatsapp_business_account') {
      logger.error('Unexpected webhook object: %s', body.object);
      return res.sendStatus(404);
    }

    const entries = body.entry || [];
    for (const entry of entries) {
      const changes = entry.changes || [];
      for (const change of changes) {
        const value = change.value || {};
        // delivery statuses are in value.statuses
        const statuses = value.statuses || [];
        for (const s of statuses) {
          const status = s.status; // delivered, read, sent, failed
          const waMessageId = s.id;
          await Message.updateMany({ waMessageId }, { $set: { status }, $push: { meta: { statusEvent: s } } });
        }

        // messages are in value.messages
        const messages = value.messages || [];
        const contacts = value.contacts || [];
        const waId = contacts[0]?.wa_id || messages[0]?.from;
        if (waId) {
          try {
            await Contact.updateOne({ waId }, { $setOnInsert: { waId } }, { upsert: true });
          } catch (_) {}
        }

        for (const msg of messages) {
          const type = msg.type || 'unknown';
          const baseDoc = {
            waId,
            direction: 'inbound',
            type,
            raw: msg,
            status: 'received',
          };

          if (type === 'text') {
            await Message.create({ ...baseDoc, text: msg.text?.body, waMessageId: msg.id });
            // Parse simple commands: "#<taskId> done|start|note ..."
            try {
              const text = (msg.text?.body || '').trim();
              const match = text.match(/^#(\w+)\s+(done|start|note)\b(.*)$/i);
              if (match) {
                const [, taskId, cmdRaw, rest] = match;
                const cmd = cmdRaw.toLowerCase();
                if (cmd === 'done') {
                  await Task.findOneAndUpdate(
                    { taskId },
                    { status: 'done', $push: { updates: { byWaId: waId, at: new Date(), action: 'done' } } },
                    { upsert: true }
                  );
                } else if (cmd === 'start') {
                  await Task.findOneAndUpdate(
                    { taskId },
                    { status: 'in_progress', $push: { updates: { byWaId: waId, at: new Date(), action: 'start' } } },
                    { upsert: true }
                  );
                } else if (cmd === 'note') {
                  const note = rest?.trim();
                  await Task.findOneAndUpdate(
                    { taskId },
                    { $push: { notes: { text: note, byWaId: waId }, updates: { byWaId: waId, at: new Date(), action: 'note', note } } },
                    { upsert: true }
                  );
                }
              }
            } catch (_) {}
          } else if (type === 'image' || type === 'audio' || type === 'document' || type === 'video' || type === 'sticker') {
            await Message.create({ ...baseDoc, mediaId: msg[type]?.id, waMessageId: msg.id });
            // If caption contains #<taskId>, attach as photo evidence
            try {
              const caption = (msg.caption || msg[type]?.caption || '').trim();
              const capMatch = caption.match(/^#(\w+)/);
              if (capMatch) {
                const taskId = capMatch[1];
                await Task.findOneAndUpdate(
                  { taskId },
                  { $push: { photos: { messageId: msg.id, mediaId: msg[type]?.id, byWaId: waId } } },
                  { upsert: true }
                );
              }
            } catch (_) {}
          } else {
            await Message.create({ ...baseDoc, waMessageId: msg.id });
          }
        }
      }
    }

    return res.sendStatus(200);
  } catch (error) {
    logger.error('receiveWebhook error: %s', error?.message || error);
    return res.status(500).json({ success: false, error: error?.message || String(error) });
  }
}

module.exports = { verifyWebhook, receiveWebhook };


