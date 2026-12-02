import gsap from 'gsap';
import { el } from './WelcomeScreen.js';
import { COMPANY } from '../knowledge/company.js';

const T = {
  title: { en: 'MAKTECH Virtual Receptionist', bn: 'MAKTECH ভার্চুয়াল রিসিপশনিস্ট' },
  sub: { en: 'AI assistant · answers only from verified MAKTECH information', bn: 'এআই অ্যাসিস্ট্যান্ট · শুধু যাচাইকৃত MAKTECH তথ্য থেকে উত্তর দেয়' },
  placeholder: { en: 'Ask about MAKTECH, our services or the office…', bn: 'MAKTECH, আমাদের সার্ভিস বা অফিস সম্পর্কে জিজ্ঞাসা করুন…' },
  send: { en: 'Send', bn: 'পাঠান' },
  skip: { en: 'Skip', bn: 'এড়িয়ে যান' },
  voiceOn: { en: 'Receptionist voice: on', bn: 'রিসিপশনিস্টের কণ্ঠ: চালু' },
  voiceOff: { en: 'Receptionist voice: off', bn: 'রিসিপশনিস্টের কণ্ঠ: বন্ধ' },
  micOn: { en: 'Listening…', bn: 'শুনছি…' },
  micOff: { en: 'Speak instead of typing (asks for microphone access)', bn: 'টাইপের বদলে বলুন (মাইক্রোফোনের অনুমতি চাইবে)' },
  close: { en: 'Close (Esc)', bn: 'বন্ধ করুন (Esc)' },
  noVoice: { en: 'No voice for this language is installed on this device — showing text only.', bn: 'এই ডিভাইসে এই ভাষার কণ্ঠ ইনস্টল করা নেই — শুধু লেখা দেখানো হচ্ছে।' },
  noMic: { en: 'Speech recognition is not available in this browser.', bn: 'এই ব্রাউজারে স্পিচ রিকগনিশন পাওয়া যায় না।' },
  micDenied: { en: 'Microphone access was not granted.', bn: 'মাইক্রোফোনের অনুমতি দেওয়া হয়নি।' },
  talkHint: { en: 'Press E to talk to the receptionist', bn: 'রিসিপশনিস্টের সঙ্গে কথা বলতে E চাপুন' },
};

const URL_RE = /(https?:\/\/[^\s)]+|[\w.+-]+@[\w-]+\.[\w.-]+)/g;
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** text → safe HTML with clickable links / e-mail addresses (opened in a new tab) */
function linkify(text) {
  return esc(text).replace(URL_RE, (m) => {
    const href = m.includes('@') && !m.startsWith('http') ? `mailto:${m}` : m.replace(/[.,;!?।]+$/, '');
    const tail = m.slice(href.replace('mailto:', '').length);
    return `<a href="${href}" target="_blank" rel="noopener noreferrer">${href.replace('mailto:', '')}</a>${tail}`;
  });
}

/**
 * Chat window + subtitles + optional voice (browser speech synthesis / recognition).
 * Replies are computed asynchronously (setTimeout 0) so typing never blocks rendering or input.
 */
