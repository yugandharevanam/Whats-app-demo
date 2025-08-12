const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema(
  {
    taskId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    status: { type: String, enum: ['assigned', 'in_progress', 'done'], default: 'assigned' },
    assigneeWaId: { type: String, index: true },
    notes: [
      {
        text: String,
        byWaId: String,
        at: { type: Date, default: Date.now },
      },
    ],
    photos: [
      {
        messageId: String,
        mediaId: String,
        mediaUrl: String,
        byWaId: String,
        at: { type: Date, default: Date.now },
      },
    ],
    updates: [Object],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Task', TaskSchema);


