> Status: Phase A (learn and track) is built: Studio, video player with honest watch time, My training, assignments with due dates, training dashboard.
> Phase B (AI tests) is built: Sarvam transcription (or pasted captions), chapters, AI-drafted ASK questions with owner approval, the 5-question video check, the timed module test graded on the server, badges, targeted rewatch, lockout with owner reset, and most-missed questions. Needs `SARVAM_API_KEY` and Anthropic credit to run the AI parts.
> Phase C (rewards) is built: points ledger (every point has a reason; only the owner can add or take away, with a reason), badges, career levels with "review due" (the app never changes pay), module and path certificates as PDF with a code like `APT-ACD-2026-0042-7AB2`, a public check page at `website/verify.html` (edge function `certificate`), and the Transparency Centre with training, points and work numbers side by side.
>
> Phase D (help and pace) is built: Ask the Academy (Claude answers only from the path's transcripts and FAQ and links to the minute in the video; otherwise the question waits under "Questions to answer" for the path manager or owner, whose reply can be saved to the FAQ), most-asked videos, time each person takes per module against the middle value, training alerts on Today (computed live from progress, no schedule), and four Business Brain training tools (progress, scoreboard, time, weak spots). Set `ACADEMY_ASK_MODEL` in Supabase secrets to answer doubts on a cheaper model.

# A P Technologies Academy: training, tests, certificates and transparency inside Control Centre

## Context
Amol wants one place where every person learns their position: videos and courses per role, tests made from those videos, scores everyone can see, and rewards that feed increments and promotions. Hiring is handled elsewhere. This plan covers training and assessment only.

Two kits were studied:
- **Eternal Bonds LMS** is built on Supabase, like Control Centre. We reuse its ideas:
  - hidden correct answers through column grants
  - grading only on the server
  - every attempt kept
  - watch progress
  - badges, certificates and streaks
- **BuildOur LMS** runs on Next.js, Express and Prisma. We reuse:
  - "needs attention" rules
  - sticky completion at 90%
  - the admin reports layout

Neither is copied wholesale. Both use stacks different from ours, and neither has transcripts, ASK tests, pace alerts or AI answers.

The 10 screen designs were sent with this plan:
- My Training
- Lesson player
- Test
- Passed
- Not passed
- Certificate
- Transparency Centre
- Ask the Academy
- Owner dashboard
- Studio

The build follows those designs, in Style D. Nothing is built until this plan is approved.

---

## 1. How it works for each person

| Who | What they do |
|---|---|
| **Employee** | Opens **Academy** and sees their path, for example the Sales Executive path. Watches each video. After each video: a 5-question check. After each module: a 20-question test out of 100. Earns points and badges, gets a certificate, and asks doubts. |
| **Manager** | Sees their people's progress, gets alerts for anyone behind, and answers questions the system could not. |
| **Owner (Amol)** | In **Studio**: uploads videos, approves AI-made questions, sets scoring rules. On the **dashboard**: sees everyone's scores, pace, time spent and weak topics. |
| **Everyone** | **Transparency Centre**: everyone's training scores, badges, points and KRA/KPI numbers, side by side. |

## 2. Videos and transcription
- **Two ways to add a video:**
  1. **Upload the file.** It is stored privately in Supabase Storage. Playback uses short-lived signed links, so only logged-in staff can watch.
  2. **Paste a YouTube link**, set to *unlisted*.
  - Caution: anyone with an unlisted link can watch. Use YouTube only for content that is not secret.
- **Transcription:** Claude cannot listen to audio, so a speech-to-text service turns speech into timed text.
  - **Recommended: Sarvam AI.** It is made in India for Hindi, Marathi and English mixed in one sentence, which is how factory and sales videos sound. It needs one more API key, which Amol saves in Supabase Secrets himself, never in chat.
  - YouTube does not let servers download its videos. So for a YouTube video, Amol either uploads the same file once for transcription only, or pastes the captions from YouTube Studio. Studio offers both.
- Claude then cleans the transcript into short chapters with timestamps. The player shows these chapters.

## 3. Questions with the ASK formula
- For each video, Claude drafts a **bank of about 15 questions** from the transcript and the position's KRAs:
  - **Knowledge (about 8):** facts from the video. *"GFRP is about how much lighter than steel?"*
  - **Skill (about 4):** applying it. *"A contractor says steel is half the price. What do you say first?"*
  - **Attitude (about 3):** situations with partial marks. Best answer 5, okay answer 2, wrong 0. *"Customer is rude about price. You…"*
- Every question stores the **timestamp it came from**. This drives "rewatch 6:10–7:05" after a mistake.
- **Nothing goes live until Amol approves it** in Studio (Approve, Edit, Reject, Draft 5 more). Questions with a wrong fact never reach staff.
- Each attempt draws a fresh random set from the bank, so people cannot pass by sharing answers.
- **Recommendation: 5 questions per video, not 10.** Five are enough to check attention. Ten after every 10-minute video tires people and slows the path. The real test comes at the module end.

## 4. Scoring rules (all editable per module in Studio)

| Rule | Default |
|---|---|
| Video check | 5 questions, pass 4 of 5. Unlimited retries, but only after rewatching the missed part. |
| Module test | 20 questions = 100 marks |
| Pass mark | 70 / 100 |
| ASK mix | Attitude 20, Skill 30, Knowledge 50 |
| Attempts | 3, with 24 hours between attempts |
| Time limit | 30 minutes |
| If not passed | Rewatch only the missed parts (or the whole module, as set) before the next attempt opens |
| After 3 fails | Locked. The manager or owner gets an alert and can reset it after a talk. |
| Badges by score | Silver 70–79, Gold 80–89, Diamond 90+ |

- Grading happens **on the server only**. Correct answers are never sent to the phone, so they cannot be found by inspecting the app. This follows Eternal Bonds' pattern.
- Each result shows the score and the A, S and K split. Example: A 18/20, S 24/30, K 44/50.

## 5. Honest watch tracking
- The app counts **unique seconds actually watched**. Skipping forward, playing at 4x speed or replaying one part does not add up. Time counted can never exceed real time passed.
- The video check opens at **90% watched**.
- **Hours learned** and **average time per module** come from this real watch time plus test time. So when someone says "it takes too long", you can compare their time with the module average.

## 6. Points, levels and increments
- **Points ledger.** Every point has a reason and a date, and nothing can be quietly edited.

  | Event | Points |
  |---|---|
  | Video finished | 10 |
  | Video check passed | 10 |
  | Module passed | 100 |
  | Passed on first try | 25 |
  | Finished before the due date | 10 |

- **Career levels**, set by Amol. For example: Trainee → Executive at 500 points plus path complete → Senior at 1,500 points plus Gold average.
- Increments stay Amol's decision. The app shows **"eligible for review"**; it never changes salary by itself.
- Badges (Silver, Gold, Diamond) appear on the person's profile, the leaderboard and the certificate.

## 7. Certificates
- When a path or module is complete, the app makes a PDF certificate with:
  - the name
  - the path
  - the score and badge
  - the date
  - Amol's name
  - a code like `APT-ACD-2026-0042`
- It reuses the existing PDF tool in `app/src/lib/cert-pdf.ts`, which is built on expo-print.
- A small public page on the website checks the code, so a certificate can be verified.

## 8. Transparency Centre
- Everyone sees everyone's:
  - training progress
  - scores and badges
  - points and level
- Next to that, each person's **KRA/KPI numbers that Control Centre already records**:
  - calls, connected calls, quotes and orders, from `team_results`
  - tasks done on time
  - day reports sent
- Motivating lines such as *"Diamond is 4 points away"*, and a weekly scorecard.
- **Private, never shown:** salary, individual wrong answers, and the questions a person asked.

## 9. Ask the Academy (FAQ)
- Staff type a doubt. Claude answers **only from that path's transcripts** and cites the video and time: *"See Module 3, Lesson 2 at 6:10"*.
- If the answer is not in the videos, Claude says so. The question then goes to the **manager, or to Amol**, under "Questions to answer".
- Their reply goes back to the person and is added to the FAQ, so it is answered automatically next time.
- A **most-asked list** shows Amol which topic needs a better video.

## 10. Pace and participation
- Each person's path gets a due date per module. Amol sets the dates, or the app spreads them from a start date.
- Status for each person:

  | Status | Meaning |
  |---|---|
  | **Ahead** | Ahead of the due dates |
  | **On track** | Keeping pace |
  | **Behind** | Below the required pace |
  | **Stalled** | No learning in 3 days |
  | **Overdue** | A due date has passed |
  | **Needs help** | Failed twice |

- Behind or Stalled triggers an alert to the manager and to Amol. Alerts show on the home screen, like the existing money alerts.
- **Owner dashboard:**
  - people sorted by who needs attention first
  - each module's pass rate, average and median hours
  - the most-missed questions, which show what to teach better

## 11. Managers
- Each path has a **manager**. For example: Sales path → Amol until a sales head exists.
- An optional `reports_to` on each team member lets alerts and escalated questions reach the right person.

---

## Technical design (for the build)

**Database** (one new migration, `supabase/migrations/2026121xxxxxxx_academy.sql`, with RLS on every table)

Content:
- `academy_paths`: one per position. Holds the role and the manager.
- `academy_modules`: holds the scoring rules as columns, with the defaults above.
- `academy_lessons`: the video source (storage or YouTube), duration, status (uploaded, transcribed, review, live) and order.
- `academy_transcripts`: segments with start and end times, plus chapters.

Questions:
- `academy_questions`: ASK type, source start and end, difficulty, status (draft, approved, rejected).
- `academy_options`: `points` and `is_correct` are **hidden with a column grant**, as in Eternal Bonds `20260924150000_quizzes.sql`.

Learning and results:
- `academy_assignments`: person to path, with start date, due dates and status.
- `academy_watch`: per person and lesson. Holds the merged watched ranges, unique seconds and last position.
- `academy_attempts` and `academy_attempt_answers`: the score, the A, S and K split, and passed or not.
- `academy_points` (ledger), `academy_badges`, `academy_certificates`, `academy_levels`.
- `academy_faq`: question, answer, source (AI, manager or owner), status, and who asked.

**Server functions, in SQL**
- Grading runs only in security-definer functions that use `auth.uid()`:
  - `academy_start_attempt`
  - `academy_submit_attempt`
  - `academy_record_watch`
- These enforce attempts, cooldown, time limit, the rewatch rule, points and badges in one place.
- Read views for the dashboard, the Transparency Centre and pace status follow the pattern of the existing `brain_*` and `team_results` functions.

**Edge Function `academy`** (Deno), following `supabase/functions/brain/*` and reusing `_shared/common.ts`:
- `transcribe`: Sarvam AI, then Claude cleans the text into chapters.
- `draft_questions`: Claude builds the ASK bank from the transcript, the position's KRAs and the Brain business profile.
- `ask`: the FAQ. The path's transcripts are held in Claude's prompt cache, so answers stay fast and cheap.
- `pace_scan`: runs daily and creates the alerts.
- It uses the same Claude key as the Business Brain, `ANTHROPIC_API_KEY`, plus a new `SARVAM_API_KEY`.

**App** (Expo Router, Style D, same components as the CRM):
- New **Academy** tab, `app/src/app/(tabs)/academy/`. Screens:
  - My Training
  - Lesson player
  - Video check
  - Module test
  - Result
  - Certificate
  - Ask
  - Transparency Centre
- **Owner and manager screens** under More and the sidebar:
  - Training dashboard
  - Studio (paths, videos, question review, scoring rules)
  - Questions to answer
  - Levels
- New files:
  - `app/src/lib/academy-queries.ts`
  - a player component using expo-video for uploads and the YouTube iframe API for YouTube links
- Changes to existing files:
  - `app/src/lib/database.types.ts`
  - `app/src/constants/nav.ts`
  - `app/src/app/(tabs)/_layout.tsx`
  - `app/src/app/(tabs)/index.tsx` (home alerts)
- The Business Brain gets read tools for training, such as "who is behind in training?", in `supabase/functions/brain/tools/`.

**Cost estimate, for a 10-minute video:**
- transcription: about ₹10–15
- questions: about ₹5–10, one time
- each FAQ answer: under ₹1–2

## Build phases (each one is usable on its own, shown to you before the next)

**A. Learn and track**
- Studio: paths, modules, upload or YouTube, manual questions
- player with honest watch tracking
- My Training
- assignments and due dates
- owner dashboard: progress and hours

**B. AI tests**
- transcription
- AI-drafted ASK questions
- the approve screen
- video check and module test with all scoring rules
- targeted rewatch

**C. Rewards**
- points, badges, levels
- certificates with a verify code
- Transparency Centre with KPIs

**D. Help and pace**
- Ask the Academy with escalation
- pace alerts
- average-time analytics
- Business Brain training tools

## Verification
- **SQL:** each grading and watch function is tested inside a transaction that is rolled back, so no test data reaches the live database. Tests cover:
  - pass and fail
  - cooldown
  - lockout after 3 tries
  - hidden answers: a staff account cannot read `is_correct`
  - fake watch time is rejected
- **Edge function:** Deno unit tests with sample transcripts. The Claude and Sarvam calls are mocked, as in `brain_test.ts`.
- **App checks:** `npx tsc --noEmit` and `npx expo lint`. Every screen is shot with Playwright against a mocked Supabase, compared with the 10 designs and sent to you.
- **Security:** the Supabase security advisor shows no new warnings.
- **Live check:** after deploy, Amol uploads one real short video and runs the full loop. Upload, transcript, approve, watch, check, test, certificate.

## Decisions (defaults chosen; tell me to change any)
1. **Hosting:** upload to Supabase Storage for private videos, plus YouTube unlisted for non-secret ones.
2. **Transcription:** Sarvam AI. You save `SARVAM_API_KEY` in Supabase Secrets.
3. **Questions:** 5 per video, 20 per module test, pass 70, ASK 20/30/50, 3 attempts, 24 h wait.
4. **Manager:** you, for every path, until you name others.
5. **Transparency:** training plus KPIs are visible to all. Salary and individual answers stay private.
6. **Levels:** Trainee, Executive and Senior thresholds as in section 6. You can edit them later.
