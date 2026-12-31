/**
 * audio.js
 * Japanese TTS Shadowing Player (Web Speech Synthesis ja-JP)
 * + Live Japanese Speaking Check (Web SpeechRecognition ja-JP)
 */

class AudioEngine {
  constructor() {
    this.synth = typeof window !== "undefined" ? window.speechSynthesis : null;
    this.voices = [];
    this.jaVoice = null;
    this.isPlaying = false;
    this.queueToken = 0;
    this.shadowTimer = null;
    this.recognition = null;
    this.isListening = false;

    if (this.synth) {
      this._loadVoices();
      this.synth.onvoiceschanged = () => this._loadVoices();
    }
  }

  _loadVoices() {
    if (!this.synth) return;
    this.voices = this.synth.getVoices() || [];
    const jaVoices = this.voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith("ja"));
    // Prefer natural neural / Google / Apple / Microsoft Japanese voices
    const preferred = [
      "Google 日本語",
      "Nanami",
      "Kyoko",
      "Otoya",
      "Haruka",
      "Keita",
      "O-Ren",
      "Hattori",
    ];
    this.jaVoice =
      jaVoices.find((v) => preferred.some((p) => v.name.includes(p))) ||
      jaVoices[0] ||
      null;
  }

  getAvailableJapaneseVoices() {
    if (!this.synth) return [];
    if (!this.voices.length) this._loadVoices();
    return this.voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith("ja"));
  }

  setVoiceByName(name) {
    const match = this.voices.find((v) => v.name === name);
    if (match) this.jaVoice = match;
  }

  stop() {
    this.queueToken += 1;
    this.isPlaying = false;
    if (this.shadowTimer) {
      clearTimeout(this.shadowTimer);
      this.shadowTimer = null;
    }
    if (this.synth) {
      this.synth.cancel();
    }
  }

  speakSingle(text, { rate = 0.95, onStart, onEnd, onError } = {}) {
    if (!this.synth) {
      onError?.("Text-to-Speech is not supported in this browser.");
      return;
    }
    this.stop();
    const token = this.queueToken;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "ja-JP";
    utter.rate = rate;
    if (this.jaVoice) utter.voice = this.jaVoice;

    utter.onstart = () => {
      if (token !== this.queueToken) return;
      this.isPlaying = true;
      onStart?.();
    };
    utter.onend = () => {
      if (token !== this.queueToken) return;
      this.isPlaying = false;
      onEnd?.();
    };
    utter.onerror = (e) => {
      if (token !== this.queueToken) return;
      this.isPlaying = false;
      if (e.error !== "interrupted" && e.error !== "canceled") {
        onError?.(e.error || "Audio playback error");
      }
    };

    this.synth.speak(utter);
  }

  /**
   * Play an array of Japanese sentences sequentially with optional shadowing pause & repeat.
   */
  playSequence(sentences, {
    rate = 0.95,
    shadowMode = false,
    shadowPauseMs = 2600,
    loop = false,
    startIndex = 0,
    onSentenceStart,
    onShadowPause,
    onFinish,
    onError,
  } = {}) {
    if (!this.synth) {
      onError?.("Text-to-Speech is not supported in this browser.");
      return;
    }
    if (!sentences || !sentences.length) return;

    this.stop();
    const token = this.queueToken;
    this.isPlaying = true;

    const runStep = (idx) => {
      if (token !== this.queueToken) return;
      if (idx >= sentences.length) {
        if (loop) {
          runStep(0);
        } else {
          this.isPlaying = false;
          onFinish?.();
        }
        return;
      }

      const text = sentences[idx];
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "ja-JP";
      utter.rate = rate;
      if (this.jaVoice) utter.voice = this.jaVoice;

      utter.onstart = () => {
        if (token !== this.queueToken) return;
        onSentenceStart?.(idx, text);
      };

      utter.onend = () => {
        if (token !== this.queueToken) return;
        if (shadowMode) {
          // Adaptive shadowing pause scaled loosely by sentence length
          const adaptiveMs = Math.min(5500, Math.max(shadowPauseMs, text.length * 145));
          onShadowPause?.(idx, adaptiveMs);
          this.shadowTimer = setTimeout(() => {
            if (token !== this.queueToken) return;
            runStep(idx + 1);
          }, adaptiveMs);
        } else {
          this.shadowTimer = setTimeout(() => {
            if (token !== this.queueToken) return;
            runStep(idx + 1);
          }, 320);
        }
      };

      utter.onerror = (e) => {
        if (token !== this.queueToken) return;
        this.isPlaying = false;
        if (e.error !== "interrupted" && e.error !== "canceled") {
          onError?.(e.error || "Speech playback interrupted");
        }
      };

      this.synth.speak(utter);
    };

    runStep(startIndex);
  }

  /* ==========================================================================
   * Speech Recognition (ja-JP) & Pronunciation / Recall Similarity Scorer
   * ======================================================================== */

  isSpeechRecognitionSupported() {
    return typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  startListening({ onInterim, onFinal, onError, onEnd } = {}) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      onError?.("Browser Speech Recognition requires Chrome, Edge, or Safari.");
      return;
    }
    this.stop();
    this.stopListening();

    const rec = new SR();
    rec.lang = "ja-JP";
    rec.continuous = true;
    rec.interimResults = true;
    this.recognition = rec;
    this.isListening = true;

    let finalTranscript = "";

    rec.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalTranscript += res[0].transcript;
        } else {
          interim += res[0].transcript;
        }
      }
      onInterim?.(finalTranscript + interim);
      if (finalTranscript) {
        onFinal?.(finalTranscript);
      }
    };

    rec.onerror = (event) => {
      this.isListening = false;
      onError?.(event.error === "not-allowed" ? "Microphone permission was denied." : `Mic error: ${event.error}`);
    };

    rec.onend = () => {
      this.isListening = false;
      onEnd?.(finalTranscript);
    };

    try {
      rec.start();
    } catch (err) {
      this.isListening = false;
      onError?.(err.message);
    }
  }

  stopListening() {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (_) {}
      this.recognition = null;
    }
    this.isListening = false;
  }
}

