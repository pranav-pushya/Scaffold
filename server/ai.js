const path = require('node:path');
const express = require('express');
const cors = require('cors');
const hostedPort = process.env.PORT;
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();
const accountLookup = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup';
const groqCompletions = 'https://api.groq.com/openai/v1/chat/completions';
const allowedRoles = new Set(['user', 'assistant', 'system']);
const requestsByUser = new Map();
let resetAt = 0;

app.use(cors({ origin: process.env.AI_ALLOWED_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '32kb' }));

app.post('/api/ai/chat', async (req, res) => {
  const idToken = req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!idToken) return res.status(401).json({ error: 'Sign in to use live AI.' });

  const { GROQ_API_KEY, FIREBASE_API_KEY } = process.env;
  if (!GROQ_API_KEY || !FIREBASE_API_KEY) {
    return res.status(503).json({ error: 'Live AI is unavailable.' });
  }

  const { messages, temperature = 0.7 } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 16 ||
      !messages.every((message) => allowedRoles.has(message?.role) && typeof message.content === 'string') ||
      !messages.some((message) => message.role === 'user' && message.content.trim()) ||
      !Number.isFinite(temperature) || temperature < 0 || temperature > 2) {
    return res.status(400).json({ error: 'Enter a valid chat message.' });
  }

  try {
    const accountResponse = await fetch(`${accountLookup}?key=${encodeURIComponent(FIREBASE_API_KEY)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
      signal: AbortSignal.timeout(5000),
    });
    if (accountResponse.status >= 500) {
      return res.status(503).json({ error: 'Sign-in verification is temporarily unavailable.' });
    }
    const account = accountResponse.ok ? (await accountResponse.json()).users?.[0] : null;
    if (!account?.localId || account.disabled) {
      return res.status(401).json({ error: 'Sign in again to use live AI.' });
    }

    const now = Date.now();
    if (now >= resetAt) {
      requestsByUser.clear();
      resetAt = now + 60_000;
    }
    const requestCount = requestsByUser.get(account.localId) || 0;
    if (requestCount >= 12) {
      return res.status(429).set('Retry-After', String(Math.ceil((resetAt - now) / 1000)))
        .json({ error: 'Too many AI requests. Try again shortly.' });
    }
    requestsByUser.set(account.localId, requestCount + 1);

    const groqResponse = await fetch(groqCompletions, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ_API_KEY}` },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        messages: messages.map(({ role, content }) => ({ role, content })),
        temperature,
        max_completion_tokens: 4096,
      }),
      signal: AbortSignal.timeout(25_000),
    });
    if (groqResponse.status === 429) {
      return res.status(429).json({ error: 'Live AI is busy. Try again shortly.' });
    }
    if (!groqResponse.ok) return res.status(502).json({ error: 'Live AI could not complete the request.' });

    const content = (await groqResponse.json()).choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      return res.status(502).json({ error: 'Live AI returned an empty response.' });
    }
    return res.json({ content });
  } catch {
    return res.status(503).json({ error: 'Live AI is temporarily unavailable.' });
  }
});

if (require.main === module) {
  const host = process.env.AI_HOST || '127.0.0.1';
  const port = Number(process.env.AI_PORT || hostedPort || 5001);
  app.listen(port, host, () => console.log(`Scaffold AI API listening on ${host}:${port}`));
}

module.exports = app;
