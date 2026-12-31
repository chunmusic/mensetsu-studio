# Deep Research & App Implementation Blueprint: Japanese Job Interview Prep Platform

> [!IMPORTANT]
> **Core Product Thesis:** Your uploaded materials reveal a high-retention, viral learning format—**ultra-clean, furigana-annotated Japanese job interview study cards** tailored for foreign job seekers aiming to work in Japan (especially SSW / *Tokutei Ginou*, *Ikusei Shuro*, part-time, and entry-level corporate candidates). Turning these static social-media images into an **interactive, personalized, voice-powered study & mock-interview app** with a built-in viral card exporter directly bridges one of the fastest-growing EdTech niches in Asia.

---

## 1. Material Forensics: What Your 7 Images Reveal

Inspecting all 7 uploaded screenshots uncovers **5 unique interview cards** (2 pairs of duplicates) plus critical behavioral and UX signals directly from the source format:

| # | Card Topic (JP / EN) | Source Files | Observed Social Engagement | Key Product Signal |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **5年後の目標** (Five-Year Career Goal) | Image 1 & 2 (dup) | 38 likes · **26 saves** · 16 shares | High save-to-like ratio (68%) — treated as reference material |
| 2 | **自己紹介 — Lama Buddha** (Self-Intro, Short) | Image 3 | 419 likes · **378 saves** · 58 shares | **90% save-to-like ratio**; real follower's name & age (23) |
| 3 | **自己紹介 — K.C. Saileja** (Self-Intro, Extended) | Image 4 | Personalized custom post (age 19, hobbies) | Proves massive demand for **personalized scripts** |
| 4 | **長所と短所** (Strengths & Weaknesses) | Image 5 & 6 (dup) | 443 likes · **510 saves** · 79 shares | **115% save-to-like ratio** (more saves than likes!) |
| 5 | **日本へ行きたい理由** (Reason for Going to Japan) | Image 7 | 98 likes · **84 saves** · 8 shares | Core visa/employer screening question for foreigners |

### Why These Materials Work (Preserve This DNA)
1. **Minimalist Editorial Clarity:** Crisp white card, single-column hierarchy (`Title + Furigana` → `Category Tag` → `Question JP/EN` → `Answer JP + Furigana` → `English Translation`). Zero clutter reduces cognitive overload for stressed N4–N3 learners.
2. **Strategic Politeness "Sweet Spot":** The Japanese answers intentionally blend approachable *Desu/Masu* (`なりたいです`, `身につけたいです`) with essential interview *Kenjougo* (humble honorifics like `申します`, `考えております`, `任せていただける`, `御社`). This is realistic for foreign candidates—polite enough to impress Japanese hiring managers without requiring N1 mastery.
3. **High-Intent "Cram Sheet" Psychology:** A >100% save-to-like ratio proves users aren't passively scrolling—they are **saving cards to memorize before an upcoming interview**.

### 6 Critical Gaps Your App Solves (Your Unfair Advantage)
1. **Static Images = Zero Listening or Speaking Practice:** Candidates memorize text visually, then freeze when a real Japanese interviewer asks the question at natural speed—or asks an unexpected follow-up (`深掘り質問`).
2. **Manual Personalization Bottleneck:** Followers have to beg creators in comments to make a card with *their* name (`Lama Buddha`, `K.C. Saileja`), age, hobbies, and target job. Your app generates a custom, katakana-transliterated script with accurate furigana in 3 seconds.
3. **Broken Ruby/Furigana Typography:** Notice spacing artifacts in the original images (`新 しい`, `協 力 しながら`, `考 えております`, `長所 と 短所`). Proper structured ruby rendering makes your app look 10× more professional.
4. **English-Only Translation Wall:** The largest populations preparing for Japanese interviews speak **Vietnamese, Indonesian, Nepali, Thai, Burmese, Tagalog, and Chinese**—not just English.
5. **Single Difficulty Tier:** An SSW food-processing candidate (JLPT N4 / JFT-Basic) needs simpler phrasing than an IT engineer or hotel staff candidate (JLPT N3–N2).
6. **Missing Non-Verbal & Procedural Etiquette:** In Japanese interviews (*mensetsu*), **how you knock, bow, enter, sit, ask for repetition, and exit** often weighs as heavily as your verbal answers.

