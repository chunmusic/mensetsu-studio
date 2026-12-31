/**
 * mock_interview.js
 * Guided 5-Question Japanese Mock Interview Drill Engine
 * - Filters realistic interview sequence by Visa Track
 * - Speaks Japanese question via Web Speech API
 * - Tracks speaking timer + optional live SpeechRecognition match score
 * - Generates an End-of-Session Readiness Scorecard
 */

import {
  resolveSegments,
  renderSegmentsHTML,
  segmentsToPlainJapanese,
  resolveTranslationString,
} from "./japanese.js";
import { audioEngine, scoreJapaneseTranscript } from "./audio.js";

export class MockInterviewSession {
  constructor(allCards, { visaTrack = "all", count = 5, profile = {} } = {}) {
    this.profile = profile;
    this.visaTrack = visaTrack;
    this.cards = this._selectSequence(allCards, visaTrack, count);
    this.currentIndex = 0;
    this.revealed = false;
    this.results = []; // { cardId, title, rating: 'confident'|'review', voiceScore: number|null, elapsedSec }
    this.questionStartedAt = Date.now();
    this.lastTranscript = "";
    this.lastVoiceScore = null;
  }

  _selectSequence(allCards, track, count) {
    // Always open with Self-Introduction if available, then mix motivation/work-style/industry/closing
    const pool =
      track === "all"
        ? [...allCards]
        : allCards.filter((c) => c.visa_tracks.includes(track));

    const picked = [];
    const pickFirst = (predicate) => {
      const idx = pool.findIndex((c) => predicate(c) && !picked.includes(c));
      if (idx !== -1) picked.push(pool[idx]);
    };

    // Realistic Japanese interview flow:
    // 1. Self-Intro -> 2. Motivation/Japan -> 3. Strengths or Work Style -> 4. Industry/Practical -> 5. Closing/5-Year Goal
    pickFirst((c) => c.id.includes("self_intro_detailed") || c.id.includes("self_intro"));
    pickFirst((c) => c.category === "motivation");
    pickFirst((c) => c.id.includes("strengths") || c.category === "work_style");
    pickFirst((c) => c.category.startsWith("industry_") || c.category === "practical");
    pickFirst((c) => c.id.includes("five_year") || c.category === "closing");

    // Fill any remaining slots randomly from pool
    const remaining = pool.filter((c) => !picked.includes(c));
    for (let i = remaining.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
    }
    while (picked.length < count && remaining.length > 0) {
      picked.push(remaining.shift());
    }
    return picked.slice(0, count);
  }

  currentCard() {
    return this.cards[this.currentIndex] || null;
  }

  isFinished() {
    return this.currentIndex >= this.cards.length;
  }

  getExpectedAnswerPlain() {
    const card = this.currentCard();
    if (!card) return "";
    return card.answer.paragraphs_segments
      .map((p) => segmentsToPlainJapanese(resolveSegments(p, this.profile, card.slot_defaults)))
      .join(" ");
  }

  speakCurrentQuestion(rate = 0.95) {
    const card = this.currentCard();
    if (!card) return;
    const qPlain = segmentsToPlainJapanese(resolveSegments(card.question.segments, this.profile, card.slot_defaults));
    audioEngine.speakSingle(qPlain, { rate });
  }

  evaluateSpokenTranscript(transcript) {
    this.lastTranscript = transcript;
    const expected = this.getExpectedAnswerPlain();
    this.lastVoiceScore = scoreJapaneseTranscript(transcript, expected);
    return this.lastVoiceScore;
  }

  recordAndAdvance(rating) {
    const card = this.currentCard();
    if (!card) return;
    const elapsedSec = Math.max(1, Math.round((Date.now() - this.questionStartedAt) / 1000));
    this.results.push({
      cardId: card.id,
      titlePlain: card.title.plain_jp,
      subtitleEn: card.title.subtitle_en,
      rating,
      voiceScore: this.lastVoiceScore ? this.lastVoiceScore.score : null,
      elapsedSec,
    });
    audioEngine.stop();
    audioEngine.stopListening();
    this.currentIndex += 1;
    this.revealed = false;
    this.lastTranscript = "";
    this.lastVoiceScore = null;
    this.questionStartedAt = Date.now();
  }

  getSummary() {
    const total = this.results.length || 1;
    const confident = this.results.filter((r) => r.rating === "confident").length;
    const avgSec = Math.round(
      this.results.reduce((acc, r) => acc + r.elapsedSec, 0) / total
    );
    const voiceScores = this.results
      .map((r) => r.voiceScore)
      .filter((s) => typeof s === "number");
    const avgVoice =
      voiceScores.length > 0
        ? Math.round(voiceScores.reduce((a, b) => a + b, 0) / voiceScores.length)
        : null;
    const readinessPct = Math.round((confident / total) * 100);
    return {
      total: this.results.length,
      confident,
      needsReview: this.results.length - confident,
      readinessPct,
      avgSec,
      avgVoice,
      results: this.results,
    };
  }

  renderCurrentAnswerHTML(lang = "en", showFurigana = true) {
    const card = this.currentCard();
    if (!card) return { jpHTML: "", transHTML: "" };
    const jpHTML = card.answer.paragraphs_segments
      .map((para) => {
        const segs = resolveSegments(para, this.profile, card.slot_defaults);
        return `<p class="mock-answer-para">${renderSegmentsHTML(segs, { highlightSlots: true })}</p>`;
      })
      .join("");

    const transParas =
      lang === "th"
        ? card.answer.translations.th || card.answer.translations.en
        : card.answer.translations.en;
    const transHTML = transParas
      .map(
        (tp) =>
          `<p>${resolveTranslationString(tp, this.profile, card.slot_defaults, lang)}</p>`
      )
      .join("");

    return { jpHTML, transHTML };
  }
}
