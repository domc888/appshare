const crypto = require('crypto');
const { CreateMultipartUploadCommand } = require('@aws-sdk/client-s3');
const { getClient, getBucket, sendJson, readJson, cleanFilename } = require('../_lib/storage');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
  try {
    const body = await readJson(req);
    const filename = cleanFilename(body.filename);
    const size = Number(body.size);
    const type = String(body.type || 'application/octet-stream').slice(0, 200);
    if (!Number.isFinite(size) || size < 0) return sendJson(res, 400, { error: 'Invalid file size' });

    const id = crypto.randomBytes(9).toString('base64url');
    const key = 'files/' + id + '/' + filename;
    const minPart = 8 * 1024 * 1024;
    const partSize = Math.max(minPart, Math.ceil(size / 9000 / (1024 * 1024)) * 1024 * 1024);
    const partCount = Math.max(1, Math.ceil(size / partSize));

    const created = await getClient().send(new CreateMultipartUploadCommand({
      Bucket: getBucket(), Key: key, ContentType: type
    }));

    sendJson(res, 200, { id, key, filename, size, type, uploadId: created.UploadId, partSize, partCount });
  } catch (error) {
    sendJson(res, 500, { error: error.message || 'Upload could not start' });
  }
};
