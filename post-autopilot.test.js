'use strict';
const test = require('node:test'); const assert = require('node:assert');
const { ensure, slotsFor, BANK, bodyOf, berlinToUtc } = require('./post-autopilot');
function fakePool(existing = []) {
  const posts = existing.slice();
  return { posts, async query(sql, p) {
    if (/GROUP BY client_id/.test(sql)) return { rows: [{ id: 4, n: 20 }] };
    if (/FROM clients/.test(sql)) return { rows: [{ id: 4 }] };
    if (/DELETE FROM posts/.test(sql)) { for (let i = posts.length - 1; i >= 0; i--) if ((posts[i].client_id != null && String(posts[i].client_id) !== String(p[0])) && p[1].includes(posts[i].content)) posts.splice(i, 1); return { rows: [] }; }
    if (/FROM posts/.test(sql)) return { rows: posts.map((x) => ({ content: x.content, scheduled_time: x.scheduled_time })) };
    if (/INSERT INTO posts/.test(sql)) { posts.push({ content: p[1], scheduled_time: p[3], platforms: p[2], client_id: p[0] }); return { rows: [] }; }
    throw new Error('unexpected sql ' + sql);
  } };
}
const NOW = new Date('2026-11-23T05:00:00Z');
test('Berlin time: winter and summer', () => { assert.strictEqual(berlinToUtc(2026, 11, 23, 9).toISOString(), '2026-11-23T08:00:00.000Z'); assert.strictEqual(berlinToUtc(2026, 7, 1, 9).toISOString(), '2026-07-01T07:00:00.000Z'); });
test('fills 3 slots a day for 7 days and is idempotent', async () => {
  const pool = fakePool(); const a = await ensure(pool, { now: NOW });
  assert.ok(a.added >= 20 && a.added <= 22, 'added ' + a.added);
  const b = await ensure(pool, { now: NOW }); assert.strictEqual(b.added, 0);
});
test('never repeats a text inside the horizon and not twice the same app per day', async () => {
  const pool = fakePool(); await ensure(pool, { now: NOW });
  const texts = pool.posts.map((p) => p.content); assert.strictEqual(new Set(texts).size, texts.length);
  const byDay = {}; for (const p of pool.posts) { const d = new Date(p.scheduled_time).toISOString().slice(0, 10); const link = p.content.split('\n\n')[1]; (byDay[d] = byDay[d] || []).push(link); }
  for (const [d, links] of Object.entries(byDay)) { const home = links.filter((l) => /promo/.test(l)).length; assert.ok(links.length - new Set(links).size <= home, d + ' repeats an app'); }
});
test('existing manual posts are not duplicated', async () => {
  const slot = slotsFor(NOW)[0].at.toISOString(); const pool = fakePool([{ content: 'manual post', scheduled_time: slot }]);
  await ensure(pool, { now: NOW }); assert.strictEqual(pool.posts.filter((p) => Math.abs(new Date(p.scheduled_time) - new Date(slot)) < 30 * 6e4).length, 1);
});
test('manual posts of any client one hour off still block the slot, and wrong-client autopilot posts are removed', async () => {
  const first = slotsFor(NOW)[0].at; const manual = new Date(first.getTime() + 60 * 6e4).toISOString();
  const wrong = { content: bodyOf(BANK[0]), scheduled_time: new Date(NOW.getTime() + 30 * 36e5).toISOString(), client_id: 1 };
  const pool = fakePool([{ content: 'manual', scheduled_time: manual, client_id: 9 }, wrong]);
  await ensure(pool, { now: NOW });
  assert.ok(!pool.posts.includes(wrong), 'wrong-client autopilot post removed');
  assert.strictEqual(pool.posts.filter((p) => Math.abs(new Date(p.scheduled_time) - first) < 90 * 6e4 && p.content !== 'manual').length, 0);
});
test('texts carry no invented claims', () => {
  const bad = [/\b(guarantee[sd]?|100% (safe|secure)|best in the world|#1|number one|world[- ]class)\b/i, /\b\d[\d.,]*\s?(users|players|customers|downloads|installs|reviews|stars)\b/i, /(€|\$|£)\s?\d/, /\b(trusted by|loved by|award[- ]winning|as seen (on|in))\b/i, /(google play|app store)\b.*\b(download|available)/i];
  for (const b of BANK) { for (const re of bad) assert.ok(!re.test(b.text), b.text); assert.ok(bodyOf(b).length < 700); }
});
