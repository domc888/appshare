const { GetObjectCommand } = require('@aws-sdk/client-s3');
const { getClient, getBucket, sendJson, validId } = require('../_lib/storage');

module.exports = async (req, res) => {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' });
  try {
    const id = String(req.query.id || '');
    if (!validId(id)) return sendJson(res, 400, { error: 'Invalid link' });
    const result = await getClient().send(new GetObjectCommand({
      Bucket: getBucket(), Key: 'meta/' + id + '.json'
    }));
    const metadata = JSON.parse(await result.Body.transformToString());
    sendJson(res, 200, {
      id: metadata.id, filename: metadata.filename, size: metadata.size,
      type: metadata.type, uploadedAt: metadata.uploadedAt
    });
  } catch (error) {
    sendJson(res, 404, { error: 'File not found' });
  }
};
