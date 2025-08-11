const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema(
  {
    waId: { type: String, index: true },
    direction: { type: String, enum: ['outbound', 'inbound'], required: true },
    type: { type: String, enum: ['text', 'image', 'audio', 'document', 'video', 'sticker', 'template', 'unknown'], default: 'text' },
    waMessageId: { type: String, index: true },
    text: { type: String },
    mediaId: { type: String },
    mediaUrl: { type: String },
    raw: { type: Object },
    status: { type: String, enum: ['queued', 'sent', 'delivered', 'failed', 'received'], default: 'queued' },
    meta: { type: Object },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Message', MessageSchema);


