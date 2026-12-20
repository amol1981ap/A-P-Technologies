-- Hiring Phase 1: A P Technologies positions.
-- Sales Executive is open, with a full first draft (skills questions S1–S8, the L2 role play,
-- onboarding). The other positions are drafts to be filled in from the position editor.
-- Pay, timings and experience are left blank for the owner to set.

insert into public.hiring_positions
  (slug, title, department, status, timings, experience, one_liner, about, jd, requirements, hard_filters, sourcing, green_flags, red_flags, l2_kind, l2_brief, l2_groups, onboarding, sort)
values (
  'sales-executive', 'Sales Executive', 'Sales', 'open', '', '',
  'Sell GFRP rebars to builders, contractors and dealers — on the phone and at site.',
  'You turn enquiries into orders. Every lead gets a call within 5 minutes, a clear quote, steady follow-up and a closed deal or a clear no. You visit sites and dealers across the region and explain why GFRP beats steel on life cost, not on price per kg.',
  '["Call every new lead within 5 minutes and log the call in Control Centre","Find out the project, size, timeline and who decides before quoting","Send quotes the same day and follow up on day 3, 7 and 12","Visit sites, contractors and dealers; build a dealer network across the region","Close orders with a PO and advance; hand over cleanly to despatch","Send a day report every evening with calls, quotes and orders"]'::jsonb,
  '["Comfortable on the phone in Marathi, Hindi and English","Own two-wheeler and licence (to confirm)","Uses a smartphone and WhatsApp well","Construction, building material or B2B sales experience is a plus"]'::jsonb,
  '["Cannot speak Marathi","Not willing to travel for site visits","Expected pay far above the range"]'::jsonb,
  '["Referrals from current team and dealers","Naukri / Indeed / apna","Building-material dealer counters in Kolhapur, Sangli, Satara","Civil engineering diploma colleges (freshers)"]'::jsonb,
  '["Talks about numbers: calls a day, conversion, orders closed","Asks about the product and the customer before the pay","Has stayed 2+ years somewhere, or can explain each move"]'::jsonb,
  '["Offers a discount at the first push","Blames past managers or customers for every lost deal","Vague about targets they hit"]'::jsonb,
  'roleplay',
  'You (the interviewer) play a builder who wants GFRP but says steel is cheaper and asks for a 10% discount. The candidate has 10 minutes to handle the call.',
  '[{"title":"Holds the price","checks":["Does not offer a discount or free transport","Moves the talk from price per kg to total cost and life of the structure"],"knockout":"Offered a discount without being asked twice"},{"title":"Asks before pitching","checks":["Asks about the project, size and timeline","Asks who else decides (consultant, owner)"]},{"title":"Builds trust","checks":["Uses a proof point: test report, past project, site visit","Answers the corrosion and strength question correctly"]},{"title":"Asks for the next step","checks":["Proposes a clear next step: sample, site visit, PO date","Confirms it before ending the call"]},{"title":"Tone","checks":["Calm and respectful when pushed","Speaks the customer''s language (Marathi / Hindi)"]}]'::jsonb,
  '[{"day":"Day 1","what":"Control Centre login, Academy Sales Executive path assigned, factory walk-through"},{"day":"Day 2–3","what":"Product, steel vs GFRP calculator, quote making; sit in on calls"},{"day":"Week 1","what":"Own lead list with daily target; day report every evening"},{"day":"Week 2–4","what":"Site and dealer visits with the owner; first orders; weekly review"}]'::jsonb,
  1
);

