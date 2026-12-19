const drop = document.getElementById('drop');
const input = document.getElementById('file');
const panel = document.getElementById('panel');
const nameEl = document.getElementById('name');
const sizeEl = document.getElementById('size');
const fill = document.getElementById('fill');
const statusEl = document.getElementById('status');
const percentEl = document.getElementById('percent');
const uploadBtn = document.getElementById('upload');
const cancelBtn = document.getElementById('cancel');
const share = document.getElementById('share');
const link = document.getElementById('link');
const copyBtn = document.getElementById('copy');
const errorEl = document.getElementById('error');
let selected = null;
let cancelled = false;
let active = null;

function formatSize(bytes) {
  const units = ['B','KB','MB','GB','TB'];
  let value = bytes; let unit = 0;
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit++; }
  return value.toFixed(unit ? 2 : 0) + ' ' + units[unit];
}
function setFile(file) {
  selected = file; cancelled = false; active = null;
  panel.hidden = false; share.hidden = true; errorEl.textContent = '';
  nameEl.textContent = file.name; sizeEl.textContent = formatSize(file.size);
  fill.style.width = '0%'; percentEl.textContent = '0%'; statusEl.textContent = 'Ready';
  uploadBtn.disabled = false; cancelBtn.hidden = true;
}
document.getElementById('choose').onclick = () => input.click();
drop.onclick = (event) => { if (event.target.id !== 'choose') input.click(); };
input.onchange = () => { if (input.files[0]) setFile(input.files[0]); };
['dragenter','dragover'].forEach((name) => drop.addEventListener(name, (event) => { event.preventDefault(); drop.classList.add('drag'); }));
['dragleave','drop'].forEach((name) => drop.addEventListener(name, (event) => { event.preventDefault(); drop.classList.remove('drag'); }));
drop.addEventListener('drop', (event) => { const file = event.dataTransfer.files[0]; if (file) setFile(file); });

async function postJson(url, body) {
  const response = await fetch(url, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}
function uploadPart(url, blob, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.upload.onprogress = (event) => { if (event.lengthComputable) onProgress(event.loaded); };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.getResponseHeader('ETag'));
      else reject(new Error('Part upload failed: ' + xhr.status));
    };
    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.send(blob);
  });
}
async function uploadWithRetry(partNumber, blob, onProgress) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const signed = await postJson('/api/uploads/part-url', { key:active.key, uploadId:active.uploadId, partNumber });
      const etag = await uploadPart(signed.url, blob, onProgress);
      if (!etag) throw new Error('Storage did not return ETag. Check bucket CORS ExposeHeaders.');
      return etag;
    } catch (error) {
      lastError = error;
      if (cancelled) throw error;
      statusEl.textContent = 'Retrying part ' + partNumber + '...';
      await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    }
  }
  throw lastError;
}
uploadBtn.onclick = async () => {
  if (!selected) return;
  cancelled = false; errorEl.textContent = ''; share.hidden = true;
  uploadBtn.disabled = true; cancelBtn.hidden = false;
  try {
    statusEl.textContent = 'Starting upload...';
    active = await postJson('/api/uploads/init', { filename:selected.name, size:selected.size, type:selected.type });
    const parts = [];
    const loadedByPart = new Array(active.partCount).fill(0);
    let nextPart = 1;
    async function worker() {
      while (nextPart <= active.partCount) {
        if (cancelled) throw new Error('Upload cancelled');
        const partNumber = nextPart++;
        const start = (partNumber - 1) * active.partSize;
        const blob = selected.slice(start, Math.min(start + active.partSize, selected.size));
        const etag = await uploadWithRetry(partNumber, blob, (loaded) => {
          loadedByPart[partNumber - 1] = loaded;
          const total = loadedByPart.reduce((sum, value) => sum + value, 0);
          const percent = selected.size ? Math.min(100, Math.floor(total / selected.size * 100)) : 100;
          fill.style.width = percent + '%'; percentEl.textContent = percent + '%';
          statusEl.textContent = 'Uploading ' + formatSize(total) + ' of ' + formatSize(selected.size);
        });
        loadedByPart[partNumber - 1] = blob.size;
        parts.push({ PartNumber:partNumber, ETag:etag });
      }
    }
    await Promise.all([worker(), worker(), worker()]);
    if (cancelled) throw new Error('Upload cancelled');
    statusEl.textContent = 'Finishing...';
    const done = await postJson('/api/uploads/complete', {
      id:active.id, key:active.key, uploadId:active.uploadId,
      filename:active.filename, size:selected.size, type:selected.type, parts
    });
    fill.style.width = '100%'; percentEl.textContent = '100%'; statusEl.textContent = 'Done';
    link.value = location.origin + done.sharePath;
    share.hidden = false; cancelBtn.hidden = true;
  } catch (error) {
    errorEl.textContent = error.message;
    statusEl.textContent = cancelled ? 'Cancelled' : 'Failed';
    if (active && cancelled) postJson('/api/uploads/abort', { key:active.key, uploadId:active.uploadId }).catch(() => {});
    uploadBtn.disabled = false; cancelBtn.hidden = true;
  }
};
cancelBtn.onclick = () => { cancelled = true; statusEl.textContent = 'Cancelling...'; };
copyBtn.onclick = async () => { await navigator.clipboard.writeText(link.value); copyBtn.textContent = 'Copied'; setTimeout(() => copyBtn.textContent = 'Copy link', 1500); };
