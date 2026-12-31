/**
 * japanese.js
 * Core Japanese linguistic & rendering utilities:
 * - Structured Ruby (<ruby><rt>) rendering with zero spacing artifacts
 * - Dynamic Personalization Slot injection ({{NAME_KATAKANA}}, {{AGE}}, etc.)
 * - Accurate Kana -> Modified Hepburn Romaji converter
 * - Foreign Name (Romaji) -> Katakana helper
 * - Sentence splitter for sentence-by-sentence audio shadowing
 */

const RUBY_INLINE_RE = /([一-龯々〆ヶ0-9A-Za-z]+)\(([ぁ-んァ-ヶー・]+)\)/g;

export function escapeHTML(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Parse inline notation like "料理(りょうり)とダンス" into structured segments.
 */
export function parseInlineRuby(text = "") {
  if (!text) return [];
  const segments = [];
  let pos = 0;
  RUBY_INLINE_RE.lastIndex = 0;
  let m;
  while ((m = RUBY_INLINE_RE.exec(text)) !== null) {
    if (m.index > pos) {
      segments.push({ t: text.slice(pos, m.index) });
    }
    segments.push({ t: m[1], r: m[2] });
    pos = m.index + m[0].length;
  }
  if (pos < text.length) {
    segments.push({ t: text.slice(pos) });
  }
  return segments;
}

/**
 * Map a slot key to personalized profile segments (or card slot_defaults).
 */
export function getSlotSegments(slotKey, profile = {}, slotDefaults = {}) {
  const mapProfile = {
    NAME_KATAKANA: profile.name_katakana,
    AGE: profile.age,
    HOBBY_1: profile.hobby_1_jp,
    HOBBY_2: profile.hobby_2_jp,
    TARGET_INDUSTRY: profile.target_industry_jp,
    STUDY_DURATION: profile.study_duration_jp,
    PAST_ROLE_OR_MAJOR: profile.past_role_jp,
    PAST_DURATION: profile.past_duration_jp,
    MAIN_DUTY: profile.main_duty_jp,
    YEARS_EXP: profile.years_exp,
    TECH_OR_DOMAIN: profile.tech_domain_jp,
    KEY_SKILL: profile.key_skill_jp,
  };

  const userVal = mapProfile[slotKey];
  if (userVal && String(userVal).trim().length > 0) {
    const parsed = parseInlineRuby(String(userVal).trim());
    return parsed.map((seg) => ({ ...seg, isSlot: true, slotKey }));
  }

  const def = slotDefaults[slotKey];
  if (Array.isArray(def)) {
    return def.map((seg) => ({ ...seg, isSlot: true, slotKey }));
  }
  if (typeof def === "string" && def.trim()) {
    return parseInlineRuby(def).map((seg) => ({ ...seg, isSlot: true, slotKey }));
  }
  return [{ t: `{{${slotKey}}}`, isSlot: true, slotKey }];
}

/**
 * Resolve all slots inside a segment array.
 */
export function resolveSegments(segments = [], profile = {}, slotDefaults = {}) {
  const resolved = [];
  for (const seg of segments) {
    if (seg.slot) {
      resolved.push(...getSlotSegments(seg.slot, profile, slotDefaults));
    } else {
      resolved.push(seg);
    }
  }
  return resolved;
}

/**
 * Resolve slot placeholders inside English or Thai translation strings.
 */
export function resolveTranslationString(text = "", profile = {}, slotDefaults = {}, lang = "en") {
  if (!text) return "";
  const mapTrans = {
    NAME_KATAKANA: profile.name_en || profile.name_katakana,
    AGE: profile.age,
    HOBBY_1: profile.hobby_1_en || stripInlineRuby(profile.hobby_1_jp),
    HOBBY_2: profile.hobby_2_en || stripInlineRuby(profile.hobby_2_jp),
    TARGET_INDUSTRY: profile.target_industry_en || stripInlineRuby(profile.target_industry_jp),
    STUDY_DURATION: profile.study_duration_en || stripInlineRuby(profile.study_duration_jp),
    PAST_ROLE_OR_MAJOR: profile.past_role_en || stripInlineRuby(profile.past_role_jp),
    PAST_DURATION: profile.past_duration_en || stripInlineRuby(profile.past_duration_jp),
    MAIN_DUTY: profile.main_duty_en || stripInlineRuby(profile.main_duty_jp),
    YEARS_EXP: profile.years_exp,
    TECH_OR_DOMAIN: profile.tech_domain_en || stripInlineRuby(profile.tech_domain_jp),
    KEY_SKILL: profile.key_skill_en || stripInlineRuby(profile.key_skill_jp),
  };

  return text.replace(/\{\{([A-Z0-9_]+)\}\}/g, (_, key) => {
    const val = mapTrans[key];
    if (val && String(val).trim()) return String(val).trim();
    const def = slotDefaults[key];
    if (Array.isArray(def)) return def.map((s) => s.t || "").join("");
    return def || key;
  });
}

export function stripInlineRuby(text = "") {
  return String(text || "").replace(/\([ぁ-んァ-ヶー・]+\)/g, "");
}

/**
 * Split a resolved segment array into sentences at Japanese terminators (。？！).
 */
export function splitIntoSentences(segments = []) {
  const sentences = [];
  let current = [];

  for (const seg of segments) {
    if (seg.r) {
      current.push(seg);
      continue;
    }
    const text = seg.t || "";
    const parts = text.split(/([。？！])/);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (!part) continue;
      current.push({ ...seg, t: part });
      if (part === "。" || part === "？" || part === "！") {
        sentences.push(current);
        current = [];
      }
    }
  }
  if (current.length > 0) {
    sentences.push(current);
  }
  return sentences;
}

