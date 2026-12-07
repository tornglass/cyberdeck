const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createAlmaReactions } = require('../alma-reactions.cjs');

const start = Date.parse('2026-12-07T16:00:00Z');
const iso = offset => new Date(start + offset).toISOString();
const cron = (offset, lastStatus, name = 'Hermes watchdog', id = 'watchdog') => ({
  status: 'ok', updated: iso(offset), jobs: [{ id, name, lastStatus, lastRun: iso(offset) }],
});
const backups = (offset, ok) => ({
  status: 'ok', updated: iso(offset), apps: [{ app: 'Audiobookshelf', ok, finished: iso(offset) }],
});

test('priority failure is announced once and only a newer success confirms recovery', () => {
  const tracker = createAlmaReactions();
  assert.deepEqual(tracker.update({ cron: cron(0, 'ok') }, start), []);
  const [failure] = tracker.update({ cron: cron(1000, 'error') }, start + 1000);
  assert.equal(failure.kind, 'failure');
  assert.equal(tracker.forVoice(failure.id, start + 1000), failure);
  assert.deepEqual(tracker.update({ cron: cron(2000, 'error') }, start + 2000), [failure]);
  assert.deepEqual(tracker.update({ cron: { status: 'unknown' } }, start + 3000), [failure]);
  assert.deepEqual(tracker.update({ cron: cron(1000, 'ok') }, start + 4000), [failure]);
  const [, recovery] = tracker.update({ cron: cron(5000, 'ok') }, start + 5000);
  assert.equal(recovery.kind, 'recovery');
  assert.equal(recovery.incident, failure.id);
  assert.equal(tracker.forVoice(failure.id, start + 5000), undefined);
  assert.equal(tracker.forVoice(recovery.id, start + 5000), recovery);
  assert.deepEqual(tracker.update({}, start + 125_001), []);
});

test('startup, unknown outcomes and routine successes never qualify for speech', () => {
  const tracker = createAlmaReactions();
  assert.deepEqual(tracker.update({ backups: backups(0, false) }, start), []);
  assert.deepEqual(tracker.update({ backups: backups(1000, null) }, start + 1000), []);
  const [success] = tracker.update({ backups: backups(2000, true) }, start + 2000);
  assert.equal(success.kind, 'success');
  assert.equal(tracker.forVoice(success.id, start + 2000), undefined);
  tracker.update({ cron: cron(3000, 'ok', 'Routine digest', 'digest') }, start + 3000);
  const [, failure] = tracker.update({ cron: cron(4000, 'error', 'Routine digest', 'digest') }, start + 4000);
  assert.equal(failure.kind, 'failure');
  assert.equal(tracker.forVoice(failure.id, start + 4000), undefined);
});
