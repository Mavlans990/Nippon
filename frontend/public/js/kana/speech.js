/* Nippon — Wrapper Web Speech API (TTS ja-JP + SpeechRecognition) */

const NipponSpeech = {
  _voice: null,

  ttsSupported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  },

  pickVoice() {
    if (!this.ttsSupported()) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    return (
      voices.find((v) => v.lang === 'ja-JP') ||
      voices.find((v) => (v.lang || '').toLowerCase().startsWith('ja')) ||
      null
    );
  },

  // Ucapkan kana dengan ja-JP (rate 0.7 = lambat sesuai PRD §4.5)
  speak(text, rate = 1) {
    if (!this.ttsSupported()) {
      showToast('Browser Anda tidak mendukung pemutaran suara.');
      return false;
    }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ja-JP';
      u.rate = rate;
      const v = this._voice || this.pickVoice();
      if (v) { this._voice = v; u.voice = v; }
      window.speechSynthesis.speak(u);
      return true;
    } catch {
      return false;
    }
  },

  // Speech Recognition (ja-JP)
  recognitionSupported() {
    return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  },

  createRecognition() {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) return null;
    const r = new Ctor();
    r.lang = 'ja-JP';
    r.interimResults = false;
    r.maxAlternatives = 5;
    r.continuous = false;
    return r;
  },

  // Cocokkan transkripsi dengan kana target / ekuivalen / romaji (PRD §4.7)
  matches(transcripts, kana) {
    const norm = (s) => String(s || '').trim().toLowerCase()
      .replace(/[\s。、,.!?！？「」『』・ー]/g, '');
    const targets = new Set();
    const add = (v) => { if (v) targets.add(norm(v)); };
    add(kana.karakter);
    add(kana.romaji);
    add(kana.target_karakter);
    add(kana.target_romaji);
    if (kana.equivalent) add(kana.equivalent);
    const romaji = kana.romaji || kana.target_romaji || '';
    if (romaji) {
      // variasi umum STT untuk bunyi tunggal
      const variants = {
        shi: ['shi', 'si', 'し', 'シ'], chi: ['chi', 'ti', 'ち', 'チ'],
        tsu: ['tsu', 'tu', 'つ', 'ツ'], fu: ['fu', 'hu', 'ふ', 'フ'],
        ji: ['ji', 'zi', 'じ', 'ジ'], wo: ['wo', 'o', 'を', 'ヲ'],
        n: ['n', 'ん', 'ン'],
      };
      (variants[romaji] || []).forEach(add);
    }
    return transcripts.some((t) => targets.has(norm(t)));
  },
};

if (NipponSpeech.ttsSupported()) {
  // Muat daftar suara (Chrome memuat asinkron)
  window.speechSynthesis.onvoiceschanged = () => { NipponSpeech._voice = NipponSpeech.pickVoice(); };
}