/**
 * Render resolved segments into crisp HTML5 <ruby> markup.
 */
export function renderSegmentsHTML(segments = [], options = {}) {
  const { highlightSlots = true, recallMode = "full" } = options;

  return segments
    .map((seg) => {
      const base = escapeHTML(seg.t || "");
      const slotCls = highlightSlots && seg.isSlot ? " slot-highlight" : "";
      // In 'keywords' recall mode, blur non-kanji/non-slot chunks slightly unless clicked
      if (seg.r) {
        const reading = escapeHTML(seg.r);
        return `<ruby class="jp-ruby${slotCls}">${base}<rt>${reading}</rt></ruby>`;
      }
      if (recallMode === "keywords" && !seg.isSlot && base.length > 2) {
        return `<span class="recall-soft${slotCls}">${base}</span>`;
      }
      return slotCls ? `<span class="${slotCls.trim()}">${base}</span>` : base;
    })
    .join("");
}

/**
 * Extract plain Japanese text (for TTS & clipboard copy).
 */
export function segmentsToPlainJapanese(segments = []) {
  return segments.map((s) => s.t || "").join("");
}

/**
 * Extract reading-first kana string from segments (for Romaji & spoken comparison).
 */
export function segmentsToKana(segments = []) {
  const pieces = [];
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    if (s.r) {
      pieces.push(s.r);
    } else if (s.t) {
      pieces.push(s.t);
    }
  }
  return pieces.join(" ");
}

/* ============================================================================
 * Modified Hepburn Romaji Converter (Kana -> Romaji)
 * ========================================================================== */

const KATAKANA_TO_HIRAGANA_OFFSET = 0x3041 - 0x30a1;

function toHiragana(str) {
  let out = "";
  for (const ch of str) {
    const code = ch.charCodeAt(0);
    if (code >= 0x30a1 && code <= 0x30f6) {
      out += String.fromCharCode(code + KATAKANA_TO_HIRAGANA_OFFSET);
    } else {
      out += ch;
    }
  }
  return out;
}

