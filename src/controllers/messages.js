const Message = require('../models/Message');
const Contact = require('../models/Contact');

async function listMessages(req, res) {
  try {
    const limit = Math.min(parseInt(req.query.limit || '50', 10), 500);
    const { waId } = req.query;
    const filter = {};
    if (waId) filter.waId = waId;
    const messages = await Message.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    return res.status(200).json({ success: true, data: messages });
  } catch (error) {
    return res.status(500).json({ success: false, error: error?.message || String(error) });
  }
}

async function listConversations(req, res) {
  try {
    const conversations = await Message.aggregate([
      { $match: { waId: { $ne: null, $exists: true, $ne: '' } } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$waId',
          last: { $first: '$$ROOT' },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          waId: '$_id',
          lastText: { $ifNull: ['$last.text', '$last.type'] },
          lastType: '$last.type',
          lastDirection: '$last.direction',
          lastCreatedAt: '$last.createdAt',
          count: 1,
        },
      },
      { $sort: { lastCreatedAt: -1 } },
    ]);
    return res.status(200).json({ success: true, data: conversations });
  } catch (error) {
    return res.status(500).json({ success: false, error: error?.message || String(error) });
  }
}

module.exports = { listMessages, listConversations };

async function listContacts(req, res) {
  try {
    const contacts = await Contact.find({}).sort({ updatedAt: -1 }).lean();
    return res.status(200).json({ success: true, data: contacts });
  } catch (error) {
    return res.status(500).json({ success: false, error: error?.message || String(error) });
  }
}

async function createContact(req, res) {
  try {
    const { waId, name } = req.body || {};
    if (!waId) return res.status(400).json({ success: false, message: 'waId is required' });
    const doc = await Contact.findOneAndUpdate(
      { waId },
      { $set: { waId, ...(name ? { name } : {}) } },
      { upsert: true, new: true }
    );
    return res.status(200).json({ success: true, data: doc });
  } catch (error) {
    return res.status(500).json({ success: false, error: error?.message || String(error) });
  }
}

module.exports = { listMessages, listConversations, listContacts, createContact };


