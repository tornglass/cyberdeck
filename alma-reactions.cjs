const { createHash } = require('node:crypto');

const priorityJob = /\b(backup|restore|watchdog|heartbeat|health check|recovery|siteimprove)\b/i;
const eventLifetime = 120_000;

function createAlmaReactions() {
  const previous = new Map();
  let events = [];

  function record(source, rows, now) {
    const oldRows = previous.get(source) || new Map();
    const nextRows = new Map();
    for (const { key, name, at, ok } of rows) {
      const timestamp = Date.parse(at);
      const old = oldRows.get(key);
      if (!Number.isFinite(timestamp) || timestamp > now || typeof ok !== 'boolean') {
        if (old) nextRows.set(key, old);
        continue;
      }
      if (old && timestamp <= old.timestamp) {
        nextRows.set(key, old);
        continue;
      }

      const run = { timestamp, ok, incident: old?.incident };
      nextRows.set(key, run);
      if (!old || now - timestamp > 5 * 60_000) {
        run.incident = undefined;
        continue;
      }
      if (!ok && !old.ok) continue;

      const id = createHash('sha256').update(JSON.stringify([source, key, timestamp])).digest('hex').slice(0, 24);
      const kind = !ok ? 'failure' : old.incident ? 'recovery' : 'success';
      const incident = old.incident;
      run.incident = ok ? undefined : id;
      const priority = source === 'backup' || priorityJob.test(name.replace(/[-_]/g, ' '));
      const subject = source === 'backup' ? `MINI backup for ${name}` : `Hermes job ${name}`;
      const text = `${subject} ${!ok ? 'failed.' : kind === 'recovery' ? 'succeeded on a later run.' : 'completed.'}`;
      events.push({ id, kind, incident, text, district: source === 'backup' ? 'storage' : 'agents',
        voice: priority && kind !== 'success', seenAt: now });
    }
    previous.set(source, nextRows);
  }

  return {
    update(extended, now = Date.now()) {
      const { cron, backups } = extended;
      if (cron?.status === 'ok' && now - Date.parse(cron.updated) < 180_000) {
        record('hermes', cron.jobs.map(job => ({ key: job.id || job.name, name: job.name, at: job.lastRun,
          ok: job.lastStatus === 'ok' || job.lastStatus === 'success' ? true : job.lastStatus === 'error' ? false : null })), now);
      }
      if (backups?.status === 'ok' && now - Date.parse(backups.updated) < 300_000) {
        record('backup', backups.apps.map(backup => ({ key: backup.app, name: backup.app, at: backup.finished, ok: backup.ok })), now);
      }
      events = events.filter(event => now - event.seenAt < eventLifetime).slice(-40);
      return events;
    },
    forVoice(id, now = Date.now()) {
      const event = events.find(event => event.id === id && event.voice && now - event.seenAt < eventLifetime);
      if (event?.kind === 'failure' && events.some(later => later.incident === id)) return undefined;
      return event;
    },
  };
}

module.exports = { createAlmaReactions };
