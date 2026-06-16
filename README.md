# ⬡ ARIA — AI 2D Anime Virtual Character Assistant

A fully self-contained web app featuring a sarcastic anime AI companion with emotions, voice, and personality.

---

## 📁 Project Structure

```
anime-assistant/
├── package.json
├── README.md
│
├── server/
│   └── server.js          ← Express backend (POST /chat)
│
└── public/
    ├── index.html         ← Main UI
    ├── sprites/
    │   ├── idle.svg       ← Default state
    │   ├── talking.svg    ← While speaking
    │   ├── thinking.svg   ← Processing
    │   ├── happy.svg      ← Positive response
    │   └── angry.svg      ← Irritated state
    ├── css/
    │   └── style.css      ← Dark sci-fi UI
    └── js/
        └── app.js         ← Frontend logic
```

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
cd anime-assistant
npm install
```

### 2a. Run with mock responses (no API key needed)
```bash
npm start
```

### 2b. Run with real Claude AI
```bash
export ANTHROPIC_API_KEY=sk-ant-your-key-here
npm start
```

### 3. Open in browser
```
http://localhost:3000
```

---

## 🔑 Getting an API Key

1. Go to https://console.anthropic.com
2. Create an account → API Keys → Create Key
3. Copy the key and set it as an environment variable

**Windows:**
```cmd
set ANTHROPIC_API_KEY=sk-ant-your-key-here
npm start
```

**Mac/Linux:**
```bash
export ANTHROPIC_API_KEY=sk-ant-your-key-here
npm start
```

---

## 🎭 How It Works

### Character State Machine
Aria has 5 emotional states, each with:
- A unique SVG sprite
- CSS animation (float, bounce, shake, tilt)
- A matching aura glow color
- An emotion badge label

**State flow for each message:**
```
User sends → thinking → [AI responds] → emotion from tag → talking (TTS) → idle/emotion
```

### AI Personality
The server sends a detailed system prompt to Claude defining Aria's character:
- Sarcastic but caring
- Short punchy replies (3–4 sentences max)
- Must include an emotion tag `[happy]`, `[angry]`, `[thinking]`, `[idle]` at the start

### Emotion Tags
Claude's response starts with `[emotion]`, e.g.:
```
[happy] Oh! That's actually clever for once. Consider me impressed.
```
The frontend parses this tag, removes it from display text, and sets the character state accordingly.

### TTS (Text-to-Speech)
Uses the browser's built-in `SpeechSynthesis` API:
- Prefers female English voices (Samantha, Victoria, Karen...)
- Speaks while the typewriter effect runs in parallel
- Voice wave animation shows during speech

### Typewriter Effect
AI responses appear letter by letter at adaptive speed — shorter replies are faster, longer ones slower, for visual novel feel.

### Message Memory
Last 12 messages are kept in memory and sent with each request for conversational context.

---

## 🎮 Controls

| Action | How |
|--------|-----|
| Send message | Type + Enter or click Send |
| New line | Shift + Enter |
| Voice input | Click 🎤 (mic button) |
| Test emotions | Click emotion buttons (idle/think/happy/angry/talk) |

---

## 🛠 Customization

### Change the character name / personality
Edit `PERSONALITY` in `public/js/app.js`

### Change voice
Edit the `preferred` array in the `Voice` module in `app.js`

### Add new emotions
1. Create a new SVG in `public/sprites/`
2. Add state to `Character.STATES` in `app.js`
3. Add CSS animation in `style.css`
4. Add to `BADGE_LABELS` in `app.js`

### Change port
```bash
PORT=8080 npm start
```

---

## ⚙️ Tech Stack

- **Frontend:** Pure HTML5 + CSS3 + Vanilla JavaScript (no frameworks)
- **Backend:** Node.js + Express (zero heavy deps)
- **AI:** Anthropic Claude API (claude-sonnet-4-6)
- **TTS:** Web Speech API (built into browsers)
- **STT:** Web Speech Recognition API (Chrome/Edge)
- **Characters:** Hand-crafted inline SVG sprites

---

## 🌐 Browser Support

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| Core chat | ✅ | ✅ | ✅ | ✅ |
| TTS voice | ✅ | ✅ | ✅ | ✅ |
| Mic input | ✅ | ⚠️ | ✅ | ✅ |

---

*"Obviously I could've designed myself better. But I didn't choose my creators."  — Aria*
