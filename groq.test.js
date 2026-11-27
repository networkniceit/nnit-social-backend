const test = require('node:test'), assert = require('node:assert'), fs = require('fs');
const s = fs.readFileSync(__dirname + '/server.js', 'utf8');
const src = s.slice(s.indexOf('/* groq-model-fallback-v1 */'), s.indexOf('const publishToLinkedin'));
const mk = (groq) => new Function('groq', 'process', src + ';return groqCreate;')(groq, { env: {} });
const nf = (m) => Object.assign(new Error('404'), { status: 404, error: { error: { message: 'The model `' + m + '` does not exist or you do not have access to it.' } } });
test('falls through missing models and returns the first that works', async () => {
  const tried = []; const groq = { chat: { completions: { create: async (p) => { tried.push(p.model); if (p.model === 'llama-3.3-70b-versatile') throw nf(p.model); return { choices: [{ message: { content: 'ok' } }], model: p.model }; } } } };
  const r = await mk(groq)({ messages: [], max_tokens: 200 });
  assert.deepStrictEqual(tried, ['llama-3.3-70b-versatile', 'openai/gpt-oss-120b']); assert.strictEqual(r.model, 'openai/gpt-oss-120b');
});
test('gpt-oss gets low reasoning and room for the answer', async () => {
  let seen; const groq = { chat: { completions: { create: async (p) => { if (!p.model.startsWith('openai/')) throw nf(p.model); seen = p; return {}; } } } };
  await mk(groq)({ messages: [], max_tokens: 200 }); assert.strictEqual(seen.reasoning_effort, 'low'); assert.ok(seen.max_tokens >= 800);
});
test('non-model errors are not retried', async () => {
  let n = 0; const groq = { chat: { completions: { create: async () => { n++; throw Object.assign(new Error('bad key'), { status: 401 }); } } } };
  await assert.rejects(mk(groq)({ messages: [] })); assert.strictEqual(n, 1);
});
