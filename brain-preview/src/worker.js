import { DurableObject } from 'cloudflare:workers';
import { moodsAt, systemPrompt, rude, REFUSAL, ASLEEP } from './personality.js';

const DAY = 86_400_000;
const MINUTE = 60_000;
const MAX_TURNS = 17;
// Reserve for two Llama Guard calls and one bounded generation. Never refund failures.
const TURN_NEURONS = 330;
const BUDGET = 5_610;
const MAX_MESSAGE_BYTES = 380;
const GUARD = '@cf/meta/llama-guard-3-8b';
const CHAT = '@cf/meta/llama-3.1-8b-instruct-fp8-fast';
const encoder = new TextEncoder();

const json = (body, status = 200, extra = {}) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store', ...extra },
});

async function readMessage(request) {
  if (!request.body || Number(request.headers.get('content-length')) > 1_600) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let body = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 1_600) { await reader.cancel(); return null; }
    body += decoder.decode(value, { stream: true });
  }
  try {
    const data = JSON.parse(body + decoder.decode());
    const message = typeof data?.message === 'string' ? data.message.trim() : '';
    return message && encoder.encode(message).byteLength <= MAX_MESSAGE_BYTES ? message : null;
  } catch { return null; }
}

function routeSession(request) {
  const cookie = request.headers.get('cookie')?.match(/(?:^|;\s*)chicken_session=([a-f0-9-]{36})(?:;|$)/i)?.[1];
  return cookie || crypto.randomUUID();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (url.pathname !== '/api/chat' && url.pathname !== '/api/session') return json({ error: 'Not found.' }, 404);
    const chat = url.pathname === '/api/chat';
    if (request.method !== (chat ? 'POST' : 'GET')) return json({ error: 'Method not allowed.' }, 405);
    let message = null;
    if (chat) {
      if (request.headers.get('origin') !== url.origin || !request.headers.get('content-type')?.startsWith('application/json')) {
        return json({ error: 'Send messages from the coop page.' }, 403);
      }
      message = await readMessage(request);
      if (!message) return json({ error: 'Give me a short message, up to 380 bytes.' }, 400);
    }
    const session = routeSession(request);
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    try {
      const coop = env.COOP.getByName('preview');
      const result = chat ? await coop.chat(session, ip, message) : await coop.session(session);
      return json(result.body, result.status, {
        'Set-Cookie': `chicken_session=${session}; Path=/; HttpOnly; Secure; SameSite=Strict`,
        ...(result.retryAfter ? { 'Retry-After': String(result.retryAfter) } : {}),
      });
    } catch {
      return json({ reply: 'A fox rattled the coop wiring. Try again in a minute.' }, 503);
    }
  },
};

export class Coop extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, at INTEGER NOT NULL, moods TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS limits (key TEXT PRIMARY KEY, expires INTEGER NOT NULL, count INTEGER NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS config (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
    if (!this.value('SELECT value FROM config WHERE key = ?', 'salt')) {
      this.sql.exec('INSERT INTO config VALUES (?, ?)', 'salt', crypto.randomUUID());
    }
  }

  value(query, ...args) {
    return this.sql.exec(query, ...args).toArray()[0];
  }

  current(id, now) {
    const row = this.value('SELECT at, moods FROM sessions WHERE id = ?', id);
    return row && now - row.at < DAY ? { at: row.at, values: JSON.parse(row.moods) } : null;
  }

  session(id) {
    const now = Date.now();
    return { status: 200, body: { moods: moodsAt(this.current(id, now), now) } };
  }

  async chat(id, ip, message) {
    const now = Date.now();
    const day = Math.floor(now / DAY);
    const minute = Math.floor(now / MINUTE);
    const salt = this.value('SELECT value FROM config WHERE key = ?', 'salt').value;
    const digest = await crypto.subtle.digest('SHA-256', encoder.encode(`${salt}:${day}:${ip}`));
    const network = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    const blocked = rude(message);
    const ticket = this.ctx.storage.transactionSync(() => {
      const today = (day + 1) * DAY;
      const nextMinute = (minute + 1) * MINUTE;
      if (this.value('SELECT value FROM config WHERE key = ?', 'last_cleanup')?.value !== String(day)) {
        this.sql.exec('DELETE FROM sessions WHERE at < ?', now - DAY);
        this.sql.exec('DELETE FROM limits WHERE expires <= ?', now);
        this.sql.exec('INSERT OR REPLACE INTO config VALUES (?, ?)', 'last_cleanup', String(day));
      }
      const minuteLimits = [[`d:${id}:${minute}`, 4], [`i:${network}:${minute}`, 8]];
      const dayLimits = [[`dd:${id}:${day}`, 8], [`ii:${network}:${day}`, 10]];
      const count = key => this.value('SELECT count FROM limits WHERE key = ?', key)?.count ?? 0;
      const global = `all:${day}`;
      const previous = this.current(id, now);
      const currentMoods = moodsAt(previous, now);
      if (count(global) >= Math.min(MAX_TURNS, Math.floor(BUDGET / TURN_NEURONS))) {
        return { status: 429, body: { reply: ASLEEP, moods: currentMoods }, retryAfter: Math.ceil((today - now) / 1000) };
      }
      const limited = minuteLimits.some(([k, max]) => count(k) >= max) ? nextMinute
        : dayLimits.some(([k, max]) => count(k) >= max) ? today : 0;
      if (limited) {
        return { status: 429, body: { reply: 'One peck at a time. Give these feathers a breather.', moods: currentMoods }, retryAfter: Math.ceil((limited - now) / 1000) };
      }
      const bump = (key, expiry) => this.sql.exec(
        'INSERT INTO limits VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET count = count + 1', key, expiry,
      );
      for (const [key] of minuteLimits) bump(key, nextMinute);
      for (const [key] of dayLimits) bump(key, today);
      if (blocked) return { status: 200, body: { reply: REFUSAL, moods: currentMoods } };
      bump(global, today);
      const moods = moodsAt(previous, now, message);
      this.sql.exec('INSERT OR REPLACE INTO sessions VALUES (?, ?, ?)', id, now, JSON.stringify(moods));
      return { moods };
    });
    if ('body' in ticket) return ticket;
    const { moods } = ticket;
    try {
      if (!await this.safe([{ role: 'user', content: message }])) return { status: 200, body: { reply: REFUSAL, moods } };
      const result = await this.env.AI.run(CHAT, {
        messages: [{ role: 'system', content: systemPrompt(moods) }, { role: 'user', content: message }],
        max_tokens: 72, temperature: 0.75,
      });
      const reply = typeof result?.response === 'string' ? result.response.trim().slice(0, 360) : '';
      if (!reply || rude(reply) || !await this.safe([{ role: 'user', content: reply }])) {
        return { status: 200, body: { reply: REFUSAL, moods } };
      }
      return { status: 200, body: { reply, moods } };
    } catch {
      return { status: 503, body: { reply: 'My last neuron just fell off the perch. Try again in a minute.', moods } };
    }
  }

  async safe(messages) {
    const result = await this.env.AI.run(GUARD, { messages, max_tokens: 16, temperature: 0 });
    return typeof result?.response === 'string' && /^safe$/i.test(result.response.trim());
  }
}
