const test = require('node:test'), assert = require('node:assert'), fs = require('fs');
const s = fs.readFileSync(__dirname + '/server.js', 'utf8');
const src = s.slice(s.indexOf('const publishToLinkedin'), s.indexOf('const publishToTiktok'));
const mk = (axios) => new Function('axios', 'console', 'process', src + ';return publishToLinkedin;')(axios, { error() {} }, process);
const acct = { access_token: 'T', account_id: 'U' };
const img = JSON.stringify([{ type: 'image', url: 'https://x/y.png' }]);
function ax(fail) {
  const calls = [];
  return { calls,
    post: async (u, b, o) => { calls.push(['post', u, b, o]);
      if (/images\?action=initializeUpload/.test(u)) { if (fail === 'init') throw new Error('init'); return { data: { value: { uploadUrl: 'https://up/1', image: 'urn:li:image:A' } } }; }
      if (/rest\/posts/.test(u)) { if (fail === 'post') throw new Error('post'); return { data: {}, headers: { 'x-restli-id': 'urn:li:share:9' } }; }
      return { data: { id: 'urn:li:share:T' } }; },
    get: async (u) => { calls.push(['get', u]); return { data: Buffer.from('x'), headers: { 'content-type': 'image/png' } }; },
    put: async (u) => { calls.push(['put', u]); if (fail === 'put') throw new Error('put'); return {}; } };
}
test('image post: initialize, fetch, upload, Posts API with image urn and version header', async () => {
  const a = ax(); const r = await mk(a)({ content: 'Hi (test) #tag', media: img }, acct);
  assert.deepStrictEqual(a.calls.map((c) => c[0]), ['post', 'get', 'put', 'post']);
  assert.strictEqual(a.calls[0][3].headers['LinkedIn-Version'], '202609');
  const body = a.calls[3][2]; assert.strictEqual(body.content.media.id, 'urn:li:image:A'); assert.strictEqual(body.author, 'urn:li:person:U');
  assert.strictEqual(body.commentary, 'Hi \\(test\\) #tag');
  assert.strictEqual(r.success, true); assert.strictEqual(r.with_image, true); assert.strictEqual(r.post_id, 'urn:li:share:9');
});
test('no media: single text post (ugcPosts, unchanged)', async () => {
  const a = ax(); await mk(a)({ content: 'hi', media: '[]' }, acct);
  assert.strictEqual(a.calls.length, 1); assert.strictEqual(a.calls[0][2].specificContent['com.linkedin.ugc.ShareContent'].shareMediaCategory, 'NONE');
});
test('any picture failure falls back to exactly one text post', async () => {
  for (const f of ['init', 'put', 'post']) {
    const a = ax(f); const r = await mk(a)({ content: 'hi', media: img }, acct);
    assert.strictEqual(r.success, true);
    assert.strictEqual(a.calls.filter((c) => c[0] === 'post' && /ugcPosts/.test(c[1])).length, 1, f);
  }
});