/**
 * Character bigram Dice similarity for Japanese spoken transcript vs reference text.
 * Resilient to minor kanji/kana conversion differences by Web Speech STT.
 */
export function scoreJapaneseTranscript(spoken = "", expected = "") {
  const clean = (s) =>
    String(s || "")
      .replace(/[。、？！「」・\s,.?!()（）]/g, "")
      .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
      .toLowerCase();

  const a = clean(spoken);
  const b = clean(expected);
  if (!a || !b) return { score: 0, feedback: "No Japanese speech detected yet." };

  const bigrams = (str) => {
    const map = new Map();
    if (str.length < 2) {
      map.set(str, 1);
      return map;
    }
    for (let i = 0; i < str.length - 1; i++) {
      const bg = str.slice(i, i + 2);
      map.set(bg, (map.get(bg) || 0) + 1);
    }
    return map;
  };

  const mapA = bigrams(a);
  const mapB = bigrams(b);
  let overlap = 0;
  let totalA = 0;
  let totalB = 0;

  for (const [, count] of mapA) totalA += count;
  for (const [, count] of mapB) totalB += count;
  for (const [bg, countA] of mapA) {
    const countB = mapB.get(bg) || 0;
    overlap += Math.min(countA, countB);
  }

  // Blend Dice coefficient with coverage so speaking a short fragment doesn't over-score
  const dice = (2 * overlap) / Math.max(1, totalA + totalB);
  const coverage = Math.min(1, a.length / Math.max(1, b.length));
  const rawScore = Math.round((dice * 0.78 + coverage * 0.22) * 100);
  const score = Math.min(100, Math.max(0, rawScore));

  let feedback = "Keep shadowing sentence-by-sentence at 0.85x speed to lock in rhythm.";
  if (score >= 85) {
    feedback = "Excellent clarity & flow! You sound confident and interview-ready.";
  } else if (score >= 65) {
    feedback = "Good delivery! Try slowing slightly on long vowels and polite endings (おります / いたします).";
  } else if (score >= 40) {
    feedback = "Good start — practice 2–3 rounds in Shadowing Mode to build smooth pacing.";
  }

  return { score, feedback };
}

export const audioEngine = new AudioEngine();