const DIGRAPHS = {
  きゃ: "kya", きゅ: "kyu", きょ: "kyo",
  しゃ: "sha", しゅ: "shu", しょ: "sho",
  ちゃ: "cha", ちゅ: "chu", ちょ: "cho",
  にゃ: "nya", にゅ: "nyu", にょ: "nyo",
  ひゃ: "hya", ひゅ: "hyu", ひょ: "hyo",
  みゃ: "mya", みゅ: "myu", みょ: "myo",
  りゃ: "rya", りゅ: "ryu", りょ: "ryo",
  ぎゃ: "gya", ぎゅ: "gyu", ぎょ: "gyo",
  じゃ: "ja",  じゅ: "ju",  じょ: "jo",
  びゃ: "bya", びゅ: "byu", びょ: "byo",
  ぴゃ: "pya", ぴゅ: "pyu", ぴょ: "pyo",
  ふぁ: "fa",  ふぃ: "fi",  ふぇ: "fe",  ふぉ: "fo",
  てぃ: "ti",  でぃ: "di",  うぃ: "wi",  うぇ: "we",  うぉ: "wo",
  ヴぁ: "va",  ヴぃ: "vi",  ヴぇ: "ve",  ヴぉ: "vo",
  しぇ: "she", じぇ: "je",  ちぇ: "che", つぁ: "tsa",
};

const MONOGRAPHS = {
  あ: "a", い: "i", う: "u", え: "e", お: "o",
  か: "ka", き: "ki", く: "ku", け: "ke", こ: "ko",
  さ: "sa", し: "shi", す: "su", せ: "se", そ: "so",
  た: "ta", ち: "chi", つ: "tsu", て: "te", と: "to",
  な: "na", に: "ni", ぬ: "nu", ね: "ne", の: "no",
  は: "ha", ひ: "hi", ふ: "fu", へ: "he", ほ: "ho",
  ま: "ma", み: "mi", む: "mu", め: "me", も: "mo",
  や: "ya", ゆ: "yu", よ: "yo",
  ら: "ra", り: "ri", る: "ru", れ: "re", ろ: "ro",
  わ: "wa", を: "o", ん: "n",
  が: "ga", ぎ: "gi", ぐ: "gu", げ: "ge", ご: "go",
  ざ: "za", じ: "ji", ず: "zu", ぜ: "ze", ぞ: "zo",
  だ: "da", ぢ: "ji", づ: "zu", で: "de", ど: "do",
  ば: "ba", び: "bi", ぶ: "bu", べ: "be", ぼ: "bo",
  ぱ: "pa", ぴ: "pi", ぷ: "pu", ぺ: "pe", ぽ: "po",
  ぁ: "a", ぃ: "i", ぅ: "u", ぇ: "e", ぉ: "o",
  ゃ: "ya", ゅ: "yu", ょ: "yo", ヴ: "vu",
  "、": ", ", "。": ". ", "？": "? ", "！": "! ",
  "「": "“", "」": "”", "・": " ", "（": " (", "）": ") ",
};

const LONG_VOWEL_MAP = { a: "ā", i: "ī", u: "ū", e: "ē", o: "ō" };

function convertChunkToRomaji(rawChunk) {
  // Handle common standalone particle tokens cleanly
  if (rawChunk === "は") return "wa";
  if (rawChunk === "へ") return "e";
  if (rawChunk === "を") return "o";

  // Pre-adjust common particle endings attached to punctuation or tokens
  let h = toHiragana(rawChunk);
  // Common particle sequences inside plain kana segments
  h = h
    .replace(/^は(?=、|$|\s)/g, "わ")
    .replace(/^には(?=、|$|\s)/g, "にわ")
    .replace(/^では(?=、|$|\s)/g, "でわ")
    .replace(/^へ(?=$|\s)/g, "え");

  let result = "";
  let i = 0;
  while (i < h.length) {
    const ch = h[i];
    const next = h[i + 1] || "";

    // Small tsu (geminate consonant)
    if (ch === "っ") {
      const pair = h.slice(i + 1, i + 3);
      const upcoming = DIGRAPHS[pair] || MONOGRAPHS[next] || "";
      if (upcoming) {
        result += upcoming.startsWith("ch") ? "t" : upcoming[0];
      }
      i += 1;
      continue;
    }

    // Long vowel mark (ー)
    if (ch === "ー") {
      const last = result[result.length - 1];
      if (LONG_VOWEL_MAP[last]) {
        result = result.slice(0, -1) + LONG_VOWEL_MAP[last];
      }
      i += 1;
      continue;
    }

    // Digraph
    const pair = h.slice(i, i + 2);
    if (DIGRAPHS[pair]) {
      result += DIGRAPHS[pair];
      i += 2;
      continue;
    }

    // Single kana
    if (MONOGRAPHS[ch] !== undefined) {
      let roma = MONOGRAPHS[ch];
      // Insert apostrophe after 'n' before vowel or y
      if (ch === "ん" && next && "あいうえおやゆよ".includes(next)) {
        roma = "n'";
      }
      result += roma;
      i += 1;
      continue;
    }

    // Pass through digits / Latin characters
    result += ch;
    i += 1;
  }

  // Smooth common long 'ou' -> 'ō'
  return result.replace(/ou/g, "ō").replace(/uu/g, "ū");
}

