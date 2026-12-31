/**
 * app.js
 * Main controller for Mensetsu Studio (面接スタジオ)
 */

import {
  escapeHTML,
  resolveSegments,
  resolveTranslationString,
  splitIntoSentences,
  renderSegmentsHTML,
  segmentsToPlainJapanese,
  segmentsToRomaji,
  romajiToKatakana,
} from "./japanese.js";
import { audioEngine, scoreJapaneseTranscript } from "./audio.js";
import { renderCardToPNG, triggerPNGDownload } from "./exporter.js";
import { MockInterviewSession } from "./mock_interview.js";

const STORAGE_KEY = "mensetsu_studio_state_v1";

const ICONS = {
  moon: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  sun: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
  speaker: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  mic: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`,
  eye: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
  sparkle: `<svg class="svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/></svg>`,
};

const DEFAULT_PROFILE = {
  name_en: "",
  name_katakana: "",
  age: "",
  hobby_1_jp: "",
  hobby_1_en: "",
  hobby_2_jp: "",
  hobby_2_en: "",
  target_industry_jp: "",
  target_industry_en: "",
  study_duration_jp: "",
  study_duration_en: "",
  past_role_jp: "",
  past_role_en: "",
  past_duration_jp: "",
  past_duration_en: "",
  main_duty_jp: "",
  main_duty_en: "",
  years_exp: "",
  tech_domain_jp: "",
  tech_domain_en: "",
  key_skill_jp: "",
  key_skill_en: "",
};

const QUICK_HOBBIES = [
  { jp: "料理(りょうり)", en: "cooking", label: "料理 Cooking" },
  { jp: "ダンス", en: "dancing", label: "ダンス Dancing" },
  { jp: "読書(どくしょ)", en: "reading", label: "読書 Reading" },
  { jp: "サッカー", en: "soccer", label: "サッカー Soccer" },
  { jp: "音楽鑑賞(おんがくかんしょう)", en: "listening to music", label: "音楽 Music" },
  { jp: "写真(しゃしん)", en: "photography", label: "写真 Photo" },
  { jp: "ランニング", en: "running", label: "ランニング Running" },
  { jp: "旅行(りょこう)", en: "traveling", label: "旅行 Travel" },
];

const state = {
  data: null,
  activeView: "study",
  activeCardId: "core_01_five_year_goal",
  searchQuery: "",
  visaFilter: "all",
  categoryFilter: "all",
  lang: "en", // 'en' | 'th' | 'both'
  theme: "light",
  showFurigana: true,
  showRomaji: false,
  recallMode: "full", // 'full' | 'keywords' | 'audio_only'
  unmasked: false,
  rate: 0.88,
  shadowMode: false,
  bookmarks: [],
  mastery: {}, // { [cardId]: 'new' | 'learning' | 'mastered' }
  profile: { ...DEFAULT_PROFILE },
  exportCardId: null,
  exportDataUrl: null,
  mockSession: null,
  mockTimerId: null,
  mockListenOnly: false,
  mockQuestionRevealed: false,
  lastHobbySlotToggle: 0,
};

/* ============================================================================
 * Persistence
 * ========================================================================== */

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.lang) state.lang = saved.lang;
    if (saved.theme) state.theme = saved.theme;
    if (typeof saved.showFurigana === "boolean") state.showFurigana = saved.showFurigana;
    if (typeof saved.showRomaji === "boolean") state.showRomaji = saved.showRomaji;
    if (saved.rate) state.rate = saved.rate;
    if (Array.isArray(saved.bookmarks)) state.bookmarks = saved.bookmarks;
    if (saved.mastery && typeof saved.mastery === "object") state.mastery = saved.mastery;
    if (saved.profile && typeof saved.profile === "object") {
      state.profile = { ...DEFAULT_PROFILE, ...saved.profile };
    }
    if (saved.activeCardId) state.activeCardId = saved.activeCardId;
  } catch (err) {
    console.warn("Could not restore saved state:", err);
  }
}

function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        lang: state.lang,
        theme: state.theme,
        showFurigana: state.showFurigana,
        showRomaji: state.showRomaji,
        rate: state.rate,
        bookmarks: state.bookmarks,
        mastery: state.mastery,
        profile: state.profile,
        activeCardId: state.activeCardId,
      })
    );
  } catch (_) {}
}

/* ============================================================================
 * Helpers
 * ========================================================================== */

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("globalToast");
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2400);
}

function getCardById(id) {
  return state.data?.interview_cards.find((c) => c.id === id) || state.data?.interview_cards[0];
}

