const Task = require('../models/Task');

async function createTask(req, res) {
  try {
    const { taskId, title, assigneeWaId } = req.body || {};
    if (!taskId || !title) return res.status(400).json({ success: false, message: 'taskId and title required' });
    const doc = await Task.findOneAndUpdate(
      { taskId },
      { $set: { taskId, title, ...(assigneeWaId ? { assigneeWaId } : {}) } },
      { upsert: true, new: true }
    );
    return res.json({ success: true, data: doc });
  } catch (e) {
    return res.status(500).json({ success: false, error: e?.message || String(e) });
  }
}

async function listTasks(req, res) {
  try {
    const items = await Task.find({}).sort({ updatedAt: -1 }).lean();
    return res.json({ success: true, data: items });
  } catch (e) {
    return res.status(500).json({ success: false, error: e?.message || String(e) });
  }
}

async function updateTaskStatus(req, res) {
  try {
    const { taskId } = req.params;
    const { status, note } = req.body || {};
    const allowed = ['assigned', 'in_progress', 'done'];
    if (!allowed.includes(status)) return res.status(400).json({ success: false, message: 'invalid status' });
    const update = { status };
    if (note) update.$push = { notes: { text: note } };
    const doc = await Task.findOneAndUpdate({ taskId }, update, { new: true });
    if (!doc) return res.status(404).json({ success: false, message: 'task not found' });
    return res.json({ success: true, data: doc });
  } catch (e) {
    return res.status(500).json({ success: false, error: e?.message || String(e) });
  }
}

module.exports = { createTask, listTasks, updateTaskStatus };


