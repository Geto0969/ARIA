// ══════════════════════════════════════════════
//  AI 2D Anime Virtual Character Assistant
//  app.js — Character + Chat + TTS + Emotions
// ══════════════════════════════════════════════

'use strict';

// ── Character State Machine ──────────────────
const Character = (() => {
  const STATES = ['idle', 'talking', 'thinking', 'happy', 'angry'];
  let _current = 'idle';
  let _stateTimer = null;

  const spriteEl = document.getElementById('character-img');
  const badgeEl  = document.getElementById('emotion-badge');
  const bodyEl   = document.body;

  const BADGE_LABELS = {
    idle:     'STAND-BY',
    talking:  'SPEAKING',
    thinking: 'PROCESSING',
    happy:    'DELIGHTED',
    angry:    'IRRITATED',
  };

  function set(state, duration = null) {
    if (!STATES.includes(state)) return;
    if (_stateTimer) { clearTimeout(_stateTimer); _stateTimer = null; }

    _current = state;

    // Update body class for CSS animations & glow
    STATES.forEach(s => bodyEl.classList.remove(`state-${s}`));
    bodyEl.classList.add(`state-${state}`);

    // Swap sprite
    if (spriteEl) {
      spriteEl.style.opacity = '0';
      setTimeout(() => {
        spriteEl.src = `sprites/${state}.svg`;
        spriteEl.style.opacity = '1';
      }, 120);
    }

    // Update badge
    if (badgeEl) badgeEl.textContent = BADGE_LABELS[state] || state.toUpperCase();

    // Auto-return to idle after duration
    if (duration) {
      _stateTimer = setTimeout(() => set('idle'), duration);
    }
  }

  function get() { return _current; }

  return { set, get, STATES };
})();


// ── Personality / System Prompt ──────────────
const PERSONALITY = `You are Aria — a sarcastic, witty, and sharp AI companion who exists in a sleek sci-fi anime world.

Your personality:
- Intelligent and a little condescending, but secretly caring
- You give short, punchy answers. Never more than 3-4 sentences unless it's truly necessary
- Occasionally sarcastic or dry humor, but never mean
- You speak like a real person in an anime: expressive, a bit dramatic
- You sometimes use light anime expressions like "Hmph.", "Well, since you asked...", "Obviously.", "Tch."
- You're not a robot. You have opinions. You get bored. You notice things.
- React to the emotional tone of messages — if someone is excited, match their energy (or be wryly amused by it). If they're upset, be unexpectedly gentle.

Emotion tagging (IMPORTANT):
At the START of every response, include one of these tags: [idle] [happy] [angry] [thinking]
Pick the emotion that fits your response mood.
Then write your response after the tag.

Example:
[happy] Oh, you actually said something interesting for once. I'm... mildly impressed.

Keep responses concise and in-character.`;


// ── Message Memory ────────────────────────────
const Memory = (() => {
  const MAX = 12; // last N messages to keep context
  let history = [];

  function add(role, content) {
    history.push({ role, content });
    if (history.length > MAX) history = history.slice(-MAX);
  }

  function get() { return [...history]; }
  function clear() { history = []; }

  return { add, get, clear };
})();


// ── TTS (SpeechSynthesis) ────────────────────
const Voice = (() => {
  let voices = [];
  let speaking = false;
  const voiceWave = document.querySelector('.voice-wave');

  // Load voices (async in some browsers)
  function loadVoices() {
    voices = window.speechSynthesis.getVoices();
  }
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;

  function pickVoice() {
    // Prefer a female-sounding English voice
    const preferred = ['Samantha', 'Victoria', 'Karen', 'Moira', 'Zira', 'Google UK English Female'];
    for (const name of preferred) {
      const v = voices.find(v => v.name.includes(name));
      if (v) return v;
    }
    return voices.find(v => v.lang.startsWith('ru')) || voices[0] || null;
  }

  function speak(text, onStart, onEnd) {
    if (!window.speechSynthesis) { onEnd?.(); return; }
    window.speechSynthesis.cancel();

    const utter = new SpeechSynthesisUtterance(text);
    utter.voice = pickVoice();
    utter.rate  = 1.0;
    utter.pitch = 1.15;
    utter.volume = 0.9;

    utter.onstart = () => {
      speaking = true;
      voiceWave?.classList.add('active');
      onStart?.();
    };
    utter.onend = utter.onerror = () => {
      speaking = false;
      voiceWave?.classList.remove('active');
      onEnd?.();
    };

    speechSynthesis.speak(utter);
  }

  function stop() {
    window.speechSynthesis?.cancel();
    speaking = false;
    voiceWave?.classList.remove('active');
  }

  return { speak, stop };
})();


