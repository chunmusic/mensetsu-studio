/**
 * exporter.js
 * High-DPI Canvas PNG Study Card Generator (1080x1920 Vertical Study Wallpaper / Reels format
 * or 1080x1440 Clean Study Sheet) with mathematically aligned Japanese Furigana!
 * Recreates and upgrades the iconic minimalist white editorial aesthetic from the user's materials.
 */

import { resolveSegments, resolveTranslationString } from "./japanese.js";

/**
 * Expand resolved segments into atomic layout units (kanji+ruby units stay unbreakable;
 * plain kana/punctuation breaks character-by-character so Japanese wraps naturally with zero weird gaps!).
 */
function toAtomicUnits(segments) {
  const units = [];
  for (const seg of segments) {
    if (seg.r) {
      units.push({ base: seg.t, ruby: seg.r });
    } else if (seg.t) {
      for (const ch of seg.t) {
        units.push({ base: ch, ruby: null });
      }
    }
  }
  return units;
}

/**
 * Measure and wrap Japanese ruby units cleanly into lines without splitting kanji compounds
 * and without starting a line with Japanese punctuation (kinsoku shori basic rule!).
 */
function layoutRubyLines(ctx, segments, maxWidth, baseFont, rubyFont) {
  const units = toAtomicUnits(segments);
  const noLineStart = new Set(["。", "、", "」", "）", "？", "！", "ー", "・"]);
  const lines = [];
  let line = [];
  let lineW = 0;

  for (const u of units) {
    ctx.font = baseFont;
    const baseW = ctx.measureText(u.base).width;
    let rubyW = 0;
    if (u.ruby) {
      ctx.font = rubyFont;
      rubyW = ctx.measureText(u.ruby).width;
    }
    const cellW = Math.max(baseW, rubyW) + (u.ruby ? 4 : 0);

    if (line.length > 0 && lineW + cellW > maxWidth && !noLineStart.has(u.base)) {
      lines.push(line);
      line = [];
      lineW = 0;
    }
    line.push({ ...u, baseW, rubyW, cellW });
    lineW += cellW;
  }
  if (line.length > 0) lines.push(line);
  return lines;
}

function drawRubyLines(ctx, lines, x, startY, { baseFont, rubyFont, baseSize, rubySize, lineHeight, color, rubyColor, showFurigana = true }) {
  let y = startY;
  for (const line of lines) {
    let cursorX = x;
    for (const u of line) {
      // Draw ruby centered cleanly above base kanji
      if (showFurigana && u.ruby) {
        ctx.font = rubyFont;
        ctx.fillStyle = rubyColor;
        const rx = cursorX + (u.cellW - u.rubyW) / 2;
        ctx.fillText(u.ruby, rx, y - baseSize - 6);
      }
      // Draw base text centered within its cell
      ctx.font = baseFont;
      ctx.fillStyle = color;
      const bx = cursorX + (u.cellW - u.baseW) / 2;
      ctx.fillText(u.base, bx, y);
      cursorX += u.cellW;
    }
    y += lineHeight;
  }
  return y;
}

/**
 * Word-wrap English / Thai translation text cleanly on Canvas.
 */
