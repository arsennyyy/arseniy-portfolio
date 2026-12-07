import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function createMailOutbox({ path, retryMs, sendMail }) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA secure_delete = ON;
    CREATE TABLE IF NOT EXISTS contact_outbox (
      id TEXT PRIMARY KEY,
      payload TEXT,
      retry_at INTEGER NOT NULL,
      sent_at INTEGER
    );
  `);
  const insert = db.prepare('INSERT OR IGNORE INTO contact_outbox (id, payload, retry_at) VALUES (?, ?, ?)');
  const get = db.prepare('SELECT * FROM contact_outbox WHERE id = ?');
  const getReceipt = db.prepare('SELECT sent_at FROM contact_outbox WHERE id = ?');
  const pending = db.prepare('SELECT id FROM contact_outbox WHERE sent_at IS NULL AND retry_at <= ? ORDER BY retry_at LIMIT 10');
  const markSent = db.prepare('UPDATE contact_outbox SET payload = NULL, sent_at = ? WHERE id = ?');
  const postpone = db.prepare('UPDATE contact_outbox SET retry_at = ? WHERE id = ?');
  const active = new Map();

  async function deliver(id) {
    const job = get.get(id);
    if (job.sent_at !== null) return 'sent';
    const inflight = active.get(id);
    if (inflight) return inflight;
    if (!sendMail || job.retry_at > Date.now()) return 'queued';

    const attempt = (async () => {
      try {
        await sendMail(JSON.parse(job.payload), id);
      } catch (error) {
        postpone.run(Date.now() + retryMs, id);
        console.error('Mail delivery deferred:', error.code || 'SMTP_ERROR', error.command || '', error.responseCode || '');
        return 'queued';
      }
      markSent.run(Date.now(), id);
      return 'sent';
    })();
    active.set(id, attempt);
    try { return await attempt; }
    finally { active.delete(id); }
  }

  let draining = false;
  async function retry() {
    if (!sendMail || draining) return;
    draining = true;
    try {
      for (const { id } of pending.all(Date.now())) await deliver(id);
    } catch (error) {
      console.error('Mail queue retry failed:', error.code || 'OUTBOX_ERROR');
    } finally { draining = false; }
  }
  setInterval(() => void retry(), Math.min(retryMs, 30000)).unref();
  void retry();

  return {
    status(id) {
      const receipt = getReceipt.get(id);
      return receipt ? (receipt.sent_at === null ? 'queued' : 'sent') : null;
    },
    async submit(id, lead) {
      insert.run(id, JSON.stringify(lead), Date.now());
      return deliver(id);
    },
  };
}
