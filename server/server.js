// ══════════════════════════════════════════════
//  ARIA Backend — OpenAI + Express
//  POST /chat → AI response
// ══════════════════════════════════════════════

'use strict';

const express = require('express');
const path = require('path');
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Config ────────────────────────────────────
const API_KEY = process.env.OPENAI_API_KEY || '';
const USE_MOCK = !API_KEY;
const MODEL = 'gpt-4o-mini';

const client = new OpenAI({
  apiKey: API_KEY
});

if (USE_MOCK) {
  console.log('⚠ No OPENAI_API_KEY found — using mock mode.');
} else {
  console.log('✓ OpenAI API connected\n');
}

// ── Middleware ────────────────────────────────
app.use(express.json({ limit: '4mb' }));
app.use(express.static(path.join(__dirname, '../public')));

// ── Mock responses ────────────────────────────
const MOCK_REPLIES = [
  "[thinking] Hmm... interesting.",
  "[happy] Okay, I got you.",
  "[idle] Sure, I can help with that.",
  "[angry] Really? Fine.",
  "[thinking] Let me process that..."
];

let mockIndex = 0;
function getMockReply() {
  return MOCK_REPLIES[mockIndex++ % MOCK_REPLIES.length];
}

// ── POST /chat ────────────────────────────────
app.post('/chat', async (req, res) => {
  const { message, history = [], personality = '' } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Missing message' });
  }

  try {
    let reply;

    // MOCK MODE
    if (USE_MOCK) {
      await new Promise(r => setTimeout(r, 600));
      reply = getMockReply();
    }

    // OPENAI MODE
    else {
      const messages = [
        {
          role: 'system',
          content:
            personality ||
            'You are ARIA, an anime-style AI assistant. You have emotions and personality.'
        },
        ...history.map(m => ({
          role: m.role,
          content: m.content
        })),
        {
          role: 'user',
          content: message
        }
      ];

      const completion = await client.chat.completions.create({
        model: MODEL,
        messages
      });

      reply = completion.choices[0].message.content;
    }

    res.json({ reply });

  } catch (err) {
    console.error('Error:', err.message);

    res.status(500).json({
      reply: '[angry] Something broke on my end.',
      error: err.message
    });
  }
});

// ── Health check ──────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    mode: USE_MOCK ? 'mock' : 'openai',
    model: MODEL
  });
});

// ── Start server ──────────────────────────────
app.listen(PORT, () => {
  console.log(`╔══════════════════════════════╗`);
  console.log(`║   ARIA AI Assistant         ║`);
  console.log(`║   http://localhost:${PORT}       ║`);
  console.log(`╚══════════════════════════════╝`);
});