---

## 2. Market Opportunity & Target Personas (2026–2029 Tailwinds)

Japan's demographic shortage is creating structural, multi-year demand for foreign worker interview prep:

### Verified Market Scale (MHLW & Immigration Services Agency Data)
- **Total Foreign Workers in Japan:** Reached a record **2,571,037** (as of Oct 2025, **+11.7% YoY**), with total foreign residents reaching **4.28 million** by mid-2026.
- **Specified Skilled Worker (特定技能 / SSW Type 1):** Surpassed **430,000–446,000+ residents** in 2026 across booming sectors:
  - Food Manufacturing (~102K / 133.5K cap)
  - Nursing Care / *Kaigo* (~81K / 126.9K cap)
  - Industrial Manufacturing (~63K / 199.5K cap — massive runway)
  - Construction (~52K / 76K cap)
  - Food Service (~49K / 50K cap) & Agriculture (~45K / 73.3K cap)
  - Newly opened Transport & Logistics sectors (Road & Rail) ramping up rapidly.
- **Major Catalyst — *Ikusei Shuro* (育成就労) Launch (April 1, 2027):** Replaces the legacy Technical Intern Training Program (~500K workers). Crucially, it **introduces regulated job mobility** (allowing workers to switch employers) and sets a combined **1.23 million foreign worker acceptance target through March 2029**. Job mobility means workers won't interview just once—they will interview **repeatedly** to upgrade jobs or transition to SSW Type 1 & Type 2.
- **Top Source Markets (Localization Priority):** Vietnam (~606K), China (~432K), Philippines (~261K), followed by rapidly growing pipelines from **Indonesia, Nepal, Myanmar, Thailand, and Sri Lanka**.

### 4 Core User Personas
1. **The SSW / *Ikusei Shuro* Applicant (Highest Volume — B2C & B2B):** Age 19–32, JLPT N5–N4 or JFT-Basic level, studying in Nepal/Vietnam/Indonesia/Thailand/Myanmar or already in Japan. Needs simple polite scripts, furigana, native audio shadowing, and industry-specific cards (Caregiving, Factory, Hospitality, Construction).
2. **The Student / Part-Time (*Baito*) & Vocational Applicant:** International students in Japan interviewing for *konbini*/restaurant part-time jobs, *senmon gakko*, or first *shinsotsu* roles.
3. **The Skilled Professional / Engineer (Higher ARPU — B2C):** Age 24–38, JLPT N3–N2, applying under Engineer/Specialist in Humanities visa. Wants deeper *Keigo* variants, resume-based follow-up drills, and realistic AI mock interviews.
4. **Sending Organizations (*送出機関*), Japanese Language Schools (*日本語学校*), & Registered Support Organizations (*登録支援機関*) (High-LTV — B2B):** Train cohorts of 50–1,000+ candidates per year. Their business revenue depends directly on **interview pass rates**.

---

## 3. Competitive Landscape & Market Gap Analysis

| Product / Competitor | Primary Audience | Strengths | Weaknesses / Your Opportunity |
| :--- | :--- | :--- | :--- |
| **Nihongo Interview (JFT GURU)** | Foreigners (N5–N1) | Furigana & romaji support, JLPT categorization, voice mode | Cluttered UX compared to minimalist editorial cards; weak script personalization & viral export |
| **JapaneseResume.com** | Foreign mid-career / N4–N1 | Resume-tailored AI mock interviews, Keigo error scoring | Web-first, geared toward white-collar resumes; less suited for SSW/entry-level memorization & offline mobile cramming |
| **Kachimen! (カチメン！) / AI面接対策** | Native Japanese *shuukatsu* grads | High-realism avatar, facial/tone scoring | 100% native Japanese UI, no furigana, no L1 translations, assumes native Keigo fluency |
| **PrepCue** | Foreign tech engineers | Technical bilingual prep, live captions | Narrow IT niche; ignores the massive SSW/hospitality/kaigo/manufacturing market |
| **Social Media Study Reels** (e.g., *Aasam Moktan Ikigai*) | Global N5–N3 learners | Ultra-clean visual design, bite-sized, huge organic reach | Zero audio shadowing, zero pronunciation feedback, static text, no personalization engine |

