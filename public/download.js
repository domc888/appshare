const id = location.pathname.split('/').filter(Boolean).pop();
const nameEl = document.getElementById('name');
const meta = document.getElementById('meta');
const button = document.getElementById('download');
const errorEl = document.getElementById('error');
function formatSize(bytes) {
  const units = ['B','KB','MB','GB','TB']; let value = bytes; let unit = 0;
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit++; }
  return value.toFixed(unit ? 2 : 0) + ' ' + units[unit];
}
fetch('/api/files/' + encodeURIComponent(id))
  .then(async (response) => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'File not found');
    return data;
  })
  .then((data) => {
    document.title = 'Download ' + data.filename;
    nameEl.textContent = data.filename;
    meta.textContent = formatSize(data.size) + ' · Uploaded ' + new Date(data.uploadedAt).toLocaleString();
    button.href = '/api/files/' + encodeURIComponent(id) + '/download';
    button.classList.remove('disabled');
  })
  .catch((error) => {
    nameEl.textContent = 'File not found';
    errorEl.textContent = error.message;
  });