function wrapTextLines(ctx, text, maxWidth, font) {
  ctx.font = font;
  const paragraphs = String(text || "").split("\n");
  const lines = [];

  for (const para of paragraphs) {
    const words = para.split(" ");
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        // Fallback character wrap for long Thai strings without spaces
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = "";
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

/**
 * Render an interview card onto an offscreen high-DPI Canvas and return its PNG Data URL.
 */
export async function renderCardToPNG(card, {
  profile = {},
  lang = "en",
  showFurigana = true,
  theme = "light",
  format = "reel", // 'reel' (1080x1920) | 'sheet' (1080x1440)
} = {}) {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const W = 1080;
  const H = format === "reel" ? 1920 : 1440;
  const padX = 88;
  const contentW = W - padX * 2;

  const isDark = theme === "dark";
  const palette = isDark
    ? {
        bg: "#13161B",
        cardBg: "#1A1E26",
        ink: "#F4F4F0",
        sub: "#94A3B8",
        ruby: "#94A3B8",
        label: "#E2E8F0",
        divider: "#2B313D",
        accent: "#E05A47",
      }
    : {
        bg: "#FFFFFF",
        cardBg: "#FFFFFF",
        ink: "#141416",
        sub: "#52525B",
        ruby: "#52525B",
        label: "#18181B",
        divider: "#E4E4E7",
        accent: "#C53D2F",
      };

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // Fill background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top editorial accent bar
  ctx.fillStyle = palette.accent;
  ctx.fillRect(padX, 64, 72, 6);

  const jpFamily = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';
  const latinFamily = '"Inter", "Noto Sans Thai", "Noto Sans JP", sans-serif';

  let y = 160;

  // 1. Title with Furigana
  const titleSegs = resolveSegments(card.title.segments, profile, card.slot_defaults);
  const titleBaseFont = `700 58px ${jpFamily}`;
  const titleRubyFont = `500 22px ${jpFamily}`;
  const titleLines = layoutRubyLines(ctx, titleSegs, contentW, titleBaseFont, titleRubyFont);
  y = drawRubyLines(ctx, titleLines, padX, y, {
    baseFont: titleBaseFont,
    rubyFont: titleRubyFont,
    baseSize: 58,
    rubySize: 22,
    lineHeight: 92,
    color: palette.ink,
    rubyColor: palette.ruby,
    showFurigana,
  });

  // 2. Subtitle + Personalized Tag
  const customOwner = card.slots_supported?.includes("NAME_KATAKANA") && profile.name_en
    ? ` | ${profile.name_en.toUpperCase()}`
    : ` | ${card.jlpt_level}`;
  ctx.font = `600 22px ${latinFamily}`;
  ctx.fillStyle = palette.sub;
  ctx.fillText(`${card.title.subtitle_en}${customOwner}`, padX, y - 20);
  y += 40;

  // 3. QUESTION Section
  ctx.font = `700 21px ${latinFamily}`;
  ctx.fillStyle = palette.label;
  ctx.fillText("QUESTION", padX, y);
  y += 58;

  const qSegs = resolveSegments(card.question.segments, profile, card.slot_defaults);
  const qBaseFont = `600 34px ${jpFamily}`;
  const qRubyFont = `500 15px ${jpFamily}`;
  const qLines = layoutRubyLines(ctx, qSegs, contentW, qBaseFont, qRubyFont);
  y = drawRubyLines(ctx, qLines, padX, y, {
    baseFont: qBaseFont,
    rubyFont: qRubyFont,
    baseSize: 34,
    rubySize: 15,
    lineHeight: 62,
    color: palette.ink,
    rubyColor: palette.ruby,
    showFurigana,
  });

  const qTransText =
    lang === "th"
      ? card.question.translations.th || card.question.translations.en
      : card.question.translations.en;
  const qTransFont = `400 24px ${latinFamily}`;
  const qTransLines = wrapTextLines(ctx, qTransText, contentW, qTransFont);
  ctx.font = qTransFont;
  ctx.fillStyle = palette.sub;
  for (const tl of qTransLines) {
    ctx.fillText(tl, padX, y - 10);
    y += 34;
  }

  // Divider
  y += 12;
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(W - padX, y);
  ctx.stroke();
  y += 48;

  // 4. JAPANESE ANSWER Section
  ctx.font = `700 21px ${latinFamily}`;
  ctx.fillStyle = palette.label;
  ctx.fillText("JAPANESE ANSWER", padX, y);
  y += 60;

  // Adapt font size cleanly for longer scripts (like Detailed Self-Intro)
  const totalAnswerChars = card.answer.paragraphs_plain_jp.join("").length;
  const ansBaseSize = totalAnswerChars > 190 ? 29 : 34;
  const ansRubySize = totalAnswerChars > 190 ? 13 : 15;
  const ansLineH = totalAnswerChars > 190 ? 54 : 64;
  const ansBaseFont = `500 ${ansBaseSize}px ${jpFamily}`;
  const ansRubyFont = `500 ${ansRubySize}px ${jpFamily}`;

  for (const paraSegs of card.answer.paragraphs_segments) {
    const resolvedPara = resolveSegments(paraSegs, profile, card.slot_defaults);
    const pLines = layoutRubyLines(ctx, resolvedPara, contentW, ansBaseFont, ansRubyFont);
    y = drawRubyLines(ctx, pLines, padX, y, {
      baseFont: ansBaseFont,
      rubyFont: ansRubyFont,
      baseSize: ansBaseSize,
      rubySize: ansRubySize,
      lineHeight: ansLineH,
      color: palette.ink,
      rubyColor: palette.ruby,
      showFurigana,
    });
    y += 14;
  }

  // Divider
  y += 6;
  ctx.strokeStyle = palette.divider;
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(W - padX, y);
  ctx.stroke();
  y += 48;

  // 5. TRANSLATION Section
  const transLabel = lang === "th" ? "THAI TRANSLATION (คำแปลภาษาไทย)" : "ENGLISH TRANSLATION";
  ctx.font = `700 21px ${latinFamily}`;
  ctx.fillStyle = palette.label;
  ctx.fillText(transLabel, padX, y);
  y += 40;

  const transParas =
    lang === "th"
      ? card.answer.translations.th || card.answer.translations.en
      : card.answer.translations.en;

  const transFontSize = totalAnswerChars > 190 ? 22 : 24;
  const transFont = `400 ${transFontSize}px ${latinFamily}`;
  ctx.font = transFont;
  ctx.fillStyle = palette.sub;

  for (const tp of transParas) {
    const resolvedTp = resolveTranslationString(tp, profile, card.slot_defaults, lang);
    const lines = wrapTextLines(ctx, resolvedTp, contentW, transFont);
    for (const l of lines) {
      if (y > H - 110) break;
      ctx.fillText(l, padX, y);
      y += transFontSize + 12;
    }
    y += 14;
  }

  // 6. Subtle Editorial Footer
  ctx.strokeStyle = palette.divider;
  ctx.beginPath();
  ctx.moveTo(padX, H - 92);
  ctx.lineTo(W - padX, H - 92);
  ctx.stroke();

  ctx.font = `600 20px ${latinFamily}`;
  ctx.fillStyle = palette.sub;
  ctx.fillText("MENSETSU STUDIO  ·  Japanese Interview Prep Cards", padX, H - 48);

  ctx.font = `600 20px ${jpFamily}`;
  ctx.fillStyle = palette.accent;
  const rightTag = "面接練習カード";
  const rightW = ctx.measureText(rightTag).width;
  ctx.fillText(rightTag, W - padX - rightW, H - 48);

  return canvas.toDataURL("image/png");
}

export function triggerPNGDownload(dataUrl, filename = "mensetsu-study-card.png") {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
