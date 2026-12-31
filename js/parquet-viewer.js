/* Parquet viewer: file is read locally via hyparquet (MIT). Your file stays on your device — nothing is sent to a server. */
import { parquetMetadataAsync, parquetReadObjects } from 'https://cdn.jsdelivr.net/npm/hyparquet@1.35.4/src/hyparquet.js';
const input = document.getElementById('pq-file');
const out = document.getElementById('pq-out');
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
input.addEventListener('change', async () => {
  const file = input.files[0];
  if (!file) return;
  out.innerHTML = '<p>Reading ' + esc(file.name) + ' locally…</p>';
  try {
    const buf = await file.arrayBuffer();
    const meta = await parquetMetadataAsync(buf);
    const rows = await parquetReadObjects({ file: buf, rowEnd: 50 });
    const cols = meta.schema.filter(s => s.type).map(s => s.name + ' (' + s.type + ')');
    const total = Number(meta.num_rows);
    let html = '<p><strong>' + esc(file.name) + '</strong> · ' + total.toLocaleString('en-IN') +
      ' rows · ' + meta.row_groups.length + ' row group(s) · created by ' + esc(meta.created_by || 'unknown') + '</p>' +
      '<p><strong>Schema:</strong> ' + cols.map(esc).join(', ') + '</p>';
    if (rows.length) {
      const keys = Object.keys(rows[0]);
      html += '<div class="result-scroll"><table><thead><tr>' + keys.map(k => '<th>' + esc(k) + '</th>').join('') +
        '</tr></thead><tbody>' + rows.map(r => '<tr>' + keys.map(k =>
          '<td>' + (r[k] === null || r[k] === undefined ? '<em>NULL</em>' : esc(typeof r[k] === 'bigint' ? r[k].toString() : r[k])) + '</td>').join('') +
        '</tr>').join('') + '</tbody></table></div><p class="queued-note">Showing first ' + rows.length + ' of ' + total.toLocaleString('en-IN') + ' rows.</p>';
    }
    out.innerHTML = html;
  } catch (e) {
    out.innerHTML = '<p class="sql-status err">Could not read that file as Parquet: ' + esc(e.message || e) + '</p>';
  }
});