> [!TIP]
> **Your Winning Wedge ("Blue Ocean" Positioning):** Combine the **ultra-clean, viral minimalist card aesthetic** of social study reels with **instant personalization**, **pitch-accurate native audio shadowing**, **multi-L1 language packs (EN/TH/VI/NE/ID/MY)**, and **SSW/Ikusei Shuro + Corporate tracks**. Start as a study-card & speaking trainer (low friction, offline-capable), then upsell into live AI Mock Interviews!

---

## 4. Feature Architecture (MVP → V1.5 → V2)

### Phase 1: MVP — "Interactive Study Cards & Personal Script Studio"
*Focus: Immediate utility, ultra-fast load time, offline study, viral sharing.*
- **Smart Editorial Study Card:**
  - Exact minimalist hierarchy of your screenshots, upgraded with crisp toggles: `[Furigana ON/OFF]`, `[Romaji ON/OFF]`, `[Translation Language: EN / TH / VI / NE / ID / MY]`, and `[Level: N4 Simple | N3 Standard | N2 Business Keigo]`.
  - **Tap-to-Inspect Vocabulary:** Tapping any highlighted word (e.g., `貢献`, `責任感`, `報連相`) opens a bottom sheet with meaning, reading, Keigo type (Sonkeigo / Kenjougo / Teineigo), and example usage.
  - **Interviewer Intent Box ("Why they ask this"):** 2-line cultural tip explaining what Japanese recruiters actually listen for (e.g., stability, rule-following, humility, teamwork).
- **Personal Script Builder (Killer MVP Hook):**
  - Onboarding wizard asks: Name (auto-converts to accurate Katakana + editable), Age, Home Country, Target Visa/Track (SSW Caregiving, Food Service, Manufacturing, IT/Office, Student/Baito), 2 Hobbies, 2 Strengths, Target Years in Japan.
  - Dynamically injects user variables into **every applicable card** (`自己紹介`, `志望動機`, `長所と短所`, `5年後の目標`) with properly conjugated Japanese and verified furigana.
- **Native Audio & Shadowing Bar:**
  - High-clarity Japanese male & female business voices (`0.75x Slow`, `1.0x Natural`, `1.15x Fast`).
  - **Sentence-by-Sentence Highlight & Loop Mode:** Tap any single sentence to repeat it 3× with a silent pause gap (`Listen → Pause → Repeat` shadowing rhythm).
- **Interview Etiquette Visual Checklist (`面接マナー`):**
  - Interactive step-by-step cards for In-Person (`入室` → `着席` → `退室`, bowing angles 15°/30°/45°) and Online Zoom/Teams interviews (`オンライン面接` lighting, eye-level camera, mute etiquette) + emergency survival phrases (e.g., politely asking the interviewer to repeat slowly).
- **Viral Card Exporter (Organic Growth Engine):**
  - One tap exports the user's personalized card as a **crisp 9:16 PNG Study Wallpaper** or **printable PDF Cheat Sheet** (matching the exact beloved visual style of your screenshots) with a subtle app badge/QR code.

### Phase 2: V1.5 — "Pronunciation Coach & Drill Mode"
*Focus: Moving from reading to confident, muscle-memory speaking.*
- **Guided Pronunciation & Fluency Scoring:**
  - Users read their personalized script aloud; **Azure AI Speech Pronunciation Assessment (`ja-JP`)** scores Accuracy, Fluency, Completeness, and Prosody—highlighting exact words with dropped long vowels (`おんしゃ`, `しょうらい`), rushed pauses, or mispronounced kana.
- **Flashcard Memory & Blur Mode (Active Recall):**
  - Progressive hide modes: `Full Text` → `Keywords Only` → `Question Audio Only` (simulates a real interview prompt where you must answer without reading).
