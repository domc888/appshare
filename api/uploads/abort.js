const { AbortMultipartUploadCommand } = require('@aws-sdk/client-s3');
const { getClient, getBucket, sendJson, readJson } = require('../_lib/storage');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
  try {
    const body = await readJson(req);
    const key = String(body.key || '');
    const uploadId = String(body.uploadId || '');
    if (!key.startsWith('files/') || !uploadId) return sendJson(res, 400, { error: 'Invalid abort request' });
    await getClient().send(new AbortMultipartUploadCommand({ Bucket: getBucket(), Key: key, UploadId: uploadId }));
    sendJson(res, 200, { ok: true });
  } catch (error) {
    sendJson(res, 500, { error: error.message || 'Abort failed' });
  }
};
