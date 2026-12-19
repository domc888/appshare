const { GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { getClient, getBucket, sendJson, validId } = require('../../_lib/storage');

module.exports = async (req, res) => {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed' });
  try {
    const id = String(req.query.id || '');
    if (!validId(id)) return sendJson(res, 400, { error: 'Invalid link' });
    const client = getClient();
    const metaResult = await client.send(new GetObjectCommand({
      Bucket: getBucket(), Key: 'meta/' + id + '.json'
    }));
    const metadata = JSON.parse(await metaResult.Body.transformToString());
    const safeName = encodeURIComponent(metadata.filename).replace(/'/g, '%27');
    const url = await getSignedUrl(client, new GetObjectCommand({
      Bucket: getBucket(), Key: metadata.key,
      ResponseContentType: metadata.type || 'application/octet-stream',
      ResponseContentDisposition: "attachment; filename*=UTF-8''" + safeName
    }), { expiresIn: 3600 });
    res.statusCode = 302;
    res.setHeader('Location', url);
    res.end();
  } catch (error) {
    sendJson(res, 404, { error: 'File not found' });
  }
};
