const axios = require('axios');
const meta = require('../config/meta');
const Message = require('../models/Message');
const logger = require('../config/logger');

function toAbsolutePublicUrl(req, maybeRelativeUrl) {
  if (!maybeRelativeUrl) return maybeRelativeUrl;
  try {
    // If already absolute, return as-is
    const parsed = new URL(maybeRelativeUrl);
    return parsed.href;
  } catch (_) {}
  // Build from current host (supports ngrok domain)
  const host = req.get('host');
  const forwardedProto = req.headers['x-forwarded-proto'];
  const isNgrok = host && host.includes('ngrok');
  const protocol = forwardedProto || (isNgrok ? 'https' : req.protocol || 'http');
  return `${protocol}://${host}${maybeRelativeUrl.startsWith('/') ? '' : '/'}${maybeRelativeUrl}`;
}

async function sendMessage(req, res) {
  try {
    const { to, text, template, imageUrl, audioUrl, videoUrl, documentUrl, caption, filename } = req.body;
    if (!to || (!text && !template && !imageUrl && !audioUrl && !videoUrl && !documentUrl)) {
      return res.status(400).json({ message: 'Missing to and one of: text, template, imageUrl, audioUrl, videoUrl, documentUrl' });
    }

    const url = `${meta.baseUrl}/${meta.apiVersion}/${meta.phoneNumberId}/messages`;
    let payload;
    let messageType = 'text';
    if (template) {
      payload = {
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template,
      };
      messageType = 'template';
    } else if (imageUrl) {
      const absoluteUrl = toAbsolutePublicUrl(req, imageUrl);
      payload = {
        messaging_product: 'whatsapp',
        to,
        type: 'image',
        image: { link: absoluteUrl, ...(caption ? { caption } : {}) },
      };
      messageType = 'image';
    } else if (audioUrl) {
      const absoluteUrl = toAbsolutePublicUrl(req, audioUrl);
      payload = {
        messaging_product: 'whatsapp',
        to,
        type: 'audio',
        audio: { link: absoluteUrl },
      };
      messageType = 'audio';
    } else if (documentUrl) {
      const absoluteUrl = toAbsolutePublicUrl(req, documentUrl);
      payload = {
        messaging_product: 'whatsapp',
        to,
        type: 'document',
        document: { link: absoluteUrl, ...(filename ? { filename } : {}), ...(caption ? { caption } : {}) },
      };
      messageType = 'document';
    } else if (videoUrl) {
      const absoluteUrl = toAbsolutePublicUrl(req, videoUrl);
      payload = {
        messaging_product: 'whatsapp',
        to,
        type: 'video',
        video: { link: absoluteUrl, ...(caption ? { caption } : {}) },
      };
      messageType = 'video';
    } else {
      payload = {
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body: text },
      };
      messageType = 'text';
    }

    const response = await axios.post(url, payload, {
      headers: {
        Authorization: `Bearer ${meta.token}`,
        'Content-Type': 'application/json',
      },
    });

    const created = await Message.create({
      waId: to,
      direction: 'outbound',
      type: messageType,
      text: messageType === 'text' ? text : undefined,
      mediaUrl: messageType === 'image' ? imageUrl : messageType === 'audio' ? audioUrl : messageType === 'video' ? videoUrl : messageType === 'document' ? documentUrl : undefined,
      raw: response.data,
      status: 'sent',
      waMessageId: response.data?.messages?.[0]?.id,
    });

    return res.status(200).json({ success: true, data: response.data, messageRecordId: created._id });
  } catch (error) {
    try { logger.error('sendMessage error: %s', JSON.stringify(error?.response?.data || error?.message || error)); } catch (_) {}
    try {
      await Message.create({
        waId: req.body?.to,
        direction: 'outbound',
        type: req.body?.template ? 'template' : req.body?.imageUrl ? 'image' : req.body?.audioUrl ? 'audio' : req.body?.videoUrl ? 'video' : req.body?.documentUrl ? 'document' : 'text',
        text: req.body?.template || req.body?.imageUrl || req.body?.audioUrl || req.body?.videoUrl || req.body?.documentUrl ? undefined : req.body?.text,
        mediaUrl: req.body?.imageUrl || req.body?.audioUrl || req.body?.videoUrl || req.body?.documentUrl,
        raw: { error: error?.response?.data || error?.message },
        status: 'failed',
      });
    } catch (_) {}
    return res.status(500).json({ success: false, error: error?.response?.data || error?.message });
  }
}

module.exports = { sendMessage };