- **Follow-Up Question Trees (`深掘り質問`):**
  - Every core card unlocks 2–3 realistic follow-up questions Japanese interviewers ask next (e.g., after *Strengths & Weaknesses* → *"Can you give a concrete example from school or work?"*).
- **7-Day / 14-Day Interview Sprint Planner:**
  - User enters their real interview date → app builds a daily 15-minute spaced-repetition countdown plan.

### Phase 3: V2 — "Live AI Japanese Mock Interviewer & B2B Portal"
*Focus: High-margin subscription & institutional SaaS.*
- **Real-Time Voice AI Interviewer (Gemini Live API / OpenAI Realtime Mini):**
  - Choose interviewer persona: *Gentle HR Recruiter*, *Strict Factory Manager*, *Caregiving Facility Director*, or *Tech Lead*.
  - Conducts a full 5–10 minute Japanese interview from `失礼します` to `逆質問`, adapting difficulty dynamically to the candidate's JLPT level.
  - Generates a **Post-Interview Readiness Report (0–100)**: Keigo Accuracy, Clarity/Pacing, Answer Completeness, Cultural Fit, and rewritten improved Japanese sentences with furigana.
- **B2B School & Agency Dashboard (`送出機関・日本語学校向け`):**
  - Bulk student seats, teacher-assigned question packs, audio submission review, and shareable "Interview Readiness Certificates" for Japanese hiring employers.

---

## 5. Technical Architecture & Stack Recommendations

### System Architecture Overview

```mermaid
flowchart TD
    subgraph Client ["Client App (Flutter or Next.js PWA + Expo)"]
        UI["Minimalist Study Card UI + Custom Ruby Renderer"]
        LocalDB["Offline Storage (SQLite / IndexedDB)"]
        AudioPlayer["Sentence-Synced Shadowing Player"]
        Recorder["Voice Recorder (WAV/PCM 16kHz)"]
    end

    subgraph EdgeAPI ["Backend API (Supabase / FastAPI or Node.js)"]
        Auth["Auth & Multi-L1 Profiles"]
        ContentAPI["Content & Template Engine"]
        Personalizer["LLM Personalizer + Sudachi Furigana Pipeline"]
        Billing["Subscriptions & B2B Seat Licensing"]
    end

    subgraph MediaAI ["Cloud Storage & Speech/AI Services"]
        R2["Cloudflare R2 / S3 (Pre-generated MP3s + Card Assets)"]
        TTS["Google Cloud Neural2 / Azure Neural TTS"]
        PronEval["Azure AI Speech (ja-JP Pronunciation Assessment)"]
        LiveAI["Gemini Live API (Real-time Voice Mock Interview)"]
    end

    UI <--> LocalDB
    UI <--> ContentAPI
    ContentAPI --> Personalizer
    Personalizer --> TTS
    TTS --> R2
    AudioPlayer --> R2
    Recorder --> PronEval
    Recorder <--> LiveAI
    Client <--> Auth
    Client <--> Billing
```

### Platform Selection Guide

| Option | Best Choice If... | Furigana Rendering | Offline Support | Pros & Trade-offs |
| :--- | :--- | :--- | :--- | :--- |
| **Flutter (iOS + Android + Web)** *(Recommended for Mobile-First SEA/South Asia)* | Target users primarily study on budget/mid-range Android phones on commutes | Dedicated `ruby_text` / `WidgetSpan` inside `Text.rich` (clean wrapping, tap-per-word) | Excellent (`Drift`/SQLite + cached audio) | Single codebase, butter-smooth animations, native audio recording, great Play Store distribution |
| **Next.js (PWA) + Capacitor / React Native (Expo)** *(Recommended for Fastest Web + Viral Funnel)* | You want users to open shared links from TikTok/Facebook Reels instantly without installing an app | Native HTML `<ruby><rt>` on Web (flawless typography!); custom flex/WebView component on RN | Good (Service Worker / IndexedDB) | Zero-friction web onboarding ("Generate your 自己紹介 card in browser"), easy SEO, fast iteration |

