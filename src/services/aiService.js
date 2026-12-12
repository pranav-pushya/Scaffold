/**
 * Shared Groq AI Service for Scaffold
 * Used by both the full Assistant page (Assistant.jsx) and the ambient floating widget (AiBubble.jsx).
 */

const chatEndpoint = import.meta.env.VITE_AI_API_URL?.trim() ||
  (import.meta.env.DEV ? 'http://127.0.0.1:5001/api/ai/chat' : '');

export const isLiveAiConfigured = Boolean(chatEndpoint);

export function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function formatMarkdownToHtml(md) {
  if (!md) return '';
  return escapeHtml(md)
    .replace(/```([\s\S]*?)```/g, (match, code) => (
      `<pre class="p-3 rounded-lg border my-2 font-mono text-[11px] overflow-x-auto" style="background: var(--bg); border-color: var(--border);"><code>${code.trim()}</code></pre>`
    ))
    .replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded font-mono text-[11px]" style="background: rgba(var(--accent-rgb), 0.1); color: var(--accent);">$1</code>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\n\n/g, '<br/><br/>')
    .replace(/\n/g, '<br/>');
}

/**
 * Request a completion from Scaffold's authenticated AI server.
 */
export async function callGroqChat({
  user,
  messages = [],
  systemPrompt = '',
  temperature = 0.7
}) {
  if (!isLiveAiConfigured) {
    throw new Error('LIVE_AI_UNAVAILABLE');
  }
  if (!user) throw new Error('Sign in to use live AI.');

  const idToken = await user.getIdToken();

  const payloadMessages = [];
  if (systemPrompt) {
    payloadMessages.push({ role: 'system', content: systemPrompt });
  }
  payloadMessages.push(...messages);

  const res = await fetch(chatEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${idToken}`
    },
    body: JSON.stringify({
      messages: payloadMessages,
      temperature
    }),
    signal: AbortSignal.timeout(35_000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || typeof data.content !== 'string') {
    throw new Error(data.error || 'Live AI could not complete the request.');
  }

  return data.content;
}
