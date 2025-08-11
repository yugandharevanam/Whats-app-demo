const mongoose = require('mongoose');

const ContactSchema = new mongoose.Schema(
  {
    waId: { type: String, required: true, unique: true, index: true },
    name: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Contact', ContactSchema);