> [!TIP]
> **Pragmatic Recommendation:** Build a **Next.js Web App** first for the **Viral Personal 自己紹介 Card Generator** (instant browser funnel from Facebook/TikTok/LINE links) backed by **Supabase**, while launching your core study/practice companion in **Flutter** (or wrap with Expo/Capacitor) sharing the exact same backend and JSON content schema!

### Engineering Japanese Furigana the Right Way
Never store raw HTML `<ruby>` strings or space-separated text as your source of truth. Instead:
1. **Store Structured Ruby Segments in JSON:** Every sentence is an array of atomic tokens (`{ "t": "仕事", "r": "しごと", "v": "vocab_shigoto" }` for kanji compounds; `{ "t": "では" }` for pure kana).
2. **Authoring-Time Pipeline:** Run curated content through **SudachiPy** (Mode B/C) or **Kuroshiro + Kuromoji** to auto-generate draft readings, followed by human/LLM verification for contextual edge cases (e.g., `日本` → `にほん` vs `にっぽん`, `行う` → `おこなう`, `御社` → `おんしゃ`, `一人` → `ひとり`).
3. **Runtime Personalization Safety:** When a user generates a custom sentence (e.g., custom hobby or work history), pass the LLM output through a backend **SudachiPy tokenizer** to guarantee clean, valid ruby tokens before returning it to the client.
4. **Typography CSS / Layout Rules:**
   - Use `Noto Sans JP` (clean modern UI) with optional `Shippori Mincho` (editorial card export).
   - Set generous `line-height: 2.2` (Web) or equivalent `strutStyle` (Flutter) so furigana never collides with the line above.
   - Set `user-select: none` on `<rt>` tags so copying Japanese text doesn't copy garbled hiragana readings.

### Audio, Speech & AI Cost Architecture (Keeping Margins Healthy!)

| Workload | Recommended Provider | Why | Cost Optimization Strategy |
| :--- | :--- | :--- | :--- |
| **Static Card Audio (TTS)** | **Azure Neural (`ja-JP-NanamiNeural` / `KeitaNeural`)** or **Google Cloud Neural2 / Chirp HD** | Crisp business prosody, SSML pause & speed control, accurate kanji readings | **Pre-generate once** and serve from **Cloudflare R2** (zero egress fees). Recurring cost ≈ **$0**. |
| **Personalized Script Audio** | Azure Neural / Google Cloud TTS | Fast, reliable katakana name & custom noun pronunciation | Generate on-demand, **hash & cache** per user script (limit free users to 3 regenerations). |
| **Shadowing / Pronunciation Scoring** | **Microsoft Azure AI Speech (Pronunciation Assessment `ja-JP`)** | Industry leader for Japanese phoneme, mora, fluency, and prosody scoring against reference text | Trigger only on explicit "Check My Pronunciation" taps; cap clips to 30–45 seconds. |
| **Live Voice Mock Interview (V2)** | **Gemini Live API** (primary) or **OpenAI Realtime Mini** | Native speech-to-speech low latency, natural barge-in, strong Japanese Keigo persona adherence, ~$0.015–$0.025/min effective cost | Reserve for **Pro subscribers / Interview Pass holders** with clear monthly minute quotas (e.g., 30–60 mins/mo) to guarantee >70% gross margin. |

---

## 6. Core Data Schema (Supabase / PostgreSQL)

