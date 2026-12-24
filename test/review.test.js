import test from 'node:test';
import assert from 'node:assert/strict';
import handler, { allow, buildPrompt } from '../api/review.js';
import { problems } from '../src/problems.js';

const call = async (body, method = 'POST') => {
  const res = { status(c) { this.code = c; return this; }, json(d) { this.body = d; return this; } };
  await handler({ method, body, headers: {}, socket: {} }, res);
  return res;
};

test('rejects bad requests', async () => {
  assert.equal((await call({}, 'GET')).code, 405);
  assert.equal((await call({})).code, 400);
  const ok = { mode: 'review', problemId: 'two-sum', language: 'python', code: 'x' };
  assert.equal((await call({ ...ok, mode: 'toString' })).code, 400);
  assert.equal((await call({ ...ok, code: 'x'.repeat(6001) })).code, 413);
});

test('limits requests per minute', () => {
  for (let i = 0; i < 12; i++) assert.ok(allow('a', 1000));
  assert.equal(allow('a', 1000), false);
  assert.ok(allow('a', 62_000));
});

test('counts live tips apart from reviews', () => {
  for (let i = 0; i < 10; i++) assert.ok(allow('b', 1000, true));
  assert.equal(allow('b', 1000, true), false);
  assert.ok(allow('b', 1000));
});

test('every problem has constraints and starter code', () => {
  assert.equal(new Set(problems.map((p) => p.id)).size, problems.length);
  for (const p of problems) {
    assert.ok(p.constraints.length && p.examples.length, p.id);
    assert.doesNotMatch(Object.values(p.starter).join(), /undefined/, p.id);
  }
});

test('numbers code lines in the prompt', () => {
  const prompt = buildPrompt({ mode: 'review', problem: problems[0], language: 'python', code: 'a\nb' });
  assert.match(prompt, /1\| a\n2\| b/);
});

test('falls back to the second model when the first is overloaded', async (t) => {
  process.env.GEMINI_API_KEY = 'test';
  const urls = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    urls.push(url);
    return urls.length === 1
      ? new Response('busy', { status: 503 })
      : Response.json({ candidates: [{ content: { parts: [{ text: '{"hint":"ok"}' }] } }] });
  });
  const res = await call({ mode: 'hint', problemId: 'two-sum', language: 'python', code: 'x' });
  assert.deepEqual(res.body, { hint: 'ok' });
  assert.match(urls[1], /gemini-3\.1-flash-lite/);
});
