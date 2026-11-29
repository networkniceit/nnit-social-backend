const assert = require('assert');
const { instagramUpgrades } = require('./post-autopilot');
const img = JSON.stringify([{ type: 'image', url: 'https://x.example/a.png' }]);
const rows = [
  { id: 1, platforms: '["facebook","linkedin"]', media: img, scheduled_time: '2026-11-30T12:00:00.000Z' },      // 13:00 Berlin winter -> upgrade
  { id: 2, platforms: '["facebook","linkedin"]', media: img, scheduled_time: '2026-11-30T08:00:00.000Z' },      // 09:00 -> no
  { id: 3, platforms: '["facebook"]', media: img, scheduled_time: '2026-11-30T17:00:00.000Z' },                 // 18:00 -> no
  { id: 4, platforms: '["facebook","linkedin","instagram"]', media: img, scheduled_time: '2026-12-01T12:00:00.000Z' }, // already -> no
  { id: 5, platforms: '["facebook","linkedin"]', media: '[]', scheduled_time: '2026-12-02T12:00:00.000Z' },     // no picture -> no
  { id: 6, platforms: ['facebook','linkedin'], media: JSON.parse(img), scheduled_time: '2026-07-10T11:00:00.000Z' }, // 13:00 Berlin summer -> upgrade
];
const out = instagramUpgrades(rows);
assert.deepStrictEqual(out.map((x) => x.id), [1, 6]);
assert.deepStrictEqual(out[0].platforms, ['facebook', 'linkedin', 'instagram']);
assert.deepStrictEqual(instagramUpgrades(out.map((u) => ({ id: u.id, platforms: JSON.stringify(u.platforms), media: img, scheduled_time: '2026-11-30T12:00:00.000Z' }))), []); // second run changes nothing
console.log('instagram-upgrade: ok');