```sql
-- 1. Core Curated Interview Cards
CREATE TABLE interview_cards (
  id TEXT PRIMARY KEY,                    -- e.g. 'core_five_year_goal'
  category TEXT NOT NULL,                 -- 'core', 'motivation', 'work_style', 'industry_kaigo', 'etiquette'
  visa_tracks TEXT[] NOT NULL,            -- ['ssw', 'ikusei', 'corporate', 'baito']
  difficulty_level TEXT NOT NULL,         -- 'N5_N4', 'N3', 'N2_N1'
  title_segments JSONB NOT NULL,          -- [{"t":"5年後","r":"ごねんご"},{"t":"の"},{"t":"目標","r":"もくひょう"}]
  subtitle_en TEXT NOT NULL,              -- 'FIVE-YEAR CAREER GOAL'
  question_segments JSONB NOT NULL,
  question_translations JSONB NOT NULL,   -- {"en":"...", "th":"...", "vi":"...", "ne":"...", "id":"..."}
  answer_variants JSONB NOT NULL,         -- {"N4": [...segments], "N3": [...segments], "N2": [...segments]}
  answer_translations JSONB NOT NULL,
  slots_supported TEXT[] DEFAULT '{}',    -- ['NAME_KATAKANA', 'AGE', 'HOBBY_1', 'INDUSTRY']
  interviewer_intent JSONB NOT NULL,      -- {"en": "Checking long-term retention...", "th": "..."}
  key_vocab JSONB NOT NULL,               -- [{"word":"貢献","reading":"こうけん","meaning":{"en":"contribution"},"keigo":false}]
  follow_up_questions JSONB DEFAULT '[]',
  audio_urls JSONB DEFAULT '{}',          -- {"N3_female": "https://cdn.../a.mp3", "N3_male": "..."}
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. User Profile & Personalization Slots
CREATE TABLE user_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id),
  native_lang TEXT DEFAULT 'en',          -- 'en', 'th', 'vi', 'ne', 'id', 'my', 'tl'
  name_original TEXT,
  name_katakana TEXT,                     -- e.g. 'ラマ・ブッダ'
  age INT,
  nationality TEXT,
  target_visa TEXT,                       -- 'ssw_kaigo', 'ssw_food', 'ikusei', 'engineer', 'baito'
  jlpt_level TEXT DEFAULT 'N4',
  hobbies TEXT[],
  strengths TEXT[],
  interview_date DATE
);

-- 3. Saved / Personalized User Scripts
CREATE TABLE user_scripts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  card_id TEXT REFERENCES interview_cards(id),
  custom_segments JSONB NOT NULL,
  custom_translation TEXT,
  custom_audio_url TEXT,
  mastery_level INT DEFAULT 0,            -- 0=new, 1=learning, 2=confident, 3=mastered
  best_pronunciation_score NUMERIC(5,2),
  next_review_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

---

## 7. UX/UI Design System (Elevating the Uploaded Aesthetic)

Keep the signature look that made these cards earn **510 saves on a single post**, upgraded to app-grade polish:
- **Color Palette ("Japanese Paper & Ink"):**
  - Light Surface (Paper): `#FAFAF7` (softer on eyes than stark `#FFFFFF`, evokes quality Japanese study stationery)
  - Card Surface: `#FFFFFF` with ultra-subtle border `#EAEAE4`
  - Primary Text (Sumi Ink): `#18181B`
  - Furigana Text: `#64748B` (subtle slate so base kanji stays scannable at a glance)
  - Brand Accent (Hanko Vermilion or Ai-Indigo): `#C53D2F` (action CTAs, active audio sentence highlight) + `#1E3A5F` (Keigo & etiquette badges)
  - Dark Mode ("Late-Night Cram Mode"): `#111317` background, `#1A1D24` card surface, `#F4F4F0` text.
- **Interaction Flow on a Study Card:**
  1. Top pill bar: `[N4 | N3 | N2]` + `[あ Furigana]` + `[EN/TH/VI]` + `[Customize ✨]`
  2. Sticky bottom **Shadowing Deck**: `[◀ Prev Sentence]` `[▶ Play / Loop]` `[0.8x]` `[🎙 Practice Speaking]` `[Export PNG ⬇]`

---

## 8. Monetization & Go-to-Market Strategy

### Hybrid B2C + B2B Revenue Model
Job-interview apps suffer from "happy churn" (once users get hired, they cancel!). Design your pricing around **short high-intent sprints** AND **institutional recurring revenue**:

