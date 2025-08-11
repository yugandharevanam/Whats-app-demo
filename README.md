# WhatsApp Cloud API Demo

WhatsApp messaging backend with a WhatsApp-like web UI. Built with Node.js, Express, MongoDB and the WhatsApp Cloud API.

## Stack
- Node.js + Express
- MongoDB (via Mongoose)
- WhatsApp Cloud API (Meta)
- Frontend: vanilla HTML/CSS/JS (`public/index.html`)

## Prerequisites
- Node 18+
- MongoDB (local or Atlas)
- WhatsApp Cloud API app + permanent access token

## Setup
1) Install
```
npm install
```

2) Environment
Create `.env` in project root:
```
PORT=8000
MONGODB_URI=mongodb://127.0.0.1:27017/whatsapp_demo
# MONGO_URI=  # alternative key
JWT_SECRET=replace-with-any-random-string

# WhatsApp Cloud API
META_TOKEN=EAAG...your-permanent-token
PHONE_NUMBER_ID=1xxxxxxxxxxxxxx
VERIFY_TOKEN=any-verify-token-you-choose
```

### Quick start using sample.env (two terminals)
- Terminal A (API):
  ```powershell
  # from project root
  Copy-Item -Path sample.env -Destination .env -Force   # or: copy sample.env .env
  npm install
  npm run dev
  ```
- Terminal B (tunnel):
  ```powershell
  npx ngrok http 8000
  # copy the https forwarding URL shown by ngrok
  ```
- In Meta Developer Dashboard → WhatsApp → Configuration:
  - Callback URL: https://<your-ngrok-domain>/webhook
  - Verify Token: use VERIFY_TOKEN from .env (you can keep the value from sample.env or change it)
  - Subscribe the “messages” field
- Open the UI: http://localhost:8000/ui

3) Run
```
npm run dev   # nodemon
# or
npm start
```
Open UI: http://localhost:8000/ui

## Scripts (package.json)
- dev: `nodemon index.js`
- start: `node index.js`

## Project Structure
```
Whats_app_demo/
  package.json          # scripts, deps
  index.js              # starts HTTP server
  app.js                # Express app, routes, middlewares
  public/
    index.html          # WhatsApp-like UI (sidebar + chat)
    assets/             # local placeholders for media
  src/
    config/             # config.js (env), logger, morgan, meta
    controllers/        # sendMessage, receiveWebhook, messages
    middlwares/         # errors, rateLimiter, upload (multer)
    models/             # Message, Contact
    routers/            # v1 router (extensible)
    services/           # mediaProxy (Meta download/placeholder)
    utils/              # helpers
  uploads/              # user uploads (created at runtime)
```

## UI (public/)
- Left sidebar lists conversations; click + to add a number (waId)
- Center chat shows bubbles (inbound blue, outbound green)
- Paperclip uploads a local file (image/audio/video/document)
- Composer sends text or attached media
- Inbound media fetched via proxy; if Meta denies, a local placeholder is shown

## API (selected)
- POST `/api/send`
  - One of: `text`, `imageUrl`, `audioUrl`, `videoUrl`, `documentUrl`, or `template`
  - Example:
```
{
  "to": "15551234567",
  "text": "hello",
  "imageUrl": "/uploads/photo.jpg",
  "caption": "optional"
}
```
- GET `/api/messages?waId=15551234567&limit=200` — list messages for a chat
- GET `/api/conversations` — latest message per number
- GET `/api/contacts`, POST `/api/contacts` — manage contacts
- POST `/api/upload` — multipart upload (field `file`), returns `{ url }`
- GET `/api/media/:mediaId` — proxy Meta media (UI appends `?type=image|audio|video|document`)
- GET `/webhook` — verify (Meta calls with hub params)
- POST `/webhook` — receive WhatsApp events

## Webhook (Meta) Setup
1. Run the server and expose it: `npx ngrok http 8000`
2. In Meta Developer Dashboard → WhatsApp → Configuration:
   - Callback URL: `https://<your-ngrok-domain>/webhook`
   - Verify Token: same as `VERIFY_TOKEN` in `.env`
   - Subscribe “messages” field for your WABA
3. Send a message to your test number and watch it appear in `/ui`

## Notes & Troubleshooting
- Port in use: free it (`netstat -ano | findstr :8000`, then `taskkill /PID <pid> /F` on Windows)
- Mongo errors: ensure `MONGODB_URI` is reachable
- Inbound media 401/403: token expired/invalid; UI will show a local placeholder until `META_TOKEN` is updated
- Local uploads: UI sends relative URLs `/uploads/...`; server converts them to absolute before calling Meta

## License
MIT