function getFilteredCards() {
  if (!state.data) return [];
  const q = state.searchQuery.trim().toLowerCase();
  return state.data.interview_cards.filter((card) => {
    if (state.visaFilter !== "all" && !card.visa_tracks.includes(state.visaFilter)) {
      return false;
    }
    if (state.categoryFilter === "bookmarks") {
      if (!state.bookmarks.includes(card.id)) return false;
    } else if (state.categoryFilter === "industry") {
      if (!card.category.startsWith("industry_")) return false;
    } else if (state.categoryFilter !== "all" && card.category !== state.categoryFilter) {
      return false;
    }
    if (q) {
      const hay = [
        card.title.plain_jp,
        card.title.subtitle_en,
        card.question.plain_jp,
        card.question.translations.en,
        card.question.translations.th || "",
        card.answer.paragraphs_plain_jp.join(" "),
        (card.answer.translations.en || []).join(" "),
        (card.answer.translations.th || []).join(" "),
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function applyTheme() {
  document.documentElement.setAttribute("data-theme", state.theme);
  const icon = document.getElementById("themeIcon");
  if (icon) icon.innerHTML = state.theme === "dark" ? ICONS.sun : ICONS.moon;
}

function syncLangButtons() {
  document.querySelectorAll(".lang-switch .seg-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === state.lang);
  });
}

function updateMasteryProgress() {
  if (!state.data) return;
  const total = state.data.interview_cards.length;
  const mastered = state.data.interview_cards.filter(
    (c) => state.mastery[c.id] === "mastered"
  ).length;
  const pct = Math.round((mastered / Math.max(1, total)) * 100);
  const countEl = document.getElementById("masteryCount");
  const barEl = document.getElementById("masteryBar");
  if (countEl) countEl.textContent = `${mastered} / ${total} Mastered`;
  if (barEl) barEl.style.width = `${pct}%`;

  const profEl = document.getElementById("activeProfileSummary");
  if (profEl) {
    profEl.textContent = state.profile.name_katakana
      ? `Profile: ${state.profile.name_katakana}${state.profile.age ? ` (${state.profile.age})` : ""}`
      : "Profile: Default Template";
  }
}

/* ============================================================================
 * View Switching
 * ========================================================================== */

function switchView(viewName) {
  audioEngine.stop();
  audioEngine.stopListening();
  state.activeView = viewName;

  document.querySelectorAll(".view-section").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `view-${viewName}`);
  });
  document.querySelectorAll(".nav-tab, .mnav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });

  if (viewName === "study") {
    renderDeckList();
    renderActiveStudyCard();
  } else if (viewName === "personalize") {
    hydrateProfileForm();
    renderStudioPreview();
  } else if (viewName === "etiquette") {
    renderEtiquetteView();
  } else if (viewName === "mock") {
    renderMockView();
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ============================================================================
 * View 1: Study Cards Deck & Editorial Renderer
 * ========================================================================== */

function renderDeckList() {
  const listEl = document.getElementById("deckList");
  if (!listEl) return;
  const filtered = getFilteredCards();

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="muted-note" style="padding:12px;text-align:center;">No matching cards found.</div>`;
    return;
  }

  // Ensure active card is visible if current selection isn't in filtered list
  if (!filtered.some((c) => c.id === state.activeCardId)) {
    state.activeCardId = filtered[0].id;
  }

  listEl.innerHTML = filtered
    .map((card) => {
      const isActive = card.id === state.activeCardId;
      const isSaved = state.bookmarks.includes(card.id);
      const m = state.mastery[card.id] || "new";
      const mIcon =
        m === "mastered"
          ? '<span class="dot-mastered" title="Mastered">●</span>'
          : m === "learning"
          ? '<span class="dot-learning" title="Learning">◐</span>'
          : "";
      const sIcon = isSaved ? '<span class="dot-saved" title="Saved">★</span>' : "";

      return `
        <button class="deck-item ${isActive ? "active" : ""}" data-card-id="${card.id}" role="option" aria-selected="${isActive}">
          <div class="deck-item-top">
            <span class="deck-item-jp">${String(card.sort_order).padStart(2, "0")}. ${escapeHTML(card.title.plain_jp)}</span>
            <span class="deck-badges">${sIcon}${mIcon}</span>
          </div>
          <span class="deck-item-en">${escapeHTML(card.title.subtitle_en)}</span>
        </button>
      `;
    })
    .join("");

  listEl.querySelectorAll(".deck-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      audioEngine.stop();
      audioEngine.stopListening();
      state.activeCardId = btn.dataset.cardId;
      state.unmasked = false;
      saveState();
      renderDeckList();
      renderActiveStudyCard();
    });
  });

  // Update pager counter
  const idx = filtered.findIndex((c) => c.id === state.activeCardId);
  const counterEl = document.getElementById("pagerCounter");
  if (counterEl) {
    counterEl.textContent = `${idx + 1} / ${filtered.length}`;
  }
}

function renderCardMarkup(card, { interactive = true, compact = false } = {}) {
  const titleSegs = resolveSegments(card.title.segments, state.profile, card.slot_defaults);
  const qSegs = resolveSegments(card.question.segments, state.profile, card.slot_defaults);
  const qPlain = segmentsToPlainJapanese(qSegs);

  const furiClass = state.showFurigana ? "" : " hide-furigana";

  // Build paragraph sentences with flat sentence index for audio highlighting
  let flatSentenceIdx = 0;
  const sentencePlainList = [];

  const answerParasHTML = card.answer.paragraphs_segments
    .map((paraSegs) => {
      const resolved = resolveSegments(paraSegs, state.profile, card.slot_defaults);
      const sentences = splitIntoSentences(resolved);
      const paraInner = sentences
        .map((sentSegs) => {
          const idx = flatSentenceIdx++;
          const plain = segmentsToPlainJapanese(sentSegs);
          sentencePlainList.push(plain);
          const rubyHtml = renderSegmentsHTML(sentSegs, {
            highlightSlots: true,
            recallMode: interactive ? state.recallMode : "full",
          });
          const romajiHtml =
            state.showRomaji && !compact
              ? `<span class="romaji-line">${escapeHTML(segmentsToRomaji(sentSegs))}</span>`
              : "";
          if (interactive) {
            return `<span class="jp-sentence" data-sent-idx="${idx}" title="Click to play this sentence">${rubyHtml}</span>${romajiHtml}`;
          }
          return `<span>${rubyHtml}</span>`;
        })
        .join("");
      return `<p class="answer-para">${paraInner}</p>`;
    })
    .join("");

  // Question translation
  const qEn = card.question.translations.en;
  const qTh = card.question.translations.th || "";
  let qTransHTML = "";
  if (state.lang === "en") {
    qTransHTML = `<p>${escapeHTML(qEn)}</p>`;
  } else if (state.lang === "th") {
    qTransHTML = `<p>${escapeHTML(qTh || qEn)}</p>`;
  } else {
    qTransHTML = `<p><span class="trans-lang-badge">EN</span>${escapeHTML(qEn)}</p><p><span class="trans-lang-badge">TH</span>${escapeHTML(qTh)}</p>`;
  }

  // Answer translations
  const renderTransList = (arr, langCode) =>
    (arr || [])
      .map(
        (p) =>
          `<p>${escapeHTML(
            resolveTranslationString(p, state.profile, card.slot_defaults, langCode)
          )}</p>`
      )
      .join("");

  let ansTransHTML = "";
  let transKicker = "ENGLISH TRANSLATION";
  if (state.lang === "en") {
    ansTransHTML = renderTransList(card.answer.translations.en, "en");
  } else if (state.lang === "th") {
    transKicker = "THAI TRANSLATION (คำแปลภาษาไทย)";
    ansTransHTML = renderTransList(card.answer.translations.th || card.answer.translations.en, "th");
  } else {
    transKicker = "TRANSLATION (EN + ไทย)";
    ansTransHTML = `
      <div style="margin-bottom:12px;"><span class="trans-lang-badge">EN</span>${renderTransList(card.answer.translations.en, "en")}</div>
      <div><span class="trans-lang-badge">TH</span>${renderTransList(card.answer.translations.th, "th")}</div>
    `;
  }

  // Alternative options (e.g. Reverse Questions Card 19)
  let altHTML = "";
  if (card.alt_options && card.alt_options.length > 0 && !compact) {
    const items = card.alt_options
      .map((opt, i) => {
        const segs = resolveSegments(opt.segments, state.profile, card.slot_defaults);
        const optPlain = segmentsToPlainJapanese(segs);
        const tr =
          state.lang === "th"
            ? opt.translations.th || opt.translations.en
            : opt.translations.en;
        return `
          <div class="alt-option-item">
            <div class="card-section-header" style="margin-bottom:4px;">
              <span class="section-kicker">Option ${String.fromCharCode(66 + i)}</span>
              <button class="mini-audio-btn" data-speak-text="${escapeHTML(optPlain)}">${ICONS.speaker} Play</button>
            </div>
            <div class="jp-block" style="font-size:17px;">${renderSegmentsHTML(segs)}</div>
            <div class="trans-block" style="font-size:13.5px;margin-top:4px;">${escapeHTML(tr)}</div>
          </div>
        `;
      })
      .join("");
    altHTML = `<div class="alt-options-box"><div class="section-kicker" style="margin-bottom:6px;">Additional Strong Options</div>${items}</div>`;
  }

  const customTag =
    card.slots_supported?.includes("NAME_KATAKANA") && state.profile.name_en
      ? ` | ${state.profile.name_en.toUpperCase()}`
      : "";

  const isMasked = interactive && state.recallMode === "audio_only" && !state.unmasked;
  const unmaskBanner =
    interactive && state.recallMode === "audio_only"
      ? `<div class="unmask-banner">
           <span>${isMasked ? "Recall Mode: Try speaking your answer from memory first!" : "Answer Revealed"}</span>
           <button class="secondary-btn small" id="toggleUnmaskBtn">${isMasked ? "Reveal Answer" : "Hide Again"}</button>
         </div>`
      : "";

  const sourceBadge =
    card.source === "uploaded_original"
      ? `<span class="meta-pill source-pill">Original Material</span>`
      : `<span class="meta-pill">Expanded Library</span>`;

  const visaBadges = card.visa_tracks
    .map((v) => `<span class="meta-pill visa-pill">${escapeHTML(v.toUpperCase())}</span>`)
    .join("");

  const html = `
    <div class="${furiClass}">
      <div class="card-meta-strip">
        ${sourceBadge}
        <span class="meta-pill">${escapeHTML(card.jlpt_level)}</span>
        ${visaBadges}
        ${card.slots_supported?.length ? `<span class="meta-pill">${ICONS.sparkle} Customizable</span>` : ""}
      </div>

      <h1 class="card-jp-title">${renderSegmentsHTML(titleSegs)}</h1>
      <p class="card-en-subtitle">${escapeHTML(card.title.subtitle_en + customTag)}</p>

      <div class="card-section">
        <div class="card-section-header">
          <span class="section-kicker">Question</span>
          ${interactive ? `<button class="mini-audio-btn" data-speak-text="${escapeHTML(qPlain)}">${ICONS.speaker} Hear Question</button>` : ""}
        </div>
        <div class="jp-block question-jp">${renderSegmentsHTML(qSegs)}</div>
        ${state.showRomaji && !compact ? `<span class="romaji-line">${escapeHTML(segmentsToRomaji(qSegs))}</span>` : ""}
        <div class="trans-block">${qTransHTML}</div>
      </div>

      <div class="card-section answer-masked ${isMasked ? "" : "unmasked"}" id="${interactive ? "answerSection" : ""}">
        <div class="card-section-header">
          <span class="section-kicker">Japanese Answer</span>
          ${
            interactive && card.slots_supported?.length
              ? `<button class="mini-audio-btn" id="inlineCustomizeBtn">✎ Edit My Details</button>`
              : ""
          }
        </div>
        ${unmaskBanner}
        <div class="answer-mask-content jp-block">
          ${answerParasHTML}
        </div>
        ${altHTML}
      </div>

      <div class="card-section">
        <div class="card-section-header">
          <span class="section-kicker">${transKicker}</span>
        </div>
        <div class="trans-block">${ansTransHTML}</div>
      </div>
    </div>
  `;

  return { html, sentencePlainList, qPlain };
}

let activeCardSentences = [];

function renderActiveStudyCard() {
  const card = getCardById(state.activeCardId);
  if (!card) return;

  const container = document.getElementById("editorialCard");
  const { html, sentencePlainList } = renderCardMarkup(card, { interactive: true });
  activeCardSentences = sentencePlainList;
  container.innerHTML = html;

  // Bind toolbar button states
  document.getElementById("toggleFurigana").classList.toggle("active", state.showFurigana);
  document.getElementById("toggleRomaji").classList.toggle("active", state.showRomaji);
  document.getElementById("recallModeSelect").value = state.recallMode;

  const isSaved = state.bookmarks.includes(card.id);
  const bmBtn = document.getElementById("bookmarkBtn");
  bmBtn.textContent = isSaved ? "★ Saved" : "☆ Save";
  bmBtn.classList.toggle("saved", isSaved);

  const m = state.mastery[card.id] || "new";
  const mBtn = document.getElementById("masteryCycleBtn");
  mBtn.classList.remove("mastery-learning", "mastery-mastered");
  if (m === "mastered") {
    mBtn.textContent = "✓ Mastered";
    mBtn.classList.add("mastery-mastered");
  } else if (m === "learning") {
    mBtn.textContent = "◐ Learning";
    mBtn.classList.add("mastery-learning");
  } else {
    mBtn.textContent = "○ New";
  }

  // Bind click-to-play individual sentences
  container.querySelectorAll(".jp-sentence").forEach((el) => {
    el.addEventListener("click", () => {
      const idx = Number(el.dataset.sentIdx);
      const text = activeCardSentences[idx];
      if (!text) return;
      clearSentenceHighlights();
      el.classList.add("speaking");
      setShadowStatus(`Playing sentence ${idx + 1} of ${activeCardSentences.length}...`);
      audioEngine.speakSingle(text, {
        rate: state.rate,
        onEnd: () => {
          clearSentenceHighlights();
          setShadowStatus("Done. Tap another sentence or start Shadow Mode.");
        },
      });
    });
  });

  // Bind mini audio buttons (Question & Alt options)
  container.querySelectorAll("[data-speak-text]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audioEngine.speakSingle(btn.dataset.speakText, { rate: state.rate });
    });
  });

  // Inline customize jump
  const inlineCust = document.getElementById("inlineCustomizeBtn");
  if (inlineCust) {
    inlineCust.addEventListener("click", () => {
      document.getElementById("previewCardSelect").value = card.id;
      switchView("personalize");
    });
  }

  // Recall reveal button
  const unmaskBtn = document.getElementById("toggleUnmaskBtn");
  if (unmaskBtn) {
    unmaskBtn.addEventListener("click", () => {
      state.unmasked = !state.unmasked;
      renderActiveStudyCard();
    });
  }

  // Reset speaking check box
  const scoreBox = document.getElementById("voiceScoreBox");
  if (scoreBox) scoreBox.hidden = true;

  renderDepthPanels(card);
  updateMasteryProgress();
}

function renderDepthPanels(card) {
  const depthEl = document.getElementById("cardDepthPanels");
  if (!depthEl) return;

  const intentText =
    state.lang === "th"
      ? card.interviewer_intent.th || card.interviewer_intent.en
      : state.lang === "both"
      ? `${card.interviewer_intent.en}<br><span style="color:var(--ink-muted);display:block;margin-top:6px;">${escapeHTML(card.interviewer_intent.th || "")}</span>`
      : escapeHTML(card.interviewer_intent.en);

  const vocabHTML = (card.key_vocab || [])
    .map(
      (v) => `
      <div class="vocab-pill" data-speak-text="${escapeHTML(v.word)}" title="Click to hear pronunciation">
        <div class="vocab-word-row">
          <span class="vocab-jp">${escapeHTML(v.word)}</span>
          <span class="vocab-reading">${escapeHTML(v.reading)}</span>
          ${v.keigo ? `<span class="keigo-tag">敬語</span>` : ""}
        </div>
        <span class="vocab-meaning">${escapeHTML(v.meaning_en)}</span>
      </div>
    `
    )
    .join("");

  const followUpsHTML =
    card.follow_up_questions && card.follow_up_questions.length > 0
      ? card.follow_up_questions
          .map((fq) => {
            const segs = resolveSegments(fq.segments, state.profile, card.slot_defaults);
            const plain = segmentsToPlainJapanese(segs);
            const tr =
              state.lang === "th"
                ? fq.translations.th || fq.translations.en
                : fq.translations.en;
            return `
              <div class="followup-item">
                <div>
                  <div class="jp-block ${state.showFurigana ? "" : "hide-furigana"}" style="font-size:16.5px;line-height:2.1;">${renderSegmentsHTML(segs)}</div>
                  <div style="font-size:13px;color:var(--ink-secondary);margin-top:2px;">${escapeHTML(tr)}</div>
                </div>
                <button class="mini-audio-btn" data-speak-text="${escapeHTML(plain)}" aria-label="Play audio">${ICONS.speaker}</button>
              </div>
            `;
          })
          .join("")
      : `<div class="muted-note" style="margin:0;">This is typically a closing prompt—end with a clear smile and bow!</div>`;

  depthEl.innerHTML = `
    <div class="depth-card">
      <h3>Interviewer Intent (面接官の意図)</h3>
      <div style="font-size:14px;color:var(--ink-secondary);line-height:1.65;">${intentText}</div>
    </div>
    <div class="depth-card">
      <h3>Likely Follow-Up Questions (深掘り質問)</h3>
      ${followUpsHTML}
    </div>
    <div class="depth-card full-span">
      <h3>Key Vocabulary &amp; Keigo Breakdown (Tap any word to hear)</h3>
      <div class="vocab-chips">${vocabHTML}</div>
    </div>
  `;

  depthEl.querySelectorAll("[data-speak-text]").forEach((el) => {
    el.addEventListener("click", () => {
      audioEngine.speakSingle(el.dataset.speakText, { rate: state.rate });
    });
  });
}

function clearSentenceHighlights() {
  document.querySelectorAll(".jp-sentence").forEach((el) => {
    el.classList.remove("speaking", "shadow-wait");
  });
}

function setShadowStatus(html) {
  const el = document.getElementById("shadowStatus");
  if (el) el.innerHTML = html;
}

function startAnswerPlayback(shadowMode) {
  if (!activeCardSentences.length) return;
  const stopBtn = document.getElementById("stopAudioBtn");
  stopBtn.hidden = false;
  document.getElementById("shadowModeBtn").classList.toggle("active", shadowMode);

  audioEngine.playSequence(activeCardSentences, {
    rate: state.rate,
    shadowMode,
    onSentenceStart: (idx) => {
      clearSentenceHighlights();
      const target = document.querySelector(`.jp-sentence[data-sent-idx="${idx}"]`);
      if (target) {
        target.classList.add("speaking");
        target.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      setShadowStatus(
        shadowMode
          ? `Listening (${idx + 1}/${activeCardSentences.length}) — Listen closely...`
          : `Playing sentence ${idx + 1} of ${activeCardSentences.length}...`
      );
    },
    onShadowPause: (idx, ms) => {
      clearSentenceHighlights();
      const target = document.querySelector(`.jp-sentence[data-sent-idx="${idx}"]`);
      if (target) target.classList.add("shadow-wait");
      setShadowStatus(
        `<strong>Your turn! Repeat sentence ${idx + 1} aloud</strong> (${(ms / 1000).toFixed(1)}s pause)...`
      );
    },
    onFinish: () => {
      clearSentenceHighlights();
      stopBtn.hidden = true;
      document.getElementById("shadowModeBtn").classList.remove("active");
      setShadowStatus("✓ Finished playback! Try raising speed or enabling Recall Mode.");
    },
    onError: (msg) => {
      clearSentenceHighlights();
      stopBtn.hidden = true;
      setShadowStatus(`Audio note: ${escapeHTML(msg)}`);
    },
  });
}

/* ============================================================================
 * View 2: Personal Script Studio
 * ========================================================================== */

function initPersonalizerUI() {
  // Presets
  const presetEl = document.getElementById("presetChips");
  if (presetEl && state.data.persona_presets) {
    presetEl.innerHTML = state.data.persona_presets
      .map(
        (p) =>
          `<button type="button" class="filter-chip" data-preset-id="${p.id}">${escapeHTML(p.label)}</button>`
      )
      .join("");
    presetEl.querySelectorAll("[data-preset-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = state.data.persona_presets.find((p) => p.id === btn.dataset.presetId);
        if (!preset) return;
        state.profile = { ...DEFAULT_PROFILE, ...preset };
        saveState();
        hydrateProfileForm();
        renderStudioPreview();
        updateMasteryProgress();
        showToast(`Loaded preset: ${preset.name_en}`);
      });
    });
  }

  // Quick Hobbies
  const hobbyEl = document.getElementById("hobbyQuickChips");
  if (hobbyEl) {
    hobbyEl.innerHTML = QUICK_HOBBIES.map(
      (h, i) => `<button type="button" class="filter-chip" data-hobby-idx="${i}">${escapeHTML(h.label)}</button>`
    ).join("");
    hobbyEl.querySelectorAll("[data-hobby-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const h = QUICK_HOBBIES[Number(btn.dataset.hobbyIdx)];
        if (state.lastHobbySlotToggle % 2 === 0) {
          document.getElementById("pfHobby1").value = h.jp;
          state.profile.hobby_1_jp = h.jp;
          state.profile.hobby_1_en = h.en;
        } else {
          document.getElementById("pfHobby2").value = h.jp;
          state.profile.hobby_2_jp = h.jp;
          state.profile.hobby_2_en = h.en;
        }
        state.lastHobbySlotToggle += 1;
        saveState();
        renderStudioPreview();
      });
    });
  }

  // Auto-Katakana button
  document.getElementById("autoKatakanaBtn").addEventListener("click", () => {
    const enVal = document.getElementById("pfNameEn").value.trim();
    if (!enVal) {
      showToast("Enter your English name first.");
      return;
    }
    const kata = romajiToKatakana(enVal);
    document.getElementById("pfNameKata").value = kata;
    syncProfileFromForm();
    renderStudioPreview();
    showToast(`Katakana suggested: ${kata}`);
  });

  // Live preview as user types
  document.getElementById("profileForm").addEventListener("input", () => {
    syncProfileFromForm();
    renderStudioPreview();
  });

  document.getElementById("profileForm").addEventListener("submit", (e) => {
    e.preventDefault();
    syncProfileFromForm();
    saveState();
    updateMasteryProgress();
    const toast = document.getElementById("profileSavedToast");
    toast.hidden = false;
    setTimeout(() => (toast.hidden = true), 2600);
    showToast("Personal profile saved across all cards!");
  });

  document.getElementById("resetProfileBtn").addEventListener("click", () => {
    state.profile = { ...DEFAULT_PROFILE };
    saveState();
    hydrateProfileForm();
    renderStudioPreview();
    updateMasteryProgress();
    showToast("Reset to default templates.");
  });

  document.getElementById("previewCardSelect").addEventListener("change", renderStudioPreview);

  document.getElementById("studioExportBtn").addEventListener("click", () => {
    const cardId = document.getElementById("previewCardSelect").value;
    openExportModal(cardId);
  });
}

function hydrateProfileForm() {
  const p = state.profile;
  document.getElementById("pfNameEn").value = p.name_en || "";
  document.getElementById("pfNameKata").value = p.name_katakana || "";
  document.getElementById("pfAge").value = p.age || "";
  document.getElementById("pfStudyDuration").value = p.study_duration_jp || "";
  document.getElementById("pfHobby1").value = p.hobby_1_jp || "";
  document.getElementById("pfHobby2").value = p.hobby_2_jp || "";
  document.getElementById("pfIndustry").value = p.target_industry_jp || "";
  document.getElementById("pfPastRole").value = p.past_role_jp || "";
  document.getElementById("pfPastDuration").value = p.past_duration_jp || "";
  document.getElementById("pfMainDuty").value = p.main_duty_jp || "";
  document.getElementById("pfTechDomain").value = p.tech_domain_jp || "";
  document.getElementById("pfKeySkill").value = p.key_skill_jp || "";
}

function syncProfileFromForm() {
  state.profile.name_en = document.getElementById("pfNameEn").value.trim();
  state.profile.name_katakana = document.getElementById("pfNameKata").value.trim();
  state.profile.age = document.getElementById("pfAge").value.trim();
  state.profile.study_duration_jp = document.getElementById("pfStudyDuration").value.trim();
  state.profile.hobby_1_jp = document.getElementById("pfHobby1").value.trim();
  state.profile.hobby_2_jp = document.getElementById("pfHobby2").value.trim();
  state.profile.target_industry_jp = document.getElementById("pfIndustry").value.trim();
  state.profile.past_role_jp = document.getElementById("pfPastRole").value.trim();
  state.profile.past_duration_jp = document.getElementById("pfPastDuration").value.trim();
  state.profile.main_duty_jp = document.getElementById("pfMainDuty").value.trim();
  state.profile.tech_domain_jp = document.getElementById("pfTechDomain").value.trim();
  state.profile.key_skill_jp = document.getElementById("pfKeySkill").value.trim();
}

function renderStudioPreview() {
  const select = document.getElementById("previewCardSelect");
  const previewCardId = select?.value || "core_03_self_intro_detailed";
  const card = getCardById(previewCardId);
  if (!card) return;
  const { html } = renderCardMarkup(card, { interactive: false, compact: true });
  document.getElementById("studioLivePreview").innerHTML = html;
}

/* ============================================================================
 * View 3: Etiquette & Keigo
 * ========================================================================== */

function bowSVG(deg) {
  if (!deg) return "";
  return `
    <div class="bow-badge" title="Recommended bow angle">
      <svg width="38" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <line x1="8" y1="35" x2="34" y2="35" stroke="currentColor" stroke-width="1.6" opacity="0.35"/>
        <g transform="rotate(${deg} 18 24)">
          <circle cx="18" cy="9" r="3.6" fill="currentColor"/>
          <line x1="18" y1="13" x2="18" y2="25" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
        </g>
        <line x1="18" y1="24" x2="18" y2="35" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
      </svg>
      <span>Bow ${deg}°</span>
    </div>
  `;
}

function renderEtiquetteView() {
  const grid = document.getElementById("etiquetteGrid");
  const tbody = document.getElementById("keigoTableBody");
  if (!grid || !state.data) return;

  grid.innerHTML = state.data.etiquette_modules
    .map((m) => {
      const titleSegs = resolveSegments(m.title.segments, state.profile);
      const instr =
        state.lang === "th"
          ? m.instructions.th || m.instructions.en
          : state.lang === "both"
          ? `${escapeHTML(m.instructions.en)}<br><span style="color:var(--ink-muted);display:block;margin-top:4px;">${escapeHTML(m.instructions.th)}</span>`
          : escapeHTML(m.instructions.en);

      const phrasesHTML = m.phrases
        .map((p) => {
          const segs = resolveSegments(p.segments, state.profile, {
            NAME_KATAKANA: [{ t: "ラマ・ブッダ" }],
          });
          const plain = segmentsToPlainJapanese(segs);
          const tr =
            state.lang === "th"
              ? resolveTranslationString(p.translations.th || p.translations.en, state.profile, { NAME_KATAKANA: "ラマ・ブッダ" }, "th")
              : resolveTranslationString(p.translations.en, state.profile, { NAME_KATAKANA: "Lama Buddha" }, "en");
          return `
            <div class="etiq-phrase">
              <div>
                <div class="jp-block ${state.showFurigana ? "" : "hide-furigana"}" style="font-size:17px;line-height:2.1;">${renderSegmentsHTML(segs)}</div>
                <div style="font-size:13px;color:var(--ink-secondary);margin-top:2px;">${escapeHTML(tr)}</div>
              </div>
              <button class="mini-audio-btn" data-speak-text="${escapeHTML(plain)}" aria-label="Play audio">${ICONS.speaker}</button>
            </div>
          `;
        })
        .join("");

      const wideCls = m.id === "etiq_03_survival" ? " wide" : "";
      return `
        <article class="etiq-card${wideCls}">
          <div class="etiq-top">
            <div>
              <span class="etiq-step-badge">STEP ${m.step}</span>
              <h2 class="etiq-title ${state.showFurigana ? "" : "hide-furigana"}">${renderSegmentsHTML(titleSegs)}</h2>
              <div class="etiq-sub">${escapeHTML(m.title.en)}${m.title.th ? ` · ${escapeHTML(m.title.th)}` : ""}</div>
            </div>
            ${bowSVG(m.bow_angle_deg)}
          </div>
          <div style="font-size:13.5px;color:var(--ink-secondary);line-height:1.6;">${instr}</div>
          ${phrasesHTML}
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll("[data-speak-text]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audioEngine.speakSingle(btn.dataset.speakText, { rate: state.rate });
    });
  });

  // Keigo Cheat Sheet Table
  tbody.innerHTML = (state.data.keigo_cheatsheet || [])
    .map((row) => {
      const cleanSpeak = row.interview_keigo.replace(/\([^)]*\)/g, "").split("/")[0].replace("〜", "").trim();
      return `
        <tr>
          <td class="keigo-bad">${escapeHTML(row.casual)}</td>
          <td class="keigo-good">${escapeHTML(row.interview_keigo)}</td>
          <td>${escapeHTML(row.en)}<br><span style="font-size:12px;color:var(--ink-muted);">${escapeHTML(row.th)}</span></td>
          <td><button class="mini-audio-btn" data-speak-text="${escapeHTML(cleanSpeak)}" aria-label="Play audio">${ICONS.speaker}</button></td>
        </tr>
      `;
    })
    .join("");

  tbody.querySelectorAll("[data-speak-text]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audioEngine.speakSingle(btn.dataset.speakText, { rate: state.rate });
    });
  });
}