| Tier | Pricing (PPP-Adjusted) | What's Included |
| :--- | :--- | :--- |
| **Free** | $0 | 10 core study cards (including your 5 starter topics), Furigana/Audio, 1 personalized `自己紹介` card export (with watermark), basic etiquette guide |
| **Interview Sprint Pass (14 Days)** | **$4.99** (SEA/South Asia) / **$9.99** (Japan/Global) | Full 50+ card library + all industry tracks, unlimited Personal Script customization, clean watermark-free PDF/PNG export, 200 Pronunciation checks, 20 mins AI Mock Interview |
| **Pro Monthly** | **$6.99/mo** (SEA) / **$14.99/mo** (Japan) | Everything + 60 mins/mo Live AI Mock Interviews + full follow-up drills + resume-to-script generator |
| **B2B School / Agency License** | **$3–$5 / student / month** (min. 30 seats) | White-label or co-branded access for *送出機関* (Sending Orgs), Japanese language centers, and *登録支援機関* + teacher dashboard & pass-rate analytics |

### Built-In Viral Growth Loop (Zero-CAC Acquisition)
1. **The "Custom 自己紹介 Card" Magnet:** Launch a free web page: *"Get your personalized Japanese Self-Introduction card with Furigana & Audio in 10 seconds."* Users enter name, age, hobbies → download the minimalist PNG study card (identical aesthetic to the viral Reels!) with a discreet footer: *"Practice with native audio at [YourApp].com"*.
2. **Short-Form Content Engine (Reels / TikTok / YouTube Shorts):** Auto-render 15-second vertical videos directly from your app's own card database (highlighting each Japanese phrase with synced native audio + English/Thai/Vietnamese/Nepali subtitles). Pin the web-tool link in comments!
3. **Community Seeding:** Share printable "Top 20 Japan Interview Cheat-Sheet PDFs" in Facebook groups for SSW/Tokutei Ginou applicants (Nepal, Vietnam, Indonesia, Thailand, Philippines, Myanmar) and LINE OpenChats.

---

## 9. 12-Week Implementation Roadmap

```mermaid
flowchart LR
    W1["Weeks 1–3: Foundation & Seed Content"] --> W2["Weeks 4–6: MVP App + Audio & Personalizer"]
    W2 --> W3["Weeks 7–9: Viral Card Export + Pronunciation Beta"]
    W3 --> W4["Weeks 10–12: AI Mock Interview + B2B Pilot"]
```

- **Weeks 1–3 (Content & Architecture):** Finalize 25–30 curated cards (starting with the library created in the companion artifact + JSON seed), validate all furigana via Sudachi + native Japanese reviewer, pre-generate neural TTS audio onto Cloudflare R2, set up Supabase schema.
- **Weeks 4–6 (MVP Build):** Build core Study Card reader (custom Ruby component, level switcher, tap-to-define vocab, sentence-loop audio player), Onboarding Personalizer (with Katakana name helper), and Etiquette Guide.
- **Weeks 7–9 (Growth & Speaking Loop):** Ship 1-tap PNG/PDF Study Card Exporter (launch viral TikTok/FB Reels funnel), integrate Azure Speech Pronunciation Assessment (`ja-JP`) for shadowing practice, add Thai/Vietnamese/Nepali/Indonesian translations.
- **Weeks 10–12 (Monetization & V2):** Launch 14-Day Interview Sprint Pass, ship Gemini Live API Mock Interviewer MVP (3 interviewer personas), and pitch 5–10 local Japanese language schools / sending agencies for a paid B2B pilot.

### Key Risks & Mitigations
- **Furigana / Keigo Hallucination in Personalized Scripts:** Mitigate by using structured template slots first (deterministic, 100% accurate), and only invoking LLM + Sudachi verification + constrained Keigo prompt templates for free-text edits.
- **Voice API Cost Overruns:** Always cache static TTS on CDN; enforce strict audio clip limits (45s max) on Azure Pronunciation checks and hard minute caps on Live Voice Mock Interviews.
- **Regional Payment Friction:** Many candidates in Nepal, Myanmar, Vietnam, or Thailand lack international credit cards. Support **Google Play / Apple IAP carrier billing**, local QR/wallets (PromptPay, MoMo, eSewa/Khalti via web checkout partners), and B2B school voucher codes.
