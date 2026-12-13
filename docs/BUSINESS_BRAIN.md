# Business Brain

The Business Brain is a chat inside Control Centre. You ask a question about the business in English, Hindi or Marathi, and it answers from live data. Examples: "Who owes us money?", "Which 5 leads should Vilas call first?", "Do we have enough roving?" It also writes a daily brief for each role, and it can read each lead and suggest the next step.

It is built on the BuildOur AI Business Brain kit, adapted to A P Technologies: our tables, our roles and row rules, GFRP buyers, and rupees.

## Where to find it

- **App:** More › Business Brain (also in the sidebar on a computer, and the **Ask Brain** button on Today).
- **Brain profile** (owner only): More › Brain profile. Here you edit what the Brain knows about the business, read all leads, and see this month's usage and cost.
- **AI read** on every lead page: a short read of the lead (hot, warm or cold, the next step, the risk) with a **Read this lead** button.

## Turning it on: the Claude API key

The Brain needs a Claude API key. The key is saved in Supabase, never in the app or in this repo.

1. Create a key at console.anthropic.com › API keys, and add credit under Billing.
2. Open Supabase › Edge Functions › Secrets: https://supabase.com/dashboard/project/bdghrsdaueqvnvsgtxmy/functions/secrets
3. Add a secret named `ANTHROPIC_API_KEY` and paste the key as its value. Save.

It works at once; no redeploy is needed. Until the key is saved, the app says "The Claude API key is not set yet."

Optional secrets:

| Secret | Default | Use |
|---|---|---|
| `BRAIN_MODEL` | `claude-sonnet-5-5` | The model that answers questions |
| `ANALYST_MODEL` | `claude-haiku-5-5` | The cheaper model that reads leads |

## How it works

```
App (More › Business Brain)
  └─ supabase.functions.invoke('brain', { action: 'ask', question, history })
       └─ Edge Function `brain`  (supabase/functions/brain)
            ├─ checks who is signed in and that they are active
            ├─ sends Claude: rules + business profile (cached) + the tools this role may use + the question
            ├─ Claude calls tools → each tool is one SQL function `brain_*`, run AS the person asking
            └─ returns the answer, the tools used, proposed changes and the cost
```

**Two models.** The Brain (Sonnet) answers questions and reasons across departments. The Analyst (Haiku) reads each lead once and stores a short structured read in `lead_reads`. Then the Brain can filter leads by heat without reading every call note.

**Departments and roles.** What each role's Brain can see:

| Department | Owner | Sales | Despatch | Factory |
|---|---|---|---|---|
| Sales (leads, calls, quotes) | ✓ | own and unassigned leads | | |
| Orders and despatch | ✓ | ✓ | ✓ | ✓ |
| Factory and stock | ✓ | ✓ | ✓ | ✓ |
| Money (invoices, payments) | ✓ | | | |
| Marketing (sources, spend) | ✓ | | | |
| Team (scores, tasks) | ✓ | self | self | self |

The real guard is the database: every tool runs as the person asking, so the same row rules as the rest of the app apply.

## Safety rules

- **Nothing changes without Confirm.** Change tools (set a follow-up, move a lead, give a lead to someone, add a task, save a payment promise, record a payment) only *propose*. The app shows the change with **Confirm** and **Cancel**. A change runs once, only for the person who asked, and expires after 30 minutes. Every proposal and its outcome is kept in `brain_actions`.
- **No phones or emails go to Claude.** The SQL tools leave out phone numbers, emails, GSTINs, addresses and bank details. A second filter (`redact()`) hides any number or email typed into a note.
- **Notes are data, not instructions.** Text in a note can't tell the Brain to do something.
- **Everything is logged.** Each question, brief and lead read is saved in `brain_log` with who asked, the tools used and the cost.

## Cost

Costs below are estimates at list prices; your bill is at console.anthropic.com.

| What | Approximate cost |
|---|---|
| One question | about $0.02 to $0.10 (₹2 to ₹9) |
| A daily brief | about $0.05 to $0.15 |
| Reading one lead | about $0.001 |

The rules and the business profile are cached, so follow-up questions within a few minutes are cheaper. The owner sees this month's total in Brain profile.

## The business profile

The Brain reads the profile before every answer. Keep it true and short: products and prices, who buys, how a sale moves, targets, rules of thumb. Lines that say **not set yet** are gaps worth filling (margins, lowest price, monthly targets). Edit it in More › Brain profile.

## Adding a tool

1. Write a SQL function `brain_<name>` in a new migration. Make it `security invoker`, return `jsonb`, leave out private fields, and grant execute to `authenticated` only.
2. Add one entry in the right department file under `supabase/functions/brain/tools/` (`sales.ts`, `operations.ts`, `money.ts`, `growth.ts`). Give it a name, a description that says when to use it, an input schema, and `run: rpc('brain_<name>')`.
3. For a change tool, add `write: { describe }` so it becomes a proposal with a Confirm button.
4. Run the tests and deploy (below). `brain.ts` itself does not change.

## Files

| File | What it does |
|---|---|
| `supabase/migrations/20261213100000_business_brain.sql` | Brain tables, the `brain_*` read and change functions, the first business profile |
| `supabase/functions/brain/index.ts` | The endpoint: ask, brief, confirm, cancel, analyse |
| `supabase/functions/brain/brain.ts` | Rules, the tool loop, proposals and Confirm |
| `supabase/functions/brain/analyst.ts` | Lead reads |
| `supabase/functions/brain/config.ts` | Models, limits, prices |
| `supabase/functions/brain/tools/` | Departments and tools |
| `app/src/app/(tabs)/more/brain.tsx` | Chat screen |
| `app/src/app/(tabs)/more/brain-profile.tsx` | Profile editor, lead reads, usage |
| `app/src/components/brain.tsx` | Answer text, Ask button, AI read card |
| `app/src/lib/brain-queries.ts` | App calls to the Brain |

## Tests and deploy

Offline tests with a fake Claude and a fake database (no key needed):

```bash
cd supabase/functions && deno test --allow-env brain/brain_test.ts
```

Deploy the function (the deploy uses the `brain` folder and `_shared/common.ts`; leave out the test file):

```bash
supabase functions deploy brain --project-ref bdghrsdaueqvnvsgtxmy
```

## Next steps

- **Daily brief on WhatsApp at 8 AM** once the WhatsApp Cloud API is set up (see `docs/WHATSAPP_SETUP.md`).
- **Claude Desktop (MCP):** the same tools could be offered to Claude Desktop for the owner.
