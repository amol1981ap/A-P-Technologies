# A P Technologies — Hiring System plan (for approval)

Status: **PLAN ONLY — nothing is built until Amol approves.** Built phase by phase, each phase shown
(screens + plain explanation) before the next starts.

Source studied: the "Hiring Bible Starter" kit (Grateful World Ventures example): 8 role bibles,
candidate pages, the values ("culture") assessment and its server-side scoring, the Level-2
topgrading interview, the HR offer package, onboarding playbooks, database and dashboard.

---

## 1. Where it lives (decision)

The kit's own notes ask for this to be **a separate Hiring segment inside the existing system,
not mixed with the rest**. Control Centre and the website already run on our own hosting (Vercel
projects `control-centre` and `ap-technologies`) with one Supabase database, so hiring goes there:

| Part | Where | Who sees it |
|---|---|---|
| **Hiring desk** (pipeline, candidates, live interview scoring, bibles, offers) | Control Centre, new **Hiring** section | Owner (+ anyone Amol makes an interviewer) |
| **Careers page, job pages, apply form, values test** | Our website (`/careers`) | The public / candidates |
| **Reference library** (the kit's 8 example SOPs, untouched) | Control Centre › Hiring › Reference library + `hiring-reference/` folder | Owner only |
| Data | Same Supabase project, own tables (all named `hiring_*`) | Locked by row rules |

Kept separate in code: `app/src/app/(tabs)/hiring/*`, `app/src/lib/hiring/*`,
`supabase/functions/hiring*`, `supabase/migrations/*_hiring_*.sql`, `website/careers/*`,
`docs/hiring/*`, `hiring-reference/*`. Nothing in Sales, Orders, Factory, Money or Academy changes
except two links: a hired person gets a Control Centre login and an Academy path.

**Two deliberate improvements over the kit**
1. **Candidate data is private.** In the kit, the interview tables are readable and writable by
   anyone on the internet (phone numbers included). Ours: candidates never touch tables directly;
   the public form goes through a checked server function, and only the owner/interviewers can read.
2. **One question bank, not one 150 KB file per role.** The kit copies the universal questions into
   every role's HTML. Ours stores the universal part once and only the position-specific part per
   position — so changing a value question updates every position, and a new position is a form to
   fill in, not new code.

---

## 2. What is UNIVERSAL — applied exactly as the kit has it

These are the same, word for word, in all 8 kit bibles. We apply them as-is (only the company name
and a one-line "why this matters here" note per position change).

### 2.1 The WVRS scoring method (Level 1 call)
- Every answer scored **1–5** (5 = top ~10% of people at this pay level).
- **Weights** — Experienced: Will 30 · Values 25 · Results 25 · Skills 20.
  Fresher: Will 35 · Values 25 · Results 25 · Skills 15.
- Rule of thumb: *Will first, then Values, then Results, Skills last — skills can be trained, drive
  and character cannot.*
- **Bands:** A ≥ 80 → proceed to Level 2 · B 65–79 → hold, owner decides · C < 65 → reject warmly.
- **Gates (auto-reject whatever the total):** Will < 50% · Values < 50% · Integrity (V1) = 1 ·
  Accountability (V2) = 1 · any position-specific knockout ticked.

### 2.2 The 8 universal questions (asked in every position)
| Code | Area | Question (short) | Knockout |
|---|---|---|---|
| W1 | Will | Something about to go wrong that is "not your job" — what do you do? | |
| W2 | Will | Everything going wrong at once, 4 hours left — how do you manage yourself? | |
| W3 | Will | Something you built/learned/organised that nobody asked you to | |
| V1 | Values | A time you reported something uncomfortable when silence was easier | **KO if 1** |
| V2 | Values | A real mistake with a real consequence — what did you do? | **KO if 1** |
| V3 | Values | A time doing the right thing cost you something | |
| R1 | Results | Proudest achievement, with numbers | |
| R2 | Results | "When we call your last two managers, what will they rate you 1–10?" (the truth serum) | |

Each comes with the kit's *ideal answer* points and *red flags*, shown on screen during the call.

### 2.3 The values test (candidate does it online before the call)
- **10 forced-choice blocks** — 4 statements each, pick *most like me* and *least like me*. Each block
  hides one on-values answer and one polished trap. Themes: excellence above the brief, fix first,
  credit the doers, teach a teammate, team win over visibility, stretch, customer first, fix broken
  things, learn new tools early, humility.
- **3 written answers** — fell short of your own standard; disagreement with someone senior;
  something you are not yet good at and what you did about it in 30 days.
- 90 seconds per block, 4 minutes per written answer.
- **Anti-cheat:** full screen; leaving the window ends the test; paste blocked; typing rhythm
  checked (paste-shaped chunks, too few keystrokes, inhuman speed). → integrity CLEAN / REVIEW /
  SUSPECT.
- **Scored on the server** so the answer key never reaches the candidate's phone.
- Verdicts: ADVANCE (strong fit) · BORDERLINE (read the written answers) · DECLINE.
- *Optional customisation* (your call): reword 2–3 situations into factory/site language while
  keeping the same key; offer the test in **Hindi and Marathi** for shop-floor roles.

### 2.4 Level 2 — Topgrading career walk (owner's interview)
Walk every job from earliest to latest (fresher: school, college, internship, projects). Per job:
what were you hired to do and what did you deliver · proudest · low points and mistakes · your boss,
highs and lows · *"how will your boss rate you 1–10 when we call?"* Each job tagged A / B / C,
weighted score (Will 35 · Values 30 · Results 35), and an **integrity override** that forces C if
the candidate is caught in a lie.

### 2.5 Process rules that carry over unchanged
- **Never say a salary number first** — the 4-step salary script (ask first; note without reacting;
  if pushed, describe the structure; compare to the range internally). Numbers only at Level 2.
- **Trial tasks:** ask consent first, 24-hour deadline, refusal = disqualified, scored in 5 yes/no groups.
- **Decision framework:** Proceed / Hold / Reject, with the kit's warm post-call scripts.
- **Talent pool:** good "not now" candidates kept and re-contactable; duplicates merged by phone.
- **Offer package:** offer letter, appointment letter, NDA, joining KYC form, document checklist.
- **First-week onboarding:** a day-by-day plan per position (we plug it into the Academy).
- **Sourcing discipline:** all channels active at once; filter by how the application itself is written.

---

## 3. What is CUSTOMISED — per position, from you

The kit customises exactly these parts per role, and so will we:

1. Role in one sentence + 4–5 ownership areas (job description)
2. Requirements and **hard filters** (e.g. lives within X km of the factory, two-wheeler, shift work, ITI)
3. Pay range, variable pay, where the range flags "too high"
4. Sourcing channels for that role
5. **Skills questions S1–S8** with ideal answers and red flags (the technical part)
6. A position knockout if any (the kit's sales role auto-rejects anyone whose first move is a discount)
7. Level 2 test: live **role play** (sales), **written task** (office roles) or **practical test** (factory)
8. The 5 pass/fail groups for that test
9. First-week plan + which Academy path they join
10. Who interviews (L1 and L2)

### Proposed positions for A P Technologies (please confirm / change)
| # | Position | Closest kit example to adapt | Level 2 test |
|---|---|---|---|
| 1 | **Sales Executive** (B2B — contractors, builders, dealers, government) | Mulberry BDE (sales) | Live role play: "steel is cheaper", "my engineer doesn't trust GFRP" |
| 2 | **Production Supervisor / Floor Manager** | Mulberry Project Manager (operations) | Practical: plan a shift, handle a breakdown |
| 3 | **Production Operator** (pultrusion line) | — (new; built from the universal core) | Practical on the line, supervised |
| 4 | **Quality / Lab Technician** | IPC Backend Ops (process discipline) | Practical: run and record a batch test |
| 5 | **Despatch & Stores Executive** | IPC Backend Ops | Practical: plan a despatch, reconcile stock |
| 6 | **Accounts & Admin Executive** | Executive Assistant | Written task: payment follow-up email + GST sheet check |
| 7 | **Digital Marketing / Ads Executive** | Marketizers Media Buyer (applies almost as-is) | Diagnose a live Meta campaign |
| 8 | **HR Executive** | HR Executive (applies almost as-is) | Written email task |

### Samples so you can see what "technical questions" look like
*From the kit (wedding sales):* "The couple says your package is too expensive — what is the
first thing you say back?" (auto-reject if the first move is a discount).
*From the kit (operations PM):* "An advance just came in for a wedding a month away — walk me
through the full production schedule you'd build."

**My first draft for our Sales Executive (you correct it):**
- S1 Discovery — "A contractor calls about GFRP for a project. Before quoting, what do you need to
  know?" Ideal: structure/application, location, quantity in metres, diameters, timeline, who
  approves (consultant / structural engineer), current steel spec, decision maker.
- S2 Value pitch — "A builder says steel is cheaper per kg. Sell GFRP in one minute without
  discounting." Ideal: no corrosion / life of structure, lighter → transport and labour saving, our
  Steel-vs-GFRP calculator, test certificates, site references.
- S3 Price objection (**discount = auto-reject**, kept from the kit).
- S4 Speed and follow-up — call a new lead within 5 minutes; quote nudges on day 3, 7, 12.
- S5 Pipeline discipline — 40 calls a day, every lead has a stage and a next date, day report.
- S6 Closing — getting the PO and the advance without cutting the price.
- S7 Technical trust — "The consultant hasn't approved GFRP." How do you get it approved?
- S8 Dealers and site visits — building a dealer/contractor network across the region; Marathi.

**My first draft for Production Supervisor / Floor Manager (your example):**
shift plan for 2 lines with one operator absent · scrap went from 2% to 6% this week — what do you
check first · resin/roving safety and PPE · machine stops mid-order with a despatch due tomorrow ·
leading operators older than you · keeping batch and production records honest · daily production
report · a quality reject the customer hasn't noticed (integrity under pressure).

---

## 4. Build phases

### Phase 1 — Hiring desk + Sales Executive (inside Control Centre)
Usable on day one even without the website: you add candidates you found on Naukri / WhatsApp /
referrals and run the call from the app.
- Hiring section (owner only): positions, **pipeline board** (New → Values test → L1 call → L2 →
  Offer → Hired, plus Hold / Pool / Rejected), candidate profile with timeline.
- Add a candidate (name, phone, source, position, experienced/fresher), duplicate check by phone.
- **Live L1 call screen**: universal 8 + position S1–S8, ideal answers and red flags on screen,
  1–5 buttons, live Will / Values / Results / Skills meters, gates and knockouts, salary script.
- Decision (A/B/C) + ready-made WhatsApp messages for proceed / reject.
- **Position bible** reader for every position (universal parts tagged "Universal", ours "A P Tech").
- **Position editor** — you fill the customised parts, with the kit's sample on the side.
- **Reference library** — all 8 kit SOPs exactly as they are, read-only.
- Sales Executive fully customised from your answers.

### Phase 2 — Careers page + values test (website, public)
- Careers page and one page per open position on our website, apply form (CV optional).
- The values test with timers, anti-cheat and server scoring; English (+ Hindi/Marathi if you want).
- Every application lands in the pipeline automatically; values result + written answers on the
  candidate profile; "New applications" on your Today screen.
- Share links: one link per position to post on Naukri / WhatsApp / Instagram.

### Phase 3 — Level 2, offer and joining
- Level 2 test scoring (role play / written / practical, 5 pass-fail groups, consent + 24 h rule).
- Topgrading career walk with A/B/C jobs and the integrity override.
- Final decision, offer letter + appointment letter + NDA + joining checklist as PDFs with our
  company details (reusing the certificate PDF tool).
- **Hire → Control Centre login + Academy path + first-week checklist**, so training starts on day 1.

### Phase 4 — All positions + insights
- Remaining positions (2–8) customised with you, one at a time.
- Hiring dashboard: funnel by stage, best sources, time to hire, interviewer consistency.
- Business Brain hiring tools ("who is waiting for an L1 call?", "how is the sales hiring going?").

---

## 5. Questions for Amol (needed before / during Phase 1)

1. Which positions are you hiring for **now**? (Phase 1 builds Sales Executive first.)
2. Sales Executive: pay range (fixed) and incentive; area / travel; two-wheeler needed?; minimum experience; Marathi/Hindi/English needs.
3. Who conducts L1 calls and who does L2 (you only, or someone else too)?
4. Values test language for candidates: English only, or also Hindi and Marathi?
5. Reference library: inside Control Centre (owner only) — or do you also want it as a separate private GitHub repository?
6. Correct my Sales Executive S1–S8 draft above (add, remove, change).

## 6. How each phase is checked
Database rules tested inside rolled-back transactions (no test data in the live database); scoring
maths unit-tested (weights, bands, every gate, every knockout, values key, integrity rules);
`tsc`, lint, screenshots with sample data; security advisor clean; then a live check with you.