export function segmentsToRomaji(segments = []) {
  const parts = [];
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const src = seg.r || seg.t || "";
    if (!src) continue;
    // Detect particle は / へ when following a kanji/noun segment
    if (!seg.r && i > 0) {
      let adjusted = src;
      adjusted = adjusted
        .replace(/^は([、。]|$)/, "わ$1")
        .replace(/^は(?=[あ-ん一-龯])/, "わ")
        .replace(/^では/, "でわ")
        .replace(/^には/, "にわ")
        .replace(/^へ/, "え");
      parts.push(convertChunkToRomaji(adjusted));
    } else {
      parts.push(convertChunkToRomaji(src));
    }
  }
  return parts
    .join(" ")
    .replace(/\s+([,.?!])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/* ============================================================================
 * Smart Romaji / Foreign Name -> Katakana Auto-Transliterator
 * ========================================================================== */

const KATA_MAP = {
  // 3-char combos
  kya: "キャ", kyu: "キュ", kyo: "キョ",
  sha: "シャ", shi: "シ",   shu: "シュ", she: "シェ", sho: "ショ",
  cha: "チャ", chi: "チ",   chu: "チュ", che: "チェ", cho: "チョ",
  nya: "ニャ", nyu: "ニュ", nyo: "ニョ",
  hya: "ヒャ", hyu: "ヒュ", hyo: "ヒョ",
  mya: "ミャ", myu: "ミュ", myo: "ミョ",
  rya: "リャ", ryu: "リュ", ryo: "リョ",
  gya: "ギャ", gyu: "ギュ", gyo: "ギョ",
  bya: "ビャ", byu: "ビュ", byo: "ビョ",
  pya: "ピャ", pyu: "ピュ", pyo: "ピョ",
  tsu: "ツ",   dzu: "ヅ",
  pha: "ファ", phi: "フィ", phu: "フ",   phe: "フェ", pho: "フォ",
  tha: "タ",   thi: "ティ", thu: "トゥ", the: "テ",   tho: "ト",
  dha: "ダ",   dhi: "ディ", dhu: "ドゥ", dhe: "デ",   dho: "ド",
  bha: "バ",   bhi: "ビ",   bhu: "ブ",   bhe: "ベ",   bho: "ボ",
  kha: "カ",   khi: "キ",   khu: "ク",   khe: "ケ",   kho: "コ",
  gha: "ガ",   ghi: "ギ",   ghu: "グ",   ghe: "ゲ",   gho: "ゴ",
  // 2-char combos
  ka: "カ", ki: "キ", ku: "ク", ke: "ケ", ko: "コ",
  sa: "サ", si: "シ", su: "ス", se: "セ", so: "ソ",
  ta: "タ", ti: "ティ", tu: "トゥ", te: "テ", to: "ト",
  na: "ナ", ni: "ニ", nu: "ヌ", ne: "ネ", no: "ノ",
  ha: "ハ", hi: "ヒ", hu: "フ", he: "ヘ", ho: "ホ",
  fa: "ファ", fi: "フィ", fu: "フ", fe: "フェ", fo: "フォ",
  ma: "マ", mi: "ミ", mu: "ム", me: "メ", mo: "モ",
  ya: "ヤ", yi: "イ", yu: "ユ", ye: "イェ", yo: "ヨ",
  ra: "ラ", ri: "リ", ru: "ル", re: "レ", ro: "ロ",
  la: "ラ", li: "リ", lu: "ル", le: "レ", lo: "ロ",
  wa: "ワ", wi: "ウィ", wu: "ウ", we: "ウェ", wo: "ウォ",
  ga: "ガ", gi: "ギ", gu: "グ", ge: "ゲ", go: "ゴ",
  za: "ザ", zi: "ジ", zu: "ズ", ze: "ゼ", zo: "ゾ",
  ja: "ジャ", ji: "ジ", ju: "ジュ", je: "ジェ", jo: "ジョ",
  da: "ダ", di: "ディ", du: "ドゥ", de: "デ", do: "ド",
  ba: "バ", bi: "ビ", bu: "ブ", be: "ベ", bo: "ボ",
  pa: "パ", pi: "ピ", pu: "プ", pe: "ペ", po: "ポ",
  va: "ヴァ", vi: "ヴィ", vu: "ヴ", ve: "ヴェ", vo: "ヴォ",
  ca: "カ", ci: "シ", cu: "ク", ce: "セ", co: "コ",
  ng: "ン",
  // Vowels
  a: "ア", i: "イ", u: "ウ", e: "エ", o: "オ",
};

const TRAILING_CONSONANT = {
  b: "ブ", c: "ク", d: "ド", f: "フ", g: "グ", h: "",
  j: "ジ", k: "ク", l: "ル", m: "ム", n: "ン", p: "プ",
  q: "ク", r: "ー", s: "ス", t: "ト", v: "ヴ", w: "ウ",
  x: "クス", y: "イ", z: "ズ",
};

const INITIAL_LETTER_KATA = {
  a: "エー", b: "ビー", c: "シー", d: "ディー", e: "イー", f: "エフ",
  g: "ジー", h: "エイチ", i: "アイ", j: "ジェー", k: "ケー", l: "エル",
  m: "エム", n: "エヌ", o: "オー", p: "ピー", q: "キュー", r: "アール",
  s: "エス", t: "ティー", u: "ユー", v: "ブイ", w: "ダブリュー",
  x: "エックス", y: "ワイ", z: "ゼット",
};

export function romajiToKatakana(input = "") {
  const cleaned = String(input).trim();
  if (!cleaned) return "";
  // If already contains Katakana/Hiragana/Kanji, return as-is
  if (/[ァ-ヶぁ-ん一-龯]/.test(cleaned)) return cleaned;

  const words = cleaned.split(/[\s._-]+/).filter(Boolean);
  const convertedWords = words.map((rawWord) => {
    const w = rawWord.toLowerCase().replace(/[^a-z]/g, "");
    if (!w) return "";
    // Single initial letter like "K." or "C." -> ケー / シー
    if (w.length === 1 && INITIAL_LETTER_KATA[w]) {
      return INITIAL_LETTER_KATA[w];
    }

    let out = "";
    let i = 0;
    while (i < w.length) {
      // Double consonant (dd, tt, kk, pp, ss, bb, gg) -> ッ
      if (
        i + 1 < w.length &&
        w[i] === w[i + 1] &&
        !"aeiounmr".includes(w[i])
      ) {
        out += "ッ";
        i += 1;
        continue;
      }

      // Check 3-letter, 2-letter, 1-letter matches
      const tri = w.slice(i, i + 3);
      if (tri.length === 3 && KATA_MAP[tri]) {
        out += KATA_MAP[tri];
        i += 3;
        continue;
      }
      const bi = w.slice(i, i + 2);
      if (bi.length === 2 && KATA_MAP[bi]) {
        out += KATA_MAP[bi];
        i += 2;
        continue;
      }
      const uni = w[i];
      if (KATA_MAP[uni]) {
        out += KATA_MAP[uni];
        i += 1;
        continue;
      }
      // Single consonant followed by another consonant or end of word
      if (uni === "n" || uni === "m") {
        // 'm' before b/p -> ン
        if (uni === "m" && i + 1 < w.length && "bp".includes(w[i + 1])) {
          out += "ン";
        } else if (uni === "n") {
          out += "ン";
        } else {
          out += "ム";
        }
        i += 1;
        continue;
      }
      out += TRAILING_CONSONANT[uni] ?? "";
      i += 1;
    }
    return out;
  });

  return convertedWords.filter(Boolean).join("・");
}
