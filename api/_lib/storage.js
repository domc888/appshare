const { S3Client } = require('@aws-sdk/client-s3');

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error('Missing environment variable: ' + name);
  return value;
}

function getClient() {
  return new S3Client({
    region: process.env.S3_REGION || 'auto',
    endpoint: required('S3_ENDPOINT'),
    credentials: {
      accessKeyId: required('S3_ACCESS_KEY_ID'),
      secretAccessKey: required('S3_SECRET_ACCESS_KEY')
    },
    forcePathStyle: true
  });
}

function getBucket() {
  return required('S3_BUCKET');
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}

function cleanFilename(name) {
  const base = String(name || 'file').split(/[\\/]/).pop().trim();
  return (base || 'file').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 240) || 'file';
}

function validId(id) {
  return /^[A-Za-z0-9_-]{8,32}$/.test(String(id || ''));
}

module.exports = { getClient, getBucket, sendJson, readJson, cleanFilename, validId };
