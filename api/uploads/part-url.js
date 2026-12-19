const { UploadPartCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { getClient, getBucket, sendJson, readJson } = require('../_lib/storage');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
  try {
    const body = await readJson(req);
    const key = String(body.key || '');
    const uploadId = String(body.uploadId || '');
    const partNumber = Number(body.partNumber);
    if (!key.startsWith('files/') || !uploadId || !Number.isInteger(partNumber) || partNumber < 1 || partNumber > 10000) {
      return sendJson(res, 400, { error: 'Invalid part request' });
    }
    const url = await getSignedUrl(getClient(), new UploadPartCommand({
      Bucket: getBucket(), Key: key, UploadId: uploadId, PartNumber: partNumber
    }), { expiresIn: 3600 });
    sendJson(res, 200, { url });
  } catch (error) {
    sendJson(res, 500, { error: error.message || 'Part URL failed' });
  }
};
