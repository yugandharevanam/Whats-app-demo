const express = require("express");
const path = require("path");
const cors = require("cors");
const httpStatus = require("http-status");
const morgan = require("./src/config/morgan");
const { errorConverter, errorHandler } = require("./src/middlwares/errors");
const bodyParser = require("body-parser");
const ApiError = require("./src/utils/apiError");
const { authLimiter } = require("./src/middlwares/rateLimiter");
const routes = require('./src/routers/v1')
const { sendMessage } = require('./src/controllers/sendMessage');
const { listMessages, listConversations, listContacts, createContact } = require('./src/controllers/messages');
const { createTask, listTasks, updateTaskStatus } = require('./src/controllers/tasks');
const { verifyWebhook, receiveWebhook } = require('./src/controllers/receiveWebhook');
const { getMediaProxy } = require('./src/services/mediaProxy');
const { upload, uploadsDir } = require('./src/middlwares/upload');
// listMessages already imported above with additional handlers

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

app.use(morgan.successHandler);
app.use(morgan.errorHandler);

app.use(cors());
app.options("*", cors());

// Serve static UI from /public
app.use(express.static(path.join(__dirname, 'public')));
// Serve uploaded files
app.use('/uploads', express.static(uploadsDir));

app.get("/", (req, res) => {
  res.status(200).send({ message: "WGS JOb PORTAL BACKEND WORKING........" });
});

app.use("/v1", routes);
app.use("/v1/auth", authLimiter);

// WhatsApp routes (top-level paths per spec)
app.post('/api/send', sendMessage);
app.get('/api/messages', listMessages);
app.get('/api/conversations', listConversations);
app.get('/api/contacts', listContacts);
app.post('/api/contacts', express.json(), createContact);
// Tasks
app.post('/api/tasks', express.json(), createTask);
app.get('/api/tasks', listTasks);
app.patch('/api/tasks/:taskId', express.json(), updateTaskStatus);
// Media proxy and upload
app.get('/api/media/:mediaId', getMediaProxy);
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
  const publicUrl = `/uploads/${req.file.filename}`;
  res.json({ success: true, url: publicUrl, originalName: req.file.originalname, mimeType: req.file.mimetype, size: req.file.size });
});
app.get('/webhook', verifyWebhook);
app.post('/webhook', express.json({ type: '*/*' }), receiveWebhook);

// HTML UI route
app.get('/ui', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use(errorConverter);

app.use(errorHandler);

app.use((req, res, next) => {
  next(new ApiError(httpStatus.NOT_FOUND, "Not found"));
});

module.exports = app;
