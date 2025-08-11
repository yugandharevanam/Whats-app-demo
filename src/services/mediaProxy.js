const axios = require('axios');
const meta = require('../config/meta');
const logger = require('../config/logger');

// Proxy to download media from WhatsApp Cloud API using the app token.
// Usage: GET /api/media/:mediaId
async function getMediaProxy(req, res) {
  const { mediaId } = req.params;
  if (!mediaId) return res.status(400).send('mediaId is required');
  try {
    // Step 1: Resolve media URL
    const metaUrl = `${meta.baseUrl}/${meta.apiVersion}/${mediaId}`;
    const metaResp = await axios.get(metaUrl, {
      headers: { Authorization: `Bearer ${meta.token}` },
    });
    const url = metaResp?.data?.url;
    if (!url) return res.status(404).send('Media URL not found');

    // Step 2: Download the binary
    const fileResp = await axios.get(url, {
      responseType: 'stream',
      headers: { Authorization: `Bearer ${meta.token}` },
    });

    // Forward headers and stream
    const contentType = fileResp.headers['content-type'] || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    if (fileResp.headers['content-disposition']) {
      res.setHeader('Content-Disposition', fileResp.headers['content-disposition']);
    }
    fileResp.data.pipe(res);
  } catch (error) {
    logger.error('getMediaProxy error: %s', error?.message || error);
    try {
      const type = String(req.query.type || '').toLowerCase();
      if (type === 'image') return res.redirect('/assets/placeholder-image.svg');
      if (type === 'audio') return res.redirect('/assets/placeholder-audio.svg');
      if (type === 'video') return res.redirect('/assets/placeholder-video.svg');
      return res.redirect('/assets/placeholder-file.svg');
    } catch (_) {
      res.status(500).send('Failed to fetch media');
    }
  }
}

module.exports = { getMediaProxy };


