// Runs learner SQL in a private Postgres (PGlite/WebAssembly) inside the browser. Nothing is sent to a server.
import { PGlite } from "https://cdn.jsdelivr.net/npm/@electric-sql/pglite@0.6.4/dist/index.js";
const text = { rowMode: "array", parsers: new Proxy({}, { get: () => (v) => v }) };
let db;
const ready = (async () => { db = new PGlite(); await db.waitReady; postMessage({ type: "ready" }); })()
  .catch((e) => postMessage({ type: "fatal", message: String(e && e.message || e) }));
async function run(setup, sql) {
  try { await db.exec("ROLLBACK"); } catch (e) { /* no open transaction */ }
  await db.exec("RESET ALL; DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;" + setup);
  const out = await db.exec(sql, text);
  const withRows = out.filter((r) => r.fields && r.fields.length);
  const last = withRows[withRows.length - 1];
  return last ? { fields: last.fields.map((f) => f.name), rows: last.rows } : { fields: [], rows: [] };
}
onmessage = async ({ data }) => {
  await ready;
  if (!db) return;
  const reply = { id: data.id, type: "result" };
  try {
    reply.shown = await run(data.setup, data.sql);
    if (data.solution) {
      reply.expected = await run(data.setup, data.solution);
      reply.hidden = await run(data.setup + data.extra, data.sql);
      reply.hiddenExpected = await run(data.setup + data.extra, data.solution);
    }
  } catch (e) { reply.error = String(e && e.message || e); }
  for (const k of ["shown", "expected", "hidden", "hiddenExpected"]) if (reply[k] && reply[k].rows.length > 5000) reply[k].rows.length = 5000;
  postMessage(reply);
};