/* ============================================================================
 * View 4: Mock Interview Drill
 * ========================================================================== */

function clearMockTimer() {
  if (state.mockTimerId) {
    clearInterval(state.mockTimerId);
    state.mockTimerId = null;
  }
}

function renderMockView() {
  const setupEl = document.getElementById("mockSetupPanel");
  const stageEl = document.getElementById("mockStagePanel");
  const summaryEl = document.getElementById("mockSummaryPanel");

  if (!state.mockSession) {
    clearMockTimer();
    setupEl.hidden = false;
    stageEl.hidden = true;
    summaryEl.hidden = true;
    return;
  }

  if (state.mockSession.isFinished()) {
    clearMockTimer();
    setupEl.hidden = true;
    stageEl.hidden = true;
    summaryEl.hidden = false;
    renderMockSummary();
    return;
  }

  setupEl.hidden = true;
  stageEl.hidden = false;
  summaryEl.hidden = true;
  renderMockQuestionStage();
}

function renderMockQuestionStage() {
  const session = state.mockSession;
  const card = session.currentCard();
  const stageEl = document.getElementById("mockStagePanel");
  const qSegs = resolveSegments(card.question.segments, state.profile, card.slot_defaults);
  const qPlain = segmentsToPlainJapanese(qSegs);
  const qTr =
    state.lang === "th"
      ? card.question.translations.th || card.question.translations.en
      : card.question.translations.en;

  const hideQText = state.mockListenOnly && !state.mockQuestionRevealed;
  const { jpHTML, transHTML } = session.renderCurrentAnswerHTML(state.lang, state.showFurigana);

  stageEl.innerHTML = `
    <div class="mock-stage-top">
      <span>QUESTION ${session.currentIndex + 1} OF ${session.cards.length} · ${escapeHTML(card.title.subtitle_en)}</span>
      <span class="mock-timer" id="mockElapsedTimer">00:00</span>
    </div>

    <div class="mock-interviewer-box">
      <div class="card-section-header">
        <span class="section-kicker">Interviewer (面接官)</span>
        <div style="display:flex;gap:6px;">
          ${hideQText ? `<button class="mini-audio-btn" id="revealMockQTextBtn">${ICONS.eye} Show Question Text</button>` : ""}
          <button class="mini-audio-btn" id="replayMockQBtn">${ICONS.speaker} Replay Question</button>
        </div>
      </div>
      ${
        hideQText
          ? `<div style="padding:12px 0;color:var(--ink-secondary);font-weight:600;">Listening Mode — Listen to the interviewer's question and reply aloud in Japanese!</div>`
          : `<div class="jp-block question-jp ${state.showFurigana ? "" : "hide-furigana"}">${renderSegmentsHTML(qSegs)}</div>
             <div class="trans-block">${escapeHTML(qTr)}</div>`
      }
    </div>

    <div class="mock-actions">
      <button class="secondary-btn" id="mockMicBtn">${ICONS.mic} Record My Answer (ja-JP)</button>
      ${
        !session.revealed
          ? `<button class="primary-btn" id="revealMockAnswerBtn">Reveal Model Answer</button>`
          : ""
      }
      <button class="link-btn" id="quitMockBtn" style="margin-left:auto;">End Session</button>
    </div>

    <div id="mockVoiceArea" style="margin-top:12px;" ${session.lastTranscript ? "" : "hidden"}>
      <div class="voice-transcript" id="mockTranscript">${escapeHTML(session.lastTranscript || "Listening...")}</div>
      ${
        session.lastVoiceScore
          ? `<div class="voice-score-box" style="margin-top:8px;">Delivery Match: <strong>${session.lastVoiceScore.score}%</strong> — ${escapeHTML(session.lastVoiceScore.feedback)}</div>`
          : ""
      }
    </div>

    <div class="mock-answer-reveal" ${session.revealed ? "" : "hidden"}>
      <div class="card-section-header">
        <span class="section-kicker">Your Personalized Model Answer</span>
        <button class="mini-audio-btn" id="playMockModelBtn">${ICONS.speaker} Hear Model Answer</button>
      </div>
      <div class="jp-block ${state.showFurigana ? "" : "hide-furigana"}">${jpHTML}</div>
      <div class="trans-block" style="margin-top:10px;">${transHTML}</div>
      <div class="mock-actions" style="margin-top:18px;">
        <button class="primary-btn" id="rateConfidentBtn" style="background:var(--success);">✓ Confident — Next Question</button>
        <button class="secondary-btn" id="rateReviewBtn">↻ Needs More Practice</button>
      </div>
    </div>
  `;

  // Start / keep timer ticking
  clearMockTimer();
  const updateClock = () => {
    const sec = Math.floor((Date.now() - session.questionStartedAt) / 1000);
    const mm = String(Math.floor(sec / 60)).padStart(2, "0");
    const ss = String(sec % 60).padStart(2, "0");
    const tEl = document.getElementById("mockElapsedTimer");
    if (tEl) tEl.textContent = `${mm}:${ss}`;
  };
  updateClock();
  state.mockTimerId = setInterval(updateClock, 1000);

  document.getElementById("replayMockQBtn").addEventListener("click", () => {
    audioEngine.speakSingle(qPlain, { rate: state.rate });
  });

  const revQBtn = document.getElementById("revealMockQTextBtn");
  if (revQBtn) {
    revQBtn.addEventListener("click", () => {
      state.mockQuestionRevealed = true;
      renderMockQuestionStage();
    });
  }

  const revAnsBtn = document.getElementById("revealMockAnswerBtn");
  if (revAnsBtn) {
    revAnsBtn.addEventListener("click", () => {
      session.revealed = true;
      renderMockQuestionStage();
    });
  }

  const playModelBtn = document.getElementById("playMockModelBtn");
  if (playModelBtn) {
    playModelBtn.addEventListener("click", () => {
      audioEngine.speakSingle(session.getExpectedAnswerPlain(), { rate: state.rate });
    });
  }

  // Mock Mic check
  const mockMicBtn = document.getElementById("mockMicBtn");
  mockMicBtn.addEventListener("click", () => {
    if (!audioEngine.isSpeechRecognitionSupported()) {
      showToast("Voice recognition requires Chrome, Edge, or Safari.");
      return;
    }
    const voiceArea = document.getElementById("mockVoiceArea");
    const trEl = document.getElementById("mockTranscript");
    if (audioEngine.isListening) {
      audioEngine.stopListening();
      mockMicBtn.innerHTML = `${ICONS.mic} Record My Answer (ja-JP)`;
      return;
    }
    voiceArea.hidden = false;
    trEl.textContent = "Listening in Japanese (ja-JP)... speak now!";
    mockMicBtn.textContent = "■ Stop & Score";
    audioEngine.startListening({
      onInterim: (txt) => {
        trEl.textContent = txt || "Listening...";
      },
      onEnd: (finalTxt) => {
        mockMicBtn.innerHTML = `${ICONS.mic} Record My Answer (ja-JP)`;
        if (finalTxt) {
          session.evaluateSpokenTranscript(finalTxt);
          session.revealed = true;
          renderMockQuestionStage();
        }
      },
      onError: (err) => {
        mockMicBtn.innerHTML = `${ICONS.mic} Record My Answer (ja-JP)`;
        showToast(err);
      },
    });
  });

  const confBtn = document.getElementById("rateConfidentBtn");
  if (confBtn) {
    confBtn.addEventListener("click", () => {
      state.mastery[card.id] = "mastered";
      saveState();
      state.mockQuestionRevealed = false;
      session.recordAndAdvance("confident");
      renderMockView();
      if (!session.isFinished()) session.speakCurrentQuestion(state.rate);
    });
  }

  const revRateBtn = document.getElementById("rateReviewBtn");
  if (revRateBtn) {
    revRateBtn.addEventListener("click", () => {
      state.mastery[card.id] = "learning";
      saveState();
      state.mockQuestionRevealed = false;
      session.recordAndAdvance("review");
      renderMockView();
      if (!session.isFinished()) session.speakCurrentQuestion(state.rate);
    });
  }

  document.getElementById("quitMockBtn").addEventListener("click", () => {
    audioEngine.stop();
    audioEngine.stopListening();
    state.mockSession = null;
    renderMockView();
  });
}

function renderMockSummary() {
  const sum = state.mockSession.getSummary();
  const el = document.getElementById("mockSummaryPanel");

  const rowsHTML = sum.results
    .map(
      (r) => `
      <div class="score-result-row">
        <div>
          <strong style="font-family:var(--font-jp);">${escapeHTML(r.titlePlain)}</strong>
          <div style="font-size:12px;color:var(--ink-muted);">${escapeHTML(r.subtitleEn)} · ${r.elapsedSec}s${r.voiceScore !== null ? ` · Voice ${r.voiceScore}%` : ""}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="meta-pill" style="${
            r.rating === "confident"
              ? "background:var(--success-soft);color:var(--success);"
              : "background:var(--warn-soft);color:var(--warn);"
          }">${r.rating === "confident" ? "✓ Confident" : "↻ Review"}</span>
          <button class="mini-audio-btn" data-jump-card="${r.cardId}">Study →</button>
        </div>
      </div>
    `
    )
    .join("");

  el.innerHTML = `
    <div class="scorecard-hero">
      <div>
        <div class="section-kicker">Mock Interview Readiness</div>
        <div class="score-big">${sum.readinessPct}%</div>
        <div style="font-size:13.5px;color:var(--ink-secondary);margin-top:4px;">
          ${sum.confident} of ${sum.total} answers confident · Avg ${sum.avgSec}s per question
          ${sum.avgVoice !== null ? ` · Avg Voice Clarity ${sum.avgVoice}%` : ""}
        </div>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="primary-btn" id="restartMockBtn">Start New Mock Drill</button>
        <button class="secondary-btn" id="backToStudyBtn">Back to Study Cards</button>
      </div>
    </div>
    <div>${rowsHTML}</div>
  `;

  el.querySelectorAll("[data-jump-card]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeCardId = btn.dataset.jumpCard;
      state.mockSession = null;
      switchView("study");
    });
  });

  document.getElementById("restartMockBtn").addEventListener("click", () => {
    state.mockSession = null;
    renderMockView();
  });
  document.getElementById("backToStudyBtn").addEventListener("click", () => {
    state.mockSession = null;
    switchView("study");
  });
}

/* ============================================================================
 * PNG Export Modal
 * ========================================================================== */

async function refreshExportPreview() {
  const card = getCardById(state.exportCardId || state.activeCardId);
  if (!card) return;
  const format = document.getElementById("exportFormat").value;
  const theme = document.getElementById("exportTheme").value;
  const lang = document.getElementById("exportLang").value;
  const showFurigana = document.getElementById("exportFurigana").checked;

  const dataUrl = await renderCardToPNG(card, {
    profile: state.profile,
    lang,
    showFurigana,
    theme,
    format,
  });
  state.exportDataUrl = dataUrl;
  document.getElementById("exportPreviewImg").src = dataUrl;
}

async function openExportModal(cardId) {
  state.exportCardId = cardId || state.activeCardId;
  document.getElementById("exportLang").value = state.lang === "th" ? "th" : "en";
  document.getElementById("exportTheme").value = state.theme;
  document.getElementById("exportFurigana").checked = state.showFurigana;
  document.getElementById("exportModal").hidden = false;
  await refreshExportPreview();
}

function closeExportModal() {
  document.getElementById("exportModal").hidden = true;
}

/* ============================================================================
 * Bootstrap & Event Wiring
 * ========================================================================== */

async function init() {
  loadSavedState();
  applyTheme();
  syncLangButtons();

  // Register PWA Service Worker
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }

  // Load JSON seed
  const res = await fetch("/data/interview_content_seed.json");
  state.data = await res.json();

  // Nav tabs (Desktop + Mobile)
  document.querySelectorAll(".nav-tab, .mnav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });
  document.getElementById("brandHome").addEventListener("click", () => switchView("study"));
  document.getElementById("jumpPersonalizeBtn").addEventListener("click", () => switchView("personalize"));

  // Language switcher
  document.querySelectorAll(".lang-switch .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.lang = btn.dataset.lang;
      saveState();
      syncLangButtons();
      if (state.activeView === "study") renderActiveStudyCard();
      if (state.activeView === "personalize") renderStudioPreview();
      if (state.activeView === "etiquette") renderEtiquetteView();
      if (state.activeView === "mock" && state.mockSession) renderMockView();
    });
  });

  // Theme toggle
  document.getElementById("themeToggle").addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    saveState();
    applyTheme();
  });

  // Search & Filters
  document.getElementById("cardSearch").addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderDeckList();
    renderActiveStudyCard();
  });

  document.querySelectorAll("#visaFilters .filter-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#visaFilters .filter-chip").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.visaFilter = btn.dataset.visa;
      renderDeckList();
      renderActiveStudyCard();
    });
  });

  document.querySelectorAll("#categoryFilters .filter-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#categoryFilters .filter-chip").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.categoryFilter = btn.dataset.cat;
      renderDeckList();
      renderActiveStudyCard();
    });
  });

  // Study Card Toolbar
  document.getElementById("toggleFurigana").addEventListener("click", () => {
    state.showFurigana = !state.showFurigana;
    saveState();
    renderActiveStudyCard();
  });

  document.getElementById("toggleRomaji").addEventListener("click", () => {
    state.showRomaji = !state.showRomaji;
    saveState();
    renderActiveStudyCard();
  });

  document.getElementById("recallModeSelect").addEventListener("change", (e) => {
    state.recallMode = e.target.value;
    state.unmasked = false;
    renderActiveStudyCard();
  });

  document.getElementById("bookmarkBtn").addEventListener("click", () => {
    const id = state.activeCardId;
    if (state.bookmarks.includes(id)) {
      state.bookmarks = state.bookmarks.filter((b) => b !== id);
      showToast("Removed from Saved Cards.");
    } else {
      state.bookmarks.push(id);
      showToast("★ Card saved!");
    }
    saveState();
    renderDeckList();
    renderActiveStudyCard();
  });

  document.getElementById("masteryCycleBtn").addEventListener("click", () => {
    const id = state.activeCardId;
    const cur = state.mastery[id] || "new";
    const next = cur === "new" ? "learning" : cur === "learning" ? "mastered" : "new";
    state.mastery[id] = next;
    saveState();
    renderDeckList();
    renderActiveStudyCard();
    showToast(`Marked as ${next.toUpperCase()}`);
  });

  // Audio Shadowing Controls
  document.getElementById("playAnswerBtn").addEventListener("click", () => startAnswerPlayback(false));
  document.getElementById("shadowModeBtn").addEventListener("click", () => startAnswerPlayback(true));
  document.getElementById("stopAudioBtn").addEventListener("click", () => {
    audioEngine.stop();
    clearSentenceHighlights();
    document.getElementById("stopAudioBtn").hidden = true;
    document.getElementById("shadowModeBtn").classList.remove("active");
    setShadowStatus("Stopped.");
  });

  document.querySelectorAll(".speed-btn").forEach((btn) => {
    btn.classList.toggle("active", Math.abs(Number(btn.dataset.rate) - state.rate) < 0.03);
    btn.addEventListener("click", () => {
      document.querySelectorAll(".speed-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.rate = Number(btn.dataset.rate);
      saveState();
      showToast(`Audio speed: ${btn.textContent}`);
    });
  });

  // Speaking Check Panel
  document.getElementById("micPracticeBtn").addEventListener("click", () => {
    const panel = document.getElementById("voiceCheckPanel");
    panel.hidden = !panel.hidden;
    if (!panel.hidden && !audioEngine.isSpeechRecognitionSupported()) {
      document.getElementById("voiceRecState").textContent = "ℹ Use Chrome, Edge, or Safari for live ja-JP Speech Recognition";
    }
  });

  document.getElementById("startMicBtn").addEventListener("click", () => {
    if (!audioEngine.isSpeechRecognitionSupported()) {
      showToast("Speech Recognition requires Chrome, Edge, or Safari.");
      return;
    }
    const badge = document.getElementById("voiceRecState");
    const trEl = document.getElementById("voiceTranscript");
    const scoreBox = document.getElementById("voiceScoreBox");
    scoreBox.hidden = true;
    badge.textContent = "● Listening in Japanese (ja-JP)...";
    badge.classList.add("recording");
    trEl.textContent = "Speak your answer clearly in Japanese...";
    document.getElementById("startMicBtn").hidden = true;
    document.getElementById("stopMicBtn").hidden = false;

    let latest = "";
    audioEngine.startListening({
      onInterim: (txt) => {
        latest = txt;
        trEl.textContent = txt || "Listening...";
      },
      onEnd: (finalTxt) => {
        badge.textContent = "● Finished";
        badge.classList.remove("recording");
        document.getElementById("startMicBtn").hidden = false;
        document.getElementById("stopMicBtn").hidden = true;
        const spoken = finalTxt || latest;
        const expected = activeCardSentences.join(" ");
        const result = scoreJapaneseTranscript(spoken, expected);
        scoreBox.hidden = false;
        scoreBox.innerHTML = `Delivery Match Score: <strong>${result.score}%</strong> — ${escapeHTML(result.feedback)}`;
      },
      onError: (err) => {
        badge.textContent = `⚠ ${err}`;
        badge.classList.remove("recording");
        document.getElementById("startMicBtn").hidden = false;
        document.getElementById("stopMicBtn").hidden = true;
      },
    });
  });

  document.getElementById("stopMicBtn").addEventListener("click", () => {
    audioEngine.stopListening();
  });

  // Print & Export Modal
  document.getElementById("printCardBtn").addEventListener("click", () => window.print());
  document.getElementById("openExportBtn").addEventListener("click", () => openExportModal(state.activeCardId));
  document.getElementById("closeExportModal").addEventListener("click", closeExportModal);
  document.getElementById("closeExportBtn2").addEventListener("click", closeExportModal);
  document.getElementById("exportModal").addEventListener("click", (e) => {
    if (e.target.id === "exportModal") closeExportModal();
  });

  ["exportFormat", "exportTheme", "exportLang", "exportFurigana"].forEach((id) => {
    document.getElementById(id).addEventListener("change", refreshExportPreview);
  });

  document.getElementById("downloadPngBtn").addEventListener("click", () => {
    if (!state.exportDataUrl) return;
    const card = getCardById(state.exportCardId || state.activeCardId);
    const slug = (card?.id || "study_card").replace(/[^a-z0-9_]/gi, "_");
    triggerPNGDownload(state.exportDataUrl, `mensetsu_${slug}.png`);
    showToast("Downloaded HD PNG Study Card!");
  });

  // Pager Prev / Next & Keyboard Shortcuts
  const stepCard = (delta) => {
    const list = getFilteredCards();
    if (!list.length) return;
    const idx = list.findIndex((c) => c.id === state.activeCardId);
    const nextIdx = (idx + delta + list.length) % list.length;
    audioEngine.stop();
    state.activeCardId = list[nextIdx].id;
    state.unmasked = false;
    saveState();
    renderDeckList();
    renderActiveStudyCard();
  };

  document.getElementById("prevCardBtn").addEventListener("click", () => stepCard(-1));
  document.getElementById("nextCardBtn").addEventListener("click", () => stepCard(1));

  document.addEventListener("keydown", (e) => {
    if (state.activeView !== "study") return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    if (!document.getElementById("exportModal").hidden) {
      if (e.key === "Escape") closeExportModal();
      return;
    }
    if (e.key === "ArrowRight") stepCard(1);
    if (e.key === "ArrowLeft") stepCard(-1);
  });

  // Mock Interview Start
  document.getElementById("startMockBtn").addEventListener("click", () => {
    const track = document.getElementById("mockTrackSelect").value;
    state.mockListenOnly = document.getElementById("mockListenMode").value === "audio_only";
    state.mockQuestionRevealed = false;
    state.mockSession = new MockInterviewSession(state.data.interview_cards, {
      visaTrack: track,
      count: 5,
      profile: state.profile,
    });
    renderMockView();
    state.mockSession.speakCurrentQuestion(state.rate);
  });

  // Hydrate initial views
  initPersonalizerUI();
  renderDeckList();
  renderActiveStudyCard();
  updateMasteryProgress();
}

init().catch((err) => {
  console.error("Failed to initialize Mensetsu Studio:", err);
  document.getElementById("editorialCard").innerHTML =
    `<p style="color:#c53d2f;font-weight:600;">Could not load interview dataset. Please run via <code>python3 server.py</code>.</p>`;
});