export class ChatPanel {
  /** @param {{app, assistant, receptionist}} o */
  constructor(root, o) {
    Object.assign(this, o);
    this.lang = 'en';
    this.voice = false;
    this.listening = false;
    this.typing = null;
    this.openState = false;
    this.root = el(`
      <div class="chat glass pe hidden" role="dialog" aria-label="Virtual receptionist chat">
        <div class="chat-head">
          <div class="chat-avatar">M</div>
          <div class="chat-titles"><div class="chat-title"></div><div class="chat-sub"></div></div>
          <div class="seg-ctl chat-lang" role="group" aria-label="Language"><button data-l="en" class="on">EN</button><button data-l="bn">বাংলা</button></div>
          <button class="icon-btn chat-voice" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 5 6 9H3v6h3l5 4z"/><path class="wave" d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg></button>
          <button class="icon-btn chat-close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        </div>
        <div class="chat-log" aria-live="polite"></div>
        <div class="chat-chips"></div>
        <form class="chat-form">
          <button type="button" class="icon-btn chat-mic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>
          <input class="chat-input" type="text" autocomplete="off" maxlength="300" />
          <button class="btn primary small chat-send" type="submit"></button>
        </form>
      </div>`);
    this.sub = el('<div class="subtitle glass hidden" role="status"><span class="sub-text"></span><button type="button" class="sub-skip"></button></div>');
    root.append(this.root, this.sub);
    this.subText = this.sub.querySelector('.sub-text');
    this.subSkip = this.sub.querySelector('.sub-skip');
    this.subSkip.onclick = () => this.skip();
    this.q = (s) => this.root.querySelector(s);
    this.log = this.q('.chat-log');
    this.chipsEl = this.q('.chat-chips');
    this.input = this.q('.chat-input');

    this.q('.chat-close').onclick = () => this.close();
    this.q('.chat-voice').onclick = () => this.setVoice(!this.voice);
    this.q('.chat-mic').onclick = () => this.toggleMic();
    this.root.querySelectorAll('.chat-lang button').forEach((b) => { b.onclick = () => this.setLang(b.dataset.l, true); });
    this.q('.chat-form').onsubmit = (e) => { e.preventDefault(); const v = this.input.value.trim(); if (v) { this.input.value = ''; this.send(v); } };
    // keep game hot-keys (WASD, E, T…) out of the text box
    this.input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') this.close(); });

    if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) this.q('.chat-mic').classList.add('hidden');
    if (!('speechSynthesis' in window)) this.q('.chat-voice').classList.add('hidden');
    this.applyStrings();
    // receptionist speaks by default (visitor can mute with the speaker button; choice is remembered)
    let pref = '1';
    try { pref = localStorage.getItem('maktech.voice') ?? '1'; } catch { /* ignore */ }
    this.setVoice(pref !== '0');
    window.speechSynthesis?.getVoices(); // warm up the async voice list
  }

  t(k) { return T[k][this.lang] ?? T[k].en; }

  applyStrings() {
    this.q('.chat-title').textContent = this.t('title');
    this.q('.chat-sub').textContent = this.t('sub');
    this.input.placeholder = this.t('placeholder');
    this.q('.chat-send').textContent = this.t('send');
    this.q('.chat-close').title = this.t('close');
    this.q('.chat-voice').title = this.voice ? this.t('voiceOn') : this.t('voiceOff');
    this.q('.chat-mic').title = this.listening ? this.t('micOn') : this.t('micOff');
    this.root.querySelectorAll('.chat-lang button').forEach((b) => b.classList.toggle('on', b.dataset.l === this.lang));
  }

  setLang(l, manual = false) {
    if (l === this.lang && !manual) return;
    this.lang = l;
    if (manual) this.assistant.setLang(l, true);
    this.applyStrings();
    if (this.onLang) this.onLang(l);
  }

  // ------------------------------------------------------------------ open / close
  get isOpen() { return this.openState; }

  open() {
    if (this.openState) return;
    this.openState = true;
    this.root.classList.remove('hidden');
    this.sub.classList.add('hidden');
    gsap.fromTo(this.root, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power3.out' });
    this.app.releasePointer();
    setTimeout(() => this.input.focus({ preventScroll: true }), 120);
    if (!this.log.children.length) this.receive(this.assistant.greeting(), { gesture: 'wave' });
    this.onOpen?.();
  }

  close() {
    if (!this.openState) return;
    this.openState = false;
    this.input.blur();
    gsap.to(this.root, { y: 16, opacity: 0, duration: 0.2, onComplete: () => this.root.classList.add('hidden') });
    this.stopMic();
    this.app.capturePointer();
    this.onClose?.();
  }

  toggle() { this.openState ? this.close() : this.open(); }

  // ------------------------------------------------------------------ messages
  addBubble(role, text) {
    const b = el(`<div class="msg ${role}"><div class="bubble"></div></div>`);
    const bub = b.querySelector('.bubble');
    bub.innerHTML = role === 'user' ? esc(text) : '';
    this.log.appendChild(b);
    this.scroll();
    return bub;
  }

  scroll() { this.log.scrollTop = this.log.scrollHeight; }

  /** type the bot's text out at the speed she speaks at (also drives her mouth) */
  async speak(text, { gesture = 'talk', silent = false } = {}) {
    this.finishTyping();
    const bub = this.addBubble('bot', '');
    bub.title = '';
    bub.onclick = () => this.finishTyping(); // click a bubble to skip the typing
    const cps = this.lang === 'bn' ? 13 : 17; // how fast she "talks" (mouth + gesture)
    const typeCps = this.lang === 'bn' ? 34 : 46; // how fast the text appears — closer to reading speed
    const state = { text, idx: 0, bub, done: false };
    this.typing = state;
    // her mouth + gesture
    if (this.voice && this.speakAloud(text, state)) {
      // speech synthesis drives the mouth through boundary events
    } else {
      this.receptionist.say(text, { cps, gesture });
    }
    this.showSubtitle(text);
    await new Promise((resolve) => {
      const tick = () => {
        if (state.done) return resolve();
        state.idx = Math.min(text.length, state.idx + Math.max(1, Math.round(typeCps / 25)));
        bub.innerHTML = linkify(text.slice(0, state.idx));
        this.scroll();
        if (state.idx >= text.length) { state.done = true; bub.innerHTML = linkify(text); return resolve(); }
        state.timer = setTimeout(tick, 40);
      };
      state.resolve = resolve;
      tick();
    });
    this.hideSubtitleSoon();
  }

  /** show the rest of the current bubble at once (speech is left alone) */
  completeTyping() {
    const s = this.typing;
    if (!s || s.done) return;
    s.done = true;
    clearTimeout(s.timer);
    s.bub.innerHTML = linkify(s.text);
    s.resolve?.();
  }

  finishTyping() {
    const s = this.typing;
    if (!s || s.done) return;
    this.completeTyping();
    this.receptionist.endSpeech();
    window.speechSynthesis?.cancel();
  }

  /** @param {{text, chips, actions, lang}} r  @param {{gesture?:string}} opts */
  async receive(r, opts = {}) {
    if (r.lang && r.lang !== this.lang) this.setLang(r.lang);
    this.renderChips([]);
    const p = this.speak(r.text, opts);
    const acts = r.actions ?? [];
    for (const a of acts) if (a.type !== 'guide') this.onAction?.(a);
    // she finishes what she is saying BEFORE she starts walking — and walks on as soon as she has;
    // the typed bubble must not hold her back (its timer can lag far behind in a background tab)
    for (let i = 0; i < 1200 && this.receptionist.speech; i++) await new Promise((res) => setTimeout(res, 50));
    this.completeTyping();
    await p;
    this.renderChips(r.chips ?? []);
    for (const a of acts) if (a.type === 'guide') this.onAction?.(a);
  }

  renderChips(chips) {
    this.chipsEl.innerHTML = '';
    for (const c of chips) {
      const b = el('<button type="button" class="chip-btn"></button>');
      b.textContent = c.label;
      b.onclick = () => {
        if (c.action) { this.addBubble('user', c.label); this.renderChips([]); this.onAction?.(c.action); } else this.send(c.send ?? c.label, c.label);
      };
      this.chipsEl.appendChild(b);
    }
    this.scroll();
  }

  /** visitor sends a message — the reply is computed on the next tick, never blocking input or rendering */
  send(text, shown = null) {
    this.onSend?.(); // a visitor message cancels a pending auto-visit step
    this.finishTyping();
    this.addBubble('user', shown ?? text);
    this.renderChips([]);
    const typing = el('<div class="msg bot"><div class="bubble dots"><i></i><i></i><i></i></div></div>');
    this.log.appendChild(typing);
    this.scroll();
    setTimeout(() => {
      const reply = this.assistant.ask(text);
      setTimeout(() => { typing.remove(); this.receive(reply); }, 260);
    }, 0);
  }

  // ------------------------------------------------------------------ subtitles
  showSubtitle(text) {
    if (this.openState) return;
    this.subText.textContent = text;
    this.subSkip.innerHTML = `${this.t('skip')} <kbd>N</kbd>`;
    this.subSkip.classList.remove('hidden');
    this.sub.classList.remove('hidden');
    clearTimeout(this.subTimer);
  }

  /** the visitor skips what she is saying — she stops talking and (on a tour) moves on */
  skip() {
    if (!this.receptionist.speech && this.typing?.done !== false) return false;
    this.finishTyping();
    this.receptionist.endSpeech();
    window.speechSynthesis?.cancel();
    this.subSkip.classList.add('hidden');
    clearTimeout(this.subTimer);
    this.sub.classList.add('hidden');
    return true;
  }

  hideSubtitleSoon() {
    clearTimeout(this.subTimer);
    // the line may still be spoken after the text is typed out; keep Skip until she is quiet
    const quiet = setInterval(() => { if (!this.receptionist.speech) { clearInterval(quiet); this.subSkip.classList.add('hidden'); } }, 250);
    this.subTimer = setTimeout(() => this.sub.classList.add('hidden'), 4200);
  }

  /** a bot line shown in the world (chat closed): subtitles + her mouth/gesture */
  announce(text, gesture = 'talk') {
    this.speak(text, { gesture });
  }

  // ------------------------------------------------------------------ optional voice output
  setVoice(on) {
    this.voice = on;
    try { localStorage.setItem('maktech.voice', on ? '1' : '0'); } catch { /* private mode */ }
    const b = this.q('.chat-voice');
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
    this.applyStrings();
    if (!on) window.speechSynthesis?.cancel();
    else this.pickVoice();
  }

  pickVoice() {
    const voices = window.speechSynthesis?.getVoices() ?? [];
    const want = this.lang === 'bn' ? 'bn' : 'en';
    const list = voices.filter((v) => v.lang.toLowerCase().startsWith(want));
    const female = list.find((v) => /female|zira|aria|jenny|samantha|nabanita|tanishaa|google/i.test(v.name));
    return female ?? list[0] ?? null;
  }

  speakAloud(text, state) {
    const synth = window.speechSynthesis;
    if (!synth) return false;
    const voice = this.pickVoice();
    // No voice for this language: Bangla → text only (note shown once, voice setting kept); English → browser default
    if (!voice && this.lang === 'bn') {
      if (!this.noVoiceShown) { this.noVoiceShown = true; this.addNote(this.t('noVoice')); }
      return false;
    }
    synth.cancel();
    synth.resume();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-US';
    u.rate = 1;
    u.onboundary = (e) => this.receptionist.setSpeechIndex(e.charIndex);
    u.onend = () => this.receptionist.endSpeech();
    u.onerror = () => this.receptionist.endSpeech();
    this.receptionist.beginExternalSpeech(text);
    synth.speak(u);
    // the browser may silently refuse to speak (no user gesture yet) and never fire onend —
    // then she must not stand there "talking" forever before walking on
    const watch = setInterval(() => {
      if (!this.receptionist.speech) return clearInterval(watch);
      if (!synth.speaking && !synth.pending) { clearInterval(watch); this.receptionist.endSpeech(); }
    }, 1000);
    return true;
  }

  addNote(text) {
    const n = el('<div class="msg note"><div class="bubble"></div></div>');
    n.querySelector('.bubble').textContent = text;
    this.log.appendChild(n);
    this.scroll();
  }

  // ------------------------------------------------------------------ optional microphone (only when the visitor clicks it)
  toggleMic() { this.listening ? this.stopMic() : this.startMic(); }

  startMic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { this.addNote(this.t('noMic')); return; }
    const rec = new SR();
    rec.lang = this.lang === 'bn' ? 'bn-BD' : 'en-US';
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => {
      const r = e.results[e.results.length - 1];
      this.input.value = r[0].transcript;
      if (r.isFinal) { const v = this.input.value.trim(); this.input.value = ''; if (v) this.send(v); }
    };
    rec.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') this.addNote(this.t('micDenied')); this.stopMic(); };
    rec.onend = () => this.stopMic();
    this.rec = rec;
    this.listening = true;
    this.q('.chat-mic').classList.add('active');
    this.applyStrings();
    try { rec.start(); } catch { this.stopMic(); }
  }

  stopMic() {
    try { this.rec?.stop(); } catch { /* already stopped */ }
    this.rec = null;
    this.listening = false;
    this.q('.chat-mic')?.classList.remove('active');
    this.applyStrings();
  }

  get contact() { return COMPANY; }
}