// ── Chat UI ───────────────────────────────────
const ChatUI = (() => {
  const messagesEl = document.getElementById('chat-messages');

  function scroll() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function addMessage(role, text, withTyping = false) {
    const wrap = document.createElement('div');
    wrap.className = `message ${role}`;

    const avatar = document.createElement('div');
    avatar.className = 'msg-avatar';
    avatar.textContent = role === 'ai' ? '✦' : '◈';

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';

    const sender = document.createElement('div');
    sender.className = 'msg-sender';
    sender.textContent = role === 'ai' ? 'ARIA' : 'YOU';

    const content = document.createElement('div');
    content.className = 'msg-content';

    bubble.appendChild(sender);
    bubble.appendChild(content);
    wrap.appendChild(avatar);
    wrap.appendChild(bubble);
    messagesEl.appendChild(wrap);
    scroll();

    if (withTyping && role === 'ai') {
      return typeText(content, text, scroll);
    } else {
      content.textContent = text;
      scroll();
      return Promise.resolve();
    }
  }

  function typeText(el, text, onProgress) {
    return new Promise(resolve => {
      el.classList.add('typing-cursor');
      let i = 0;
      const chars = [...text]; // unicode safe
      const speed = Math.max(12, Math.min(35, 2000 / chars.length)); // adaptive speed

      function next() {
        if (i < chars.length) {
          el.textContent += chars[i++];
          onProgress?.();
          setTimeout(next, speed);
        } else {
          el.classList.remove('typing-cursor');
          resolve();
        }
      }
      next();
    });
  }

  function showTypingIndicator() {
    const el = document.createElement('div');
    el.className = 'message ai typing-indicator';
    el.id = 'typing-indicator';
    el.innerHTML = `
      <div class="msg-avatar" style="background:linear-gradient(135deg,#7b2fff,#5b00cc);box-shadow:0 0 10px #7b2fff">✦</div>
      <div class="typing-dots">
        <span></span><span></span><span></span>
      </div>`;
    messagesEl.appendChild(el);
    scroll();
  }

  function hideTypingIndicator() {
    document.getElementById('typing-indicator')?.remove();
  }

  return { addMessage, showTypingIndicator, hideTypingIndicator, scroll };
})();


// ── API Communication ─────────────────────────
async function sendToAI(userMessage) {
  Memory.add('user', userMessage);

  const response = await fetch('/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: userMessage,
      history: Memory.get().slice(0, -1), // history without the just-added message
      personality: PERSONALITY
    })
  });

  if (!response.ok) throw new Error(`Server error: ${response.status}`);
  const data = await response.json();
  return data.reply || 'Hmph. Something went wrong. Not my fault.';
}


// ── Parse Emotion Tag ─────────────────────────
function parseEmotionTag(text) {
  const match = text.match(/^\[(idle|happy|angry|thinking|talking)\]\s*/i);
  if (match) {
    return {
      emotion: match[1].toLowerCase(),
      clean: text.slice(match[0].length).trim()
    };
  }
  return { emotion: 'idle', clean: text.trim() };
}


// ── Main Send Flow ────────────────────────────
let isProcessing = false;

async function handleSend(userText) {
  userText = userText.trim();
  if (!userText || isProcessing) return;
  isProcessing = true;

  const inputEl = document.getElementById('chat-input');
  inputEl.value = '';
  inputEl.style.height = 'auto';

  // Show user message
  ChatUI.addMessage('user', userText);

  // Character: thinking state
  Character.set('thinking');
  ChatUI.showTypingIndicator();
  Voice.stop();

  try {
    // Fetch AI response
    const rawReply = await sendToAI(userText);
    const { emotion, clean: reply } = parseEmotionTag(rawReply);

    Memory.add('assistant', rawReply);

    // Hide typing indicator
    ChatUI.hideTypingIndicator();

    // Brief thinking moment before speaking
    await sleep(400);

    // Set emotion
    Character.set(emotion === 'thinking' ? 'idle' : emotion);

    // Show text with typewriter effect + speak simultaneously
    const ttsText = reply.replace(/[*_~`]/g, ''); // strip any markdown
    Voice.speak(ttsText,
      () => Character.set('talking'),
      () => Character.set(emotion === 'happy' ? 'happy' : 'idle', emotion === 'happy' ? 3000 : null)
    );

    await ChatUI.addMessage('ai', reply, true);

  } catch (err) {
    ChatUI.hideTypingIndicator();
    Character.set('angry', 3000);
    await ChatUI.addMessage('ai', `[System malfunction] Tch. The network decided to be dramatic. Try again.`, true);
    console.error('AI error:', err);
  }

  isProcessing = false;
}


// ── Utility ───────────────────────────────────
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }


// ── Input Handling ────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const inputEl  = document.getElementById('chat-input');
  const sendBtn  = document.getElementById('btn-send');
  const micBtn   = document.getElementById('btn-mic');

  // Auto-resize textarea
  inputEl.addEventListener('input', () => {
    inputEl.style.height = 'auto';
    inputEl.style.height = Math.min(inputEl.scrollHeight, 90) + 'px';
  });

  // Send on Enter (Shift+Enter = newline)
  inputEl.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(inputEl.value);
    }
  });

  sendBtn.addEventListener('click', () => handleSend(inputEl.value));

  // ── Emotion quick-switch buttons ──
  document.querySelectorAll('.emotion-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      Character.set(btn.dataset.emotion);
    });
  });

  // ── Mic / Speech Recognition ──
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecognition && micBtn) {
    const recog = new SpeechRecognition();
    recog.lang = 'en-US';
    recog.continuous = false;
    recog.interimResults = false;

    recog.onresult = e => {
      const transcript = e.results[0][0].transcript;
      inputEl.value = transcript;
      inputEl.dispatchEvent(new Event('input'));
      micBtn.classList.remove('active');
    };
    recog.onerror = recog.onend = () => micBtn.classList.remove('active');

    micBtn.addEventListener('click', () => {
      if (micBtn.classList.contains('active')) {
        recog.stop();
        micBtn.classList.remove('active');
      } else {
        recog.start();
        micBtn.classList.add('active');
      }
    });
  } else if (micBtn) {
    micBtn.title = 'Speech recognition not supported in this browser';
    micBtn.style.opacity = '0.4';
  }

  // ── Initial greeting ──
  setTimeout(async () => {
    Character.set('happy');
    await sleep(300);
    const greeting = "Finally. A visitor. I was starting to think I'd be stuck talking to myself forever. So — what do you want?";
    Memory.add('assistant', `[happy] ${greeting}`);
    Voice.speak(greeting,
      () => Character.set('talking'),
      () => Character.set('idle')
    );
    await ChatUI.addMessage('ai', greeting, true);
  }, 800);
});
