'use strict';
const test = require('node:test'); const assert = require('node:assert');
const { mediaOfPost, tweetText, makePublishers } = require('./social-delegate');
test('mediaOfPost reads image and video, only https', () => {
  assert.deepStrictEqual(mediaOfPost({ media: JSON.stringify([{ type: 'image', url: 'https://a/x.png' }]) }), { image: 'https://a/x.png', video: null });
  assert.deepStrictEqual(mediaOfPost({ media: [{ type: 'video', url: 'https://a/v.mp4' }] }), { image: null, video: 'https://a/v.mp4' });
  assert.deepStrictEqual(mediaOfPost({ media: [{ type: 'image', url: 'http://a/x.png' }] }), { image: null, video: null });
  assert.deepStrictEqual(mediaOfPost({ media: 'not json' }), { image: null, video: null });
});
test('tweetText keeps short text and keeps the link when shortening', () => {
  assert.strictEqual(tweetText('Hello world'), 'Hello world');
  const long = 'Word '.repeat(120) + 'see https://nnit-enterprise-web-production.up.railway.app/promo/index.html';
  const t = tweetText(long);
  const weighted = (x) => Array.from(x.replace(/https?:\/\/\S+/g, 'x'.repeat(23))).length;
  assert.ok(weighted(t) <= 280, 'len ' + weighted(t));
  assert.ok(t.endsWith('https://nnit-enterprise-web-production.up.railway.app/promo/index.html'));
  assert.ok(t.includes('…'));
  const noUrl = tweetText('x'.repeat(400));
  assert.ok(Array.from(noUrl).length <= 280);
});
test('instagram and youtube skip honestly without media; instagram sends the right body', async () => {
  const calls = [];
  const axios = { post: async (u, b) => { calls.push([u, b]); return { data: { success: true, postId: 'IG1', tweetId: 'T1', videoId: 'V1' } }; } };
  const p = makePublishers(axios, 4000);
  const none = await p.instagram({ content: 'c', media: '[]' });
  assert.strictEqual(none.skipped, true); assert.strictEqual(calls.length, 0);
  const ig = await p.instagram({ content: 'c', media: [{ type: 'image', url: 'https://a/x.png' }] });
  assert.strictEqual(ig.success, true); assert.strictEqual(ig.post_id, 'IG1');
  assert.strictEqual(calls[0][0], 'http://127.0.0.1:4000/api/instagram/post'); assert.strictEqual(calls[0][1].imageUrl, 'https://a/x.png');
  const yt0 = await p.youtube({ content: 'c', media: [{ type: 'image', url: 'https://a/x.png' }] });
  assert.strictEqual(yt0.skipped, true);
  const yt = await p.youtube({ content: 'Title line\nmore', media: [{ type: 'video', url: 'https://a/v.mp4' }] });
  assert.strictEqual(yt.post_id, 'V1'); assert.strictEqual(calls[1][1].title, 'Title line');
  const tw = await p.twitter({ content: 'hi' });
  assert.strictEqual(tw.post_id, 'T1');
});
test('a failing route throws a readable message', async () => {
  const axios = { post: async () => { const e = new Error('boom'); e.response = { data: { error: 'Twitter session expired' } }; throw e; } };
  await assert.rejects(() => makePublishers(axios, 1).twitter({ content: 'x' }), /Twitter session expired/);
});
