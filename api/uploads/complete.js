const { CompleteMultipartUploadCommand, PutObjectCommand } = require('@aws-sdk/client-s3');
const { getClient, getBucket, sendJson, readJson, cleanFilename, validId } = require('../_lib/storage');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
  try {
    const body = await readJson(req);
    const id = String(body.id || '');
    const key = String(body.key || '');
    const uploadId = String(body.uploadId || '');
    const filename = cleanFilename(body.filename);
    const size = Number(body.size);
    const type = String(body.type || 'application/octet-stream').slice(0, 200);
    const parts = Array.isArray(body.parts) ? body.parts : [];
    if (!validId(id) || key !== 'files/' + id + '/' + filename || !uploadId || !parts.length) {
      return sendJson(res, 400, { error: 'Invalid complete request' });
    }
    const cleanParts = parts.map((part) => ({
      PartNumber: Number(part.PartNumber),
      ETag: String(part.ETag || '')
    })).sort((a, b) => a.PartNumber - b.PartNumber);
    if (cleanParts.some((part) => !Number.isInteger(part.PartNumber) || !part.ETag)) {
      return sendJson(res, 400, { error: 'Invalid uploaded parts' });
    }

    const client = getClient();
    await client.send(new CompleteMultipartUploadCommand({
      Bucket: getBucket(), Key: key, UploadId: uploadId,
      MultipartUpload: { Parts: cleanParts }
    }));

    const metadata = { id, key, filename, size, type, uploadedAt: new Date().toISOString(), downloads: 0 };
    await client.send(new PutObjectCommand({
      Bucket: getBucket(), Key: 'meta/' + id + '.json',
      Body: JSON.stringify(metadata), ContentType: 'application/json'
    }));

    sendJson(res, 200, { id, sharePath: '/d/' + id });
  } catch (error) {
    sendJson(res, 500, { error: error.message || 'Upload could not finish' });
  }
};