with p as (select id from public.hiring_positions where slug = 'sales-executive')
insert into public.hiring_questions (position_id, code, area, title, prompt, why, ideal, red_flags, seconds, knockout, knockout_label, sort)
select p.id, q.code, 'skills', q.title, q.prompt, q.why, q.ideal::jsonb, q.red::jsonb, q.secs, q.ko, q.ko_label, q.sort
from p, (values
  ('S1', 'Discovery before quoting',
   'A contractor calls about GFRP for a project. Before you give a price, what do you need to find out?',
   'A quote without the project details is a guess. Good discovery is how small leads become big orders.',
   '["Project type, size and quantity (tonnes / running metres, diameters)","Timeline: when they pour, when they need delivery","Who decides: owner, consultant, contractor","What they use now and what bothers them about it","Site location for transport"]',
   '["Gives a price straight away","Only asks about quantity","Does not ask who decides"]', 90, 'none', '', 1),
  ('S2', 'Value pitch vs steel',
   'A builder says steel is cheaper per kg. Sell GFRP in one minute — without cutting the price.',
   'Price per kg always loses. The sale is won on total cost, weight and life of the structure.',
   '["Compares like for like: GFRP is about 4 times lighter, so more metres per kg","No rust: no cover cracking, longer life near water, drains, coastal and chemical exposure","Lower transport and labour cost from the lighter weight","Offers proof: test report, past project, a sample","Ends with a question or next step"]',
   '["Agrees steel is cheaper and stops","Offers a discount","Makes claims they cannot back up"]', 60, 'none', '', 2),
  ('S3', 'Price objection',
   'The customer says: "Give me 10% off and I will order today." What do you say?',
   'Discounting at the first push teaches every customer to ask. A Sales Executive protects the price.',
   '["Does not give the discount","Asks what is behind the request (budget, a competitor quote)","Re-states the value and what is included","Offers something that is not price: faster delivery slot, site support","Refers a real exception to the owner instead of deciding alone"]',
   '["Offers a discount or free transport","Says they will ask the boss for a discount straight away","Gets defensive or argues"]', 90, 'checkbox', 'Offered a discount or freebie', 3),
  ('S4', 'Speed and follow-up',
   'A lead comes in at 11:05 while you are on another call. Walk me through the next two weeks with this lead.',
   'Leads called within 5 minutes convert far better. Most orders come on the 3rd to 5th follow-up.',
   '["Calls back within 5 minutes of finishing the current call","Sends the quote the same day","Follows up on a set rhythm (for example day 3, 7, 12)","Logs every call and the next date","Knows when to stop and mark the lead lost"]',
   '["Calls back the next day","Waits for the customer to call","No system — relies on memory"]', 90, 'none', '', 4),
  ('S5', 'Daily discipline',
   'What does a good sales day look like for you, in numbers? How do you make sure nothing slips?',
   'Sales is a numbers game. We expect about 40 calls a day and an honest day report.',
   '["Gives real numbers: calls, connects, quotes, visits","Plans the day the evening before","Uses a CRM or list, updates it the same day","Reports bad days honestly"]',
   '["No numbers","\"I work on relationships, not numbers\"","Has never used a CRM or list"]', 60, 'none', '', 5),
  ('S6', 'Closing',
   'The customer likes the product and the quote but keeps saying "next week". How do you get the order?',
   'Interest is not an order. The order is a PO and an advance.',
   '["Finds the real reason for the delay","Asks directly for the order and the PO date","Asks for the advance as normal practice, not a favour","Agrees a specific date and confirms it in writing"]',
   '["Waits for the customer","Offers a discount to close","Does not ask for an advance"]', 90, 'none', '', 6),
  ('S7', 'Technical trust',
   'The project consultant has not approved GFRP. How do you get it approved?',
   'In construction the consultant often decides. Winning them over opens many projects.',
   '["Meets the consultant, not just the contractor","Brings test reports, standards and past project references","Offers a sample or a small trial area","Answers technical doubts honestly; brings in the owner for hard questions"]',
   '["Tells the contractor to ignore the consultant","Gives up","Makes up technical claims"]', 90, 'none', '', 7),
  ('S8', 'Dealers and the field',
   'How would you build a dealer and contractor network across Kolhapur, Sangli and Satara in your first three months?',
   'Dealers and repeat contractors bring steady orders. The role needs field work and Marathi.',
   '["A concrete plan: list of towns, dealers per week, visits per day","Uses existing contacts and asks for referrals","Follows up after each visit","Comfortable travelling and speaking Marathi"]',
   '["No plan","Wants to work only from the office","Cannot name a single town or market"]', 90, 'none', '', 8)
) as q(code, title, prompt, why, ideal, red, secs, ko, ko_label, sort);

-- Draft positions: a title and a line each; the rest is written in the position editor.
insert into public.hiring_positions (slug, title, department, status, one_liner, sort) values
  ('production-supervisor', 'Production Supervisor', 'Factory', 'draft', 'Runs the shift: output, quality and safety on the pultrusion lines.', 2),
  ('production-operator', 'Production Operator', 'Factory', 'draft', 'Runs a pultrusion line to the recipe; keeps it clean and safe.', 3),
  ('quality-technician', 'Quality / Lab Technician', 'Factory', 'draft', 'Tests every batch and keeps the records that win customer trust.', 4),
  ('despatch-stores', 'Despatch & Stores', 'Operations', 'draft', 'Right material, right truck, right paperwork — every time.', 5),
  ('accounts-admin', 'Accounts & Admin', 'Office', 'draft', 'Invoices, GST, payments follow-up and the office running smoothly.', 6),
  ('digital-marketing', 'Digital Marketing', 'Sales', 'draft', 'Brings in leads through ads, the website and social media.', 7),
  ('hr-executive', 'HR Executive', 'Office', 'draft', 'Runs hiring, joining and people records.', 8);
