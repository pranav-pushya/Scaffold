const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const { once } = require('node:events');

process.env.GROQ_API_KEY = 'fake-groq-test-key';
process.env.FIREBASE_API_KEY = 'fake-firebase-test-key';
const app = require('../ai');
const request = globalThis.fetch;
let server;

const messages = [{ role: 'user', content: 'Explain React state.' }];

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

function postChat(token, payload = { messages }) {
  return request(`http://127.0.0.1:${server.address().port}/api/ai/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(payload),
  });
}

test('missing authentication and invalid input never reach upstream services', async (t) => {
  const upstream = t.mock.method(globalThis, 'fetch', async () => assert.fail('Unexpected upstream call'));
  assert.equal((await postChat()).status, 401);
  assert.equal((await postChat('test-token', { messages: [] })).status, 400);
  assert.equal(upstream.mock.callCount(), 0);
});

test('a rejected Firebase token does not reach Groq', async (t) => {
  const upstream = t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(new URL(url).hostname, 'identitytoolkit.googleapis.com');
    return new Response(null, { status: 400 });
  });
  assert.equal((await postChat('invalid-token')).status, 401);
  assert.equal(upstream.mock.callCount(), 1);
});

test('authenticated completion sends each credential only to its intended service', async (t) => {
  const seen = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen.push({ url: new URL(url), headers: options.headers, body: JSON.parse(options.body) });
    if (seen.length === 1) return Response.json({ users: [{ localId: 'test-user' }] });
    return Response.json({ choices: [{ message: { content: 'State stores component data.' } }] });
  });

  const res = await postChat('test-id-token', { messages, model: 'ignore-this' });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { content: 'State stores component data.' });
  assert.equal(seen.length, 2);
  assert.equal(seen[0].url.hostname, 'identitytoolkit.googleapis.com');
  assert.deepEqual(seen[0].body, { idToken: 'test-id-token' });
  assert.equal(seen[0].headers.Authorization, undefined);
  assert.equal(seen[1].url.hostname, 'api.groq.com');
  assert.equal(seen[1].headers.Authorization, 'Bearer fake-groq-test-key');
  assert.deepEqual(seen[1].body.messages, messages);
  assert.equal(seen[1].body.model, 'openai/gpt-oss-20b');
});

test('provider error details stay on the server', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (new URL(url).hostname === 'identitytoolkit.googleapis.com') {
      return Response.json({ users: [{ localId: 'test-user' }] });
    }
    return Response.json({ error: 'internal details' }, { status: 500 });
  });

  const res = await postChat('test-id-token');
  assert.equal(res.status, 502);
  assert.deepEqual(await res.json(), { error: 'Live AI could not complete the request.' });
});
