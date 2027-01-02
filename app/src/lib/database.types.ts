/**
 * Database types for the tables the app uses so far (Phase 0).
 * Matches supabase/migrations. Regenerate the full file with
 * `npx supabase gen types typescript --project-id bdghrsdaueqvnvsgtxmy` when more tables are used.
 */

type Table<Row, Insert, Update = Partial<Insert>> = { Row: Row; Insert: Insert; Update: Update; Relationships: [] };

export type AppRole = 'owner' | 'sales' | 'despatch' | 'factory';
export type PartyType = 'customer' | 'consultant' | 'supplier' | 'transporter';
export type RebarSurface = 'sand_coated' | 'ribbed';
export type RebarShape = 'straight' | 'bent_up';
export type LeadSource = 'instagram' | 'facebook' | 'whatsapp' | 'website' | 'indiamart' | 'referral' | 'phone' | 'walk_in' | 'other';
export type LeadScore = 'hot' | 'warm' | 'cold';
export type LeadStatus = 'new' | 'contacted' | 'quoted' | 'not_now' | 'won' | 'lost';
export type CallOutcome = 'interested' | 'not_interested' | 'call_back' | 'send_quote' | 'order_placed' | 'not_now' | 'wrong_number' | 'no_answer';
export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
export type OrderStage = 'new' | 'in_production' | 'ready' | 'dispatched' | 'delivered' | 'cancelled';
export type DespatchStatus = 'pending' | 'loaded' | 'delivered';

export type Profile = {
  id: string;
  full_name: string;
  phone: string | null;
  role: AppRole;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type CompanySettings = {
  id: number;
  name: string;
  brand_name: string | null;
  cin: string | null;
  udyam_no: string | null;
  directors: string | null;
  gstin: string | null;
  address: string | null;
  office_address: string | null;
  works_address: string | null;
  city: string | null;
  state: string | null;
  state_code: string | null;
  overhead_per_m: number;
  /** Most kg of finished bars one purchase order may buy from outside; null means this business does not buy bars. */
  bar_purchase_limit_kg: number | null;
  /** SAC code filled in on new consulting invoices. */
  consulting_sac: string;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  bank_name: string | null;
  bank_account: string | null;
  bank_ifsc: string | null;
  quote_terms: string | null;
  /** Sent once to a new WhatsApp enquirer. Empty = off. */
  whatsapp_auto_reply: string | null;
  /** Name on the Bill from switch, e.g. "Panvel". */
  short_name: string | null;
  /** Start of each invoice number, e.g. APTN gives APTN/26-27/0001. */
  invoice_prefix: string | null;
  /** Row 1 only: orders up to this total (with GST) are suggested for business 2. */
  small_order_limit: number | null;
  updated_at: string;
};

/** 1 = A P Technovation Pvt Ltd (Panvel), 2 = A P Technologies (Mangaon). */
export type CompanyId = 1 | 2;

export type Product = {
  id: string;
  diameter_mm: number;
  surface: RebarSurface;
  shape: RebarShape;
  standard_length_m: number;
  hsn_code: string | null;
  kg_per_m: number;
  reorder_level_m: number;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type Rate = {
  id: string;
  product_id: string;
  rate_per_kg: number;
  gst_percent: number | null;
  effective_from: string;
  set_by: string | null;
  created_at: string;
};

export type CurrentRate = {
  product_id: string | null;
  rate_per_kg: number | null;
  gst_percent: number | null;
  effective_from: string | null;
};

export type Party = {
  id: string;
  type: PartyType;
  name: string;
  contact_person: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  gstin: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type Lead = {
  id: string;
  party_id: string | null;
  contact_name: string;
  company: string | null;
  phone: string | null;
  buyer_role: string | null;
  project_type: string | null;
  location: string | null;
  quantity_note: string | null;
  source: LeadSource;
  score: LeadScore | null;
  status: LeadStatus;
  assigned_to: string | null;
  next_follow_up: string | null;
  notes: string | null;
  campaign: string | null;
  influencer_id: string | null;
  lost_reason: string | null;
  next_step: string | null;
  last_called_at: string | null;
  last_contacted_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type LeadCall = {
  id: string;
  lead_id: string;
  called_by: string;
  called_at: string;
  duration_sec: number | null;
  outcome: CallOutcome;
  tags: string[];
  note: string | null;
  next_step: string | null;
  next_date: string | null;
};

export type LeadStageChange = {
  id: string;
  lead_id: string;
  from_status: LeadStatus | null;
  to_status: LeadStatus;
  note: string | null;
  changed_by: string | null;
  changed_at: string;
};

export type MissedFollowUp = { lead_id: string; name: string; reason: string };

export type DailyReport = {
  id: string;
  user_id: string;
  day: string;
  calls: number;
  connected: number;
  quotes: number;
  orders: number;
  missed: MissedFollowUp[];
  note: string | null;
  submitted_at: string;
};

export type TeamResult = {
  user_id: string;
  full_name: string;
  role: AppRole;
  calls: number;
  connected: number;
  quotes: number;
  orders: number;
};

export type Quote = {
  id: string;
  number: string;
  lead_id: string | null;
  party_id: string | null;
  status: QuoteStatus;
  valid_until: string | null;
  terms: string | null;
  notes: string | null;
  sent_at: string | null;
  followups_done: number;
  closed_reason: string | null;
  /** Transport to site before GST. Null: ex-works, the customer collects. */
  transport_charge: number | null;
  company_id: CompanyId;
  /** Set on a revised copy: the first quote it was revised from. */
  revision_of: string | null;
  revision: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type QuoteItem = {
  id: string;
  quote_id: string;
  product_id: string;
  metres: number;
  rate_per_kg: number | null;
  kg_per_m: number | null;
  gst_percent: number | null;
};

export type Order = {
  id: string;
  number: string;
  quote_id: string | null;
  party_id: string;
  po_number: string | null;
  site_address: string | null;
  stage: OrderStage;
  due_date: string | null;
  notes: string | null;
  /** Transport to site before GST, from the quote. Billed on the first invoice. */
  transport_charge: number | null;
  company_id: CompanyId;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string;
  metres: number;
  rate_per_kg: number | null;
  kg_per_m: number | null;
  gst_percent: number | null;
};

export type Despatch = {
  id: string;
  number: string;
  order_id: string;
  assigned_to: string | null;
  status: DespatchStatus;
  vehicle_no: string | null;
  batch_numbers: string[];
  proof_path: string | null;
  delivered_at: string | null;
  released_by: string | null;
  /** The unit it leaves from: the business that bills the order. */
  company_id: CompanyId;
  created_at: string;
  updated_at: string;
};

export type DespatchItem = { id: string; despatch_id: string; product_id: string; metres: number; batch_no: string | null };

export type ProductionEntry = {
  id: string;
  entry_date: string;
  product_id: string;
  batch_no: string;
  good_m: number;
  scrap_m: number;
  resin_kg: number | null;
  roving_kg: number | null;
  notes: string | null;
  /** The unit that made it: 1 = Khanav, 2 = Mangaon. */
  company_id: CompanyId;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type RawMaterial = { id: string; name: string; unit: string; sort: number };
export type RawMaterialMovement = {
  id: string;
  material_id: string;
  qty: number;
  kind: 'receipt' | 'usage' | 'adjustment';
  movement_date: string;
  production_entry_id: string | null;
  note: string | null;
  company_id: CompanyId;
  created_by: string | null;
  created_at: string;
};
export type FinishedStock = { product_id: string | null; produced_m: number | null; despatched_m: number | null; on_hand_m: number | null; reorder_level_m: number | null };
export type RawMaterialStock = { material_id: string | null; name: string | null; unit: string | null; sort: number | null; on_hand: number | null; avg_daily_use: number | null };
export type FinishedStockByUnit = { company_id: CompanyId; product_id: string; on_hand_m: number };
export type RawMaterialStockByUnit = RawMaterialStock & { company_id: CompanyId };
export type StockTransfer = {
  id: string;
  number: string;
  transfer_date: string;
  from_company: CompanyId;
  to_company: CompanyId;
  invoice_id: string | null;
  vehicle_no: string | null;
  note: string | null;
  created_by: string | null;
  created_at: string;
};
export type StockTransferItem = { id: string; transfer_id: string; product_id: string; metres: number };

export type ProspectStatus = 'new' | 'contacted' | 'interested' | 'converted' | 'dropped';
export type Prospect = {
  id: string;
  name: string;
  organisation: string | null;
  role: string | null;
  location: string | null;
  phone: string | null;
  email: string | null;
  permission: boolean;
  project_note: string | null;
  found_via: string | null;
  status: ProspectStatus;
  next_action_date: string | null;
  last_contacted: string | null;
  lead_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
export type MarketingSpend = { id: string; month: string; source: LeadSource; amount: number; note: string | null; created_by: string | null; created_at: string };
export type LeadPerformance = {
  lead_id: string | null;
  source: LeadSource | null;
  campaign: string | null;
  influencer_id: string | null;
  score: LeadScore | null;
  status: LeadStatus | null;
  created_at: string | null;
  quoted: boolean | null;
  ordered: boolean | null;
  order_value: number | null;
};

export type InvoiceStatus = 'draft' | 'issued' | 'cancelled';
export type PaymentMode = 'bank_transfer' | 'upi' | 'cheque' | 'cash' | 'other';
export type Invoice = {
  id: string;
  number: string | null;
  order_id: string | null;
  despatch_id: string | null;
  party_id: string;
  invoice_date: string;
  due_date: string | null;
  taxable_value: number;
  cgst: number;
  sgst: number;
  igst: number;
  round_off: number;
  total: number;
  status: InvoiceStatus;
  place_of_supply: string | null;
  is_interstate: boolean;
  eway_bill_no: string | null;
  terms_days: number;
  last_reminder_at: string | null;
  reminders_sent: number;
  /** The day the customer said they would pay. */
  promised_on: string | null;
  promise_note: string | null;
  notes: string | null;
  company_id: CompanyId;
  created_at: string;
  updated_at: string;
};
export type InvoiceItem = {
  id: string;
  invoice_id: string;
  product_id: string | null;
  description: string;
  hsn_code: string | null;
  metres: number;
  kg_per_m: number;
  kg: number;
  rate_per_kg: number;
  gst_percent: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  /** goods = rebar by kg; service = quantity × rate, SAC in hsn_code. */
  line_kind: 'goods' | 'service';
  unit: string | null;
};
export type Payment = {
  id: string;
  invoice_id: string | null;
  party_id: string;
  amount: number;
  received_on: string;
  mode: PaymentMode;
  reference: string | null;
  recorded_by: string | null;
  created_at: string;
};
export type InvoiceBalance = {
  invoice_id: string | null;
  party_id: string | null;
  status: InvoiceStatus | null;
  total: number | null;
  due_date: string | null;
  paid: number | null;
  balance: number | null;
  days_overdue: number | null;
};

export type PoStatus = 'ordered' | 'received' | 'cancelled';
export type PurchaseOrder = {
  id: string;
  number: string;
  supplier_id: string;
  status: PoStatus;
  order_date: string;
  expected_date: string | null;
  notes: string | null;
  received_on: string | null;
  supplier_bill_no: string | null;
  supplier_bill_date: string | null;
  is_interstate: boolean;
  taxable_value: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  paid_on: string | null;
  company_id: CompanyId;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
/** A purchase line is raw material (material_id) or a finished bar (product_id, qty in kg, metres worked out by the database). */
export type PurchaseOrderItem = { id: string; po_id: string; material_id: string | null; product_id: string | null; metres: number | null; qty: number; rate: number; gst_percent: number };
export type BarReceipt = { id: string; po_id: string; company_id: CompanyId; product_id: string; metres: number; kg: number; received_on: string; created_at: string };
export type MaterialCost = { material_id: string | null; qty_received: number | null; avg_rate: number | null };
export type BatchTest = { id: string; batch_no: string; tested_on: string; lab: string | null; report_no: string | null; notes: string | null; created_by: string | null; created_at: string };
export type BatchTestValue = { id: string; test_id: string; property: string; value: string; unit: string | null; requirement: string | null; sort: number };
export type TaskStatus = 'open' | 'done';
export type Task = {
  id: string;
  title: string;
  detail: string | null;
  assigned_to: string;
  due_date: string | null;
  status: TaskStatus;
  done_at: string | null;
  proof_path: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

/** Business Brain (see docs/BUSINESS_BRAIN.md). */
export type BrainProfile = { id: number; profile: string; updated_at: string; updated_by: string | null };
export type LeadHeat = 'hot' | 'warm' | 'cold';
export type LeadRead = {
  lead_id: string;
  heat: LeadHeat;
  summary: string;
  buying_signals: string[];
  objections: string[];
  next_step: string;
  next_step_in_days: number;
  risk: 'low' | 'medium' | 'high';
  model: string;
  read_at: string;
};
export type BrainLog = {
  id: number;
  user_id: string;
  kind: 'ask' | 'brief' | 'analyse';
  question: string | null;
  answer: string | null;
  tools: string[];
  model: string | null;
  cost_usd: number;
  ms: number | null;
  ok: boolean;
  created_at: string;
};

// ───────── Academy ─────────
export type AcademyPath = {
  id: string;
  title: string;
  position: string;
  description: string;
  manager_id: string | null;
  active: boolean;
  sort: number;
  created_at: string;
  updated_at: string;
};

export type AcademyRetryRule = 'missed_parts' | 'module';

export type AcademyModule = {
  id: string;
  path_id: string;
  title: string;
  description: string;
  sort: number;
  days_to_complete: number;
  watch_required_pct: number;
  check_questions: number;
  check_pass: number;
  test_questions: number;
  pass_mark: number;
  weight_attitude: number;
  weight_skill: number;
  weight_knowledge: number;
  max_attempts: number;
  cooldown_hours: number;
  time_limit_min: number;
  retry_rule: AcademyRetryRule;
  silver_min: number;
  gold_min: number;
  diamond_min: number;
  created_at: string;
  updated_at: string;
};

export type AcademyLessonSource = 'upload' | 'youtube';
export type AcademyLessonStatus = 'draft' | 'live';

export type AcademyLesson = {
  id: string;
  module_id: string;
  title: string;
  summary: string;
  sort: number;
  source: AcademyLessonSource;
  storage_path: string | null;
  youtube_id: string | null;
  duration_seconds: number | null;
  status: AcademyLessonStatus;
  created_at: string;
  updated_at: string;
};

export type AcademyAssignment = {
  id: string;
  path_id: string;
  person_id: string;
  start_date: string;
  assigned_by: string | null;
  created_at: string;
};

export type AcademyWatch = {
  person_id: string;
  lesson_id: string;
  /** Postgres multirange text, e.g. "{[0,40),[60,90)}". */
  watched: string;
  unique_seconds: number;
  learning_seconds: number;
  last_position: number;
  last_report_at: string | null;
  started_at: string;
  completed_at: string | null;
  updated_at: string;
};

export type AcademyActivity = { person_id: string; day: string; seconds: number };

export type AcademyPace = 'done' | 'not_started' | 'needs_help' | 'overdue' | 'stalled' | 'behind' | 'ahead' | 'on_track';

export type AcademyProgressRow = {
  assignment_id: string;
  path_id: string;
  path_title: string;
  person_id: string;
  full_name: string;
  start_date: string;
  due_date: string;
  lessons_total: number;
  lessons_done: number;
  pct: number;
  expected_pct: number;
  learning_seconds: number;
  last_active: string | null;
  current_module: string | null;
  current_module_due: string | null;
  status: AcademyPace;
  modules_total: number;
  tests_passed: number;
  avg_score: number | null;
  failed_tests: number;
  locked_module_id: string | null;
  locked_module: string | null;
};

export type AcademyModuleTime = {
  module_id: string;
  path_id: string;
  title: string;
  finished: number;
  avg_hours: number | null;
  median_hours: number | null;
};

export type AcademyWatchResult = {
  unique_seconds: number;
  duration_seconds: number | null;
  counted: number;
  completed: boolean;
  rewatch_open?: number;
};

// Phase B: transcripts, the ASK question bank, checks and tests.
export type AcademyAsk = 'attitude' | 'skill' | 'knowledge';
export type AcademyBadge = 'silver' | 'gold' | 'diamond';
export type AcademySegment = { s: number; e: number | null; t: string };
export type AcademyChapter = { s: number; title: string };

export type AcademyTranscript = {
  lesson_id: string;
  status: 'queued' | 'running' | 'done' | 'failed';
  source: 'sarvam' | 'captions' | 'typed' | null;
  language: string | null;
  job_id: string | null;
  segments: AcademySegment[];
  chapters: AcademyChapter[];
  text: string;
  error: string | null;
  updated_at: string;
};

export type AcademyQuestionStatus = 'draft' | 'approved' | 'rejected';

export type AcademyQuestion = {
  id: string;
  lesson_id: string;
  ask: AcademyAsk;
  prompt: string;
  difficulty: 'easy' | 'medium' | 'hard';
  source_start: number | null;
  source_end: number | null;
  explanation: string;
  status: AcademyQuestionStatus;
  origin: 'ai' | 'owner';
  created_at: string;
  updated_at: string;
};

export type AcademyOption = { id: string; question_id: string; label: string; points: number; sort: number };

/** What staff get when a check or test opens: text and choices, never the marks. */
export type AcademyAttemptPayload = {
  attempt_id: string;
  kind: 'check' | 'test';
  module_id: string;
  lesson_id: string | null;
  started_at: string;
  due_at: string | null;
  now: string;
  questions: { id: string; prompt: string; ask: AcademyAsk; chosen: string | null; options: { id: string; label: string }[] }[];
};

export type AcademyTestRecord = { attempts_used: number; max_attempts: number; locked: boolean; next_at: string | null };

export type AcademyResult = {
  attempt_id: string;
  kind: 'check' | 'test';
  module_id: string;
  lesson_id: string | null;
  submitted_at: string;
  score: number;
  max_score: number;
  passed: boolean;
  badge: AcademyBadge | null;
  ask: Partial<Record<AcademyAsk, { got: number; max: number; weight: number }>>;
  pass_mark: number;
  check_pass: number;
  check_questions: number;
  missed: { lesson_id: string; lesson_title: string; start: number | null; end: number | null; ask: AcademyAsk }[];
  record: AcademyTestRecord | null;
};

export type AcademyLessonState = {
  questions: number;
  check_passed: boolean;
  check_last: { attempt_id: string; score: number; max: number; passed: boolean; at: string } | null;
  rewatch: { from: number; to: number; watched: number }[];
};

export type AcademyModuleState = {
  questions: number;
  passed: boolean;
  best: number | null;
  badge: AcademyBadge | null;
  last: { attempt_id: string; score: number; passed: boolean; at: string } | null;
  open_attempt: string | null;
  rewatch_open: number;
  record: AcademyTestRecord;
};

export type AcademyPathState = { lessons: Record<string, AcademyLessonState>; modules: Record<string, AcademyModuleState> };

export type AcademyMissedQuestion = {
  question_id: string;
  prompt: string;
  ask: AcademyAsk;
  lesson_id: string;
  lesson_title: string;
  source_start: number | null;
  asked: number;
  wrong: number;
};

export type AcademyQuestionInput = {
  id?: string;
  lesson_id?: string;
  ask: AcademyAsk;
  prompt: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  source_start: number | null;
  source_end: number | null;
  explanation: string;
  status?: AcademyQuestionStatus;
  options: { label: string; points: number }[];
};

// Phase C: points, levels, certificates and the Transparency Centre.
export type AcademyPointKind = 'video' | 'check' | 'module' | 'first_try' | 'on_time' | 'adjust';
export type AcademyPoint = {
  id: string;
  person_id: string;
  points: number;
  kind: AcademyPointKind;
  ref_id: string | null;
  reason: string;
  created_by: string | null;
  created_at: string;
};

export type AcademyLevel = {
  id: string;
  title: string;
  min_points: number;
  needs_path: boolean;
  min_avg: number | null;
  sort: number;
  created_at: string;
  updated_at: string;
};

export type AcademyLevelReview = { id: string; person_id: string; level_id: string; note: string; created_by: string | null; created_at: string };

export type AcademyCertificate = {
  id: string;
  code: string;
  person_id: string;
  kind: 'module' | 'path';
  path_id: string | null;
  module_id: string | null;
  person_name: string;
  title: string;
  path_title: string;
  signed_by: string;
  score: number | null;
  badge: AcademyBadge | null;
  issued_at: string;
  revoked_at: string | null;
  revoked_reason: string | null;
};

export type AcademyTransparencyRow = {
  person_id: string;
  full_name: string;
  role: AppRole;
  path_title: string | null;
  lessons_total: number;
  lessons_done: number;
  pct: number;
  modules_total: number;
  tests_passed: number;
  avg_score: number | null;
  silver: number;
  gold: number;
  diamond: number;
  certificates: number;
  points_total: number;
  points_period: number;
  level_title: string | null;
  level_sort: number | null;
  next_level_title: string | null;
  next_level_points: number | null;
  next_level_needs: string | null;
  /** Owner only; null for everyone else. */
  review_due: boolean | null;
  calls: number;
  connected: number;
  quotes: number;
  orders: number;
  tasks_done: number;
  tasks_on_time: number;
  tasks_overdue: number;
  reports_sent: number;
  report_days: number;
  learning_seconds_period: number;
  last_active: string | null;
};

export type AcademyFaq = {
  id: string;
  path_id: string;
  question: string;
  answer: string;
  lesson_id: string | null;
  at_seconds: number | null;
  uses: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

/** A place in the videos an answer comes from. */
export type AcademyDoubtSource = { lesson_id: string; title: string; module: string; at: number };
export type AcademyDoubtStatus = 'answered' | 'waiting' | 'replied';

/** One question a person asked ("Ask the Academy"). Seen only by them, the path manager and the owner. */
export type AcademyDoubt = {
  id: string;
  person_id: string;
  path_id: string;
  lesson_id: string | null;
  question: string;
  answer: string | null;
  ai_answer: string | null;
  source: 'ai' | 'faq' | 'manager' | 'owner' | null;
  sources: AcademyDoubtSource[];
  faq_id: string | null;
  status: AcademyDoubtStatus;
  answered_by: string | null;
  answered_at: string | null;
  seen_at: string | null;
  helped: boolean | null;
  cost_usd: number;
  created_at: string;
};

export type AcademyMostAsked = {
  lesson_id: string;
  lesson_title: string;
  module_title: string;
  path_id: string;
  asked: number;
  not_in_videos: number;
  waiting: number;
  last_asked: string;
};

export type AcademyPersonTime = {
  person_id: string;
  module_id: string;
  path_id: string;
  learn_seconds: number;
  test_seconds: number;
  finished: boolean;
};

/** What the academy function sends back for a question. */
export type AcademyAskReply = {
  id: string;
  status: 'answered' | 'waiting';
  answer: string | null;
  sources: AcademyDoubtSource[];
  source: 'ai' | 'faq' | null;
  reason?: 'no_transcripts' | 'not_in_videos' | 'unavailable';
};

// ───────── Hiring (see docs/HIRING_PLAN.md) ─────────
export type HiringArea = 'will' | 'values' | 'results' | 'skills';
export type HiringStage = 'new' | 'values' | 'l1' | 'l2' | 'offer' | 'hired' | 'hold' | 'pool' | 'rejected';
export type HiringProfileKind = 'experienced' | 'fresher';
export type HiringDecision = 'proceed' | 'hold' | 'reject';
export type HiringKnockout = 'none' | 'score_one' | 'checkbox';
export type HiringBand = 'A' | 'B' | 'C';
export type HiringMember = { user_id: string; can_l1: boolean; can_l2: boolean; created_at: string };
export type HiringL2Group = { title: string; checks: string[]; knockout?: string };
export type HiringOnboardingStep = { day: string; what: string };
export type HiringPosition = {
  id: string;
  slug: string;
  title: string;
  department: string;
  status: 'open' | 'draft' | 'closed';
  location: string;
  work_mode: string;
  timings: string;
  experience: string;
  pay_min: number | null;
  pay_max: number | null;
  pay_flag_above: number | null;
  incentive: string;
  one_liner: string;
  about: string;
  jd: string[];
  requirements: string[];
  hard_filters: string[];
  sourcing: string[];
  green_flags: string[];
  red_flags: string[];
  l2_kind: 'roleplay' | 'written' | 'practical';
  l2_brief: string;
  l2_groups: HiringL2Group[];
  onboarding: HiringOnboardingStep[];
  academy_path_id: string | null;
  sort: number;
  created_at: string;
  updated_at: string;
};
export type HiringQuestion = {
  id: string;
  position_id: string | null;
  code: string;
  area: HiringArea;
  title: string;
  prompt: string;
  why: string;
  ideal: string[];
  red_flags: string[];
  seconds: number;
  knockout: HiringKnockout;
  knockout_label: string;
  sort: number;
  active: boolean;
  created_at: string;
  updated_at: string;
};
export type HiringCandidate = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  city: string;
  source: string;
  notes: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
export type HiringApplication = {
  id: string;
  candidate_id: string;
  position_id: string;
  stage: HiringStage;
  profile: HiringProfileKind;
  current_ctc: number | null;
  expected_ctc: number | null;
  notice_days: number | null;
  assigned_to: string | null;
  next_action_at: string | null;
  /** Secret part of the candidate's values-test link. */
  test_token: string;
  /** desk = added in Control Centre; careers = applied on the website. */
  via: 'desk' | 'careers';
  experience_years: number | null;
  current_work: string;
  apply_note: string;
  /** Path in the private hiring-cv bucket. */
  cv_path: string | null;
  /** The Control Centre login of the person once hired. */
  hired_user_id: string | null;
  joined_on: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
export type HiringLang = 'en' | 'hi' | 'mr';
export type HiringValuesVerdict = 'advance' | 'borderline' | 'decline';
export type HiringIntegrity = 'clean' | 'review' | 'suspect' | 'invalid';
export type HiringValues = {
  application_id: string;
  lang: HiringLang;
  started_at: string;
  submitted_at: string | null;
  answers: Record<string, { most?: string; least?: string }>;
  written: Record<string, string>;
  telemetry: Record<string, unknown>;
  raw: number | null;
  pct: number | null;
  flags: string[];
  verdict: HiringValuesVerdict | null;
  integrity_score: number | null;
  integrity: HiringIntegrity | null;
  integrity_notes: string[];
  terminated: boolean;
  terminate_reason: string | null;
  seconds: number | null;
};
export type HiringValuesItem = {
  code: string;
  kind: 'block' | 'written';
  sort: number;
  stem: Partial<Record<HiringLang, string>>;
  sub: Partial<Record<HiringLang, string>>;
  options: { letter: string; text: Partial<Record<HiringLang, string>> }[];
  theme: string;
  active: boolean;
  updated_at: string;
};
export type HiringValuesKey = { code: string; target: string; counter: string };
export type HiringL1 = {
  id: string;
  application_id: string;
  interviewer_id: string | null;
  scores: Record<string, number>;
  notes: Record<string, string>;
  knockouts: string[];
  summary: string;
  will_pct: number | null;
  values_pct: number | null;
  results_pct: number | null;
  skills_pct: number | null;
  weighted: number | null;
  band: HiringBand | null;
  gate_reasons: string[];
  suggested: HiringDecision | null;
  decision: HiringDecision | null;
  status: 'draft' | 'done';
  started_at: string;
  finished_at: string | null;
  updated_at: string;
};
export type HiringRoleRead = 'A' | 'B' | 'C';
/** One stop on the round 2 career walk. */
export type HiringWalkJob = {
  company: string;
  years: string;
  answers: string[];
  boss: number | null;
  role: HiringRoleRead | null;
  will: number;
  values: number;
  results: number;
};
export type HiringWalkQuestion = { mode: HiringProfileKind; sort: number; prompt: string };
export type HiringL2Decision = 'offer' | 'hold' | 'reject';
export type HiringL2 = {
  id: string;
  application_id: string;
  interviewer_id: string | null;
  task_kind: 'roleplay' | 'written' | 'practical';
  task_consent: 'yes' | 'no' | null;
  task_sent_at: string | null;
  task_due_at: string | null;
  task_received_at: string | null;
  task_groups: (boolean | null)[];
  task_knockout: boolean;
  task_passed: number | null;
  task_verdict: HiringDecision | null;
  task_notes: string;
  walk_mode: HiringProfileKind;
  walk: HiringWalkJob[];
  will_pct: number | null;
  values_pct: number | null;
  results_pct: number | null;
  weighted: number | null;
  a_roles: number;
  b_roles: number;
  c_roles: number;
  avg_boss: number | null;
  integrity_ko: boolean;
  band: HiringBand | null;
  strengths: string;
  concerns: string;
  recommendation: string;
  decision: HiringL2Decision | null;
  status: 'draft' | 'done';
  started_at: string;
  finished_at: string | null;
  updated_at: string;
};
export type HiringOfferStatus = 'draft' | 'sent' | 'accepted' | 'declined';
export type HiringOffer = {
  id: string;
  application_id: string;
  ref_no: string;
  designation: string;
  department: string;
  reports_to: string;
  location: string;
  working_days: string;
  working_hours: string;
  monthly_salary: number;
  incentive: string;
  joining_date: string;
  accept_by: string | null;
  probation_days: number;
  probation_notice_days: number;
  notice_days: number;
  duties: string[];
  signatory_name: string;
  signatory_title: string;
  candidate_address: string;
  status: HiringOfferStatus;
  sent_at: string | null;
  answered_at: string | null;
  decline_reason: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
export type HiringOfferInput = Partial<Omit<HiringOffer, 'id' | 'application_id' | 'ref_no' | 'status' | 'sent_at' | 'answered_at' | 'decline_reason' | 'created_by' | 'created_at' | 'updated_at'>>;
export type IncentiveKind = 'sales' | 'operator' | 'supervisor' | 'quality' | 'despatch';
export type IncentiveSettings = {
  sales_pct: number; discount_pct: number; new_customer_pct: number; quarter_target: number; quarter_bonus: number;
  petrol_per_km: number; default_target_m: number; scrap_max_pct: number; scrap_extra_pct: number; full_days: number;
  late_limit: number; operator_base: number; operator_extra: number; supervisor_base: number; supervisor_extra: number;
  quality_bonus: number; despatch_bonus: number;
};
export type IncentiveStaff = { profile_id: string; kind: IncentiveKind; updated_at: string };
export type IncentiveMonth = { month: string; target_m: number | null; safety_incident: boolean; process_fail: boolean; note: string; updated_at: string };
export type IncentiveEntry = {
  month: string; profile_id: string; days_present: number | null; late_count: number | null; km: number | null;
  ok: boolean; adjustment: number; note: string; updated_at: string;
};
export type IncentiveLine = { invoice_no: string; party: string | null; received_on: string; pre_gst: number; discounted: boolean; first_order: boolean; earned: number };
export type IncentivePerson = {
  profile_id: string; name: string; kind: IncentiveKind; days_present: number | null; late_count: number | null; km: number | null;
  ok: boolean; adjustment: number; note: string; factor: number | null; earned: number; quarter: number; petrol: number; total: number;
  collected: number; collected_q: number; lines: IncentiveLine[] | null;
};
export type IncentiveSheet = {
  month: string;
  settings: IncentiveSettings;
  factory: {
    good_m: number; scrap_m: number; scrap_pct: number | null; target_m: number | null; target_set: boolean;
    hit: boolean; gate: boolean; extra: boolean; safety_incident: boolean; process_fail: boolean; note: string;
  };
  quarter_end: boolean;
  people: IncentivePerson[];
  total: number;
  unattributed: number;
  unassigned: { profile_id: string; name: string; role: AppRole }[];
};

export type HiringInsights = {
  total: number;
  funnel: { key: string; label: string; n: number }[];
  stages: Partial<Record<HiringStage, number>>;
  sources: { source: string; applied: number; passed_l1: number; round2: number; offers: number; hired: number; pass_rate: number | null }[];
  speed: { to_first_call: number | null; l1_to_r2: number | null; offer_answer: number | null; to_hire: number | null; hired_count: number };
  waiting: { call_overdue: number; call_due: number; round2: number; offer_to_make: number; offer_answer: number; joining: number };
  interviewers: { name: string; calls: number; avg: number | null; spread: number | null; proceed_pct: number; proceeds_checked: number; agreed: number }[];
  values_test: { done: number; avg_pct: number | null; advance: number; borderline: number; decline: number };
};
export type HiringEvent = { id: string; application_id: string; kind: string; detail: string; by_id: string | null; at: string };
export type HiringScore = {
  will: number | null;
  values: number | null;
  results: number | null;
  skills: number | null;
  weighted: number | null;
  band: HiringBand | null;
  gates: string[];
  suggested: HiringDecision | null;
  asked: number;
  answered: number;
};
type HiringPositionEdit = Partial<Omit<HiringPosition, 'id' | 'created_at' | 'updated_at'>>;
type HiringQuestionEdit = Partial<Omit<HiringQuestion, 'id' | 'created_at' | 'updated_at'>>;

/** A WhatsApp message on the Business number, linked to a lead. Written only by the whatsapp-leads function. */
export type WhatsAppMessage = {
  id: string;
  lead_id: string | null;
  from_phone: string;
  from_name: string | null;
  to_number: string | null;
  kind: string;
  body: string | null;
  ad_headline: string | null;
  direction: 'in' | 'out';
  received_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, Partial<Profile> & { id: string }>;
      company_settings: Table<CompanySettings, Partial<CompanySettings>>;
      products: Table<Product, Pick<Product, 'diameter_mm'> & Partial<Omit<Product, 'id' | 'created_at' | 'updated_at'>>>;
      rates: Table<Rate, Pick<Rate, 'product_id' | 'rate_per_kg'> & Partial<Pick<Rate, 'gst_percent' | 'effective_from'>>>;
      whatsapp_messages: Table<WhatsAppMessage, never>;
      leads: Table<Lead, Pick<Lead, 'contact_name'> & Partial<Omit<Lead, 'id' | 'contact_name' | 'created_at' | 'updated_at' | 'created_by'>>>;
      quotes: Table<Quote, Partial<Omit<Quote, 'id' | 'number' | 'created_at' | 'updated_at' | 'created_by'>>>;
      quote_items: Table<QuoteItem, Pick<QuoteItem, 'quote_id' | 'product_id' | 'metres'> & Partial<Pick<QuoteItem, 'rate_per_kg' | 'kg_per_m' | 'gst_percent'>>>;
      orders: Table<Order, Pick<Order, 'party_id'> & Partial<Omit<Order, 'id' | 'number' | 'party_id' | 'created_at' | 'updated_at' | 'created_by'>>>;
      order_items: Table<OrderItem, Pick<OrderItem, 'order_id' | 'product_id' | 'metres'> & Partial<Pick<OrderItem, 'rate_per_kg' | 'kg_per_m' | 'gst_percent'>>>;
      despatches: Table<Despatch, Pick<Despatch, 'order_id'> & Partial<Omit<Despatch, 'id' | 'number' | 'order_id' | 'created_at' | 'updated_at'>>>;
      despatch_items: Table<DespatchItem, Pick<DespatchItem, 'despatch_id' | 'product_id' | 'metres'> & Partial<Pick<DespatchItem, 'batch_no'>>>;
      production_entries: Table<ProductionEntry, Pick<ProductionEntry, 'product_id' | 'good_m'> & Partial<Omit<ProductionEntry, 'id' | 'product_id' | 'good_m' | 'batch_no' | 'created_at' | 'updated_at' | 'created_by'>>>;
      raw_materials: Table<RawMaterial, Partial<RawMaterial>>;
      raw_material_movements: Table<RawMaterialMovement, Pick<RawMaterialMovement, 'material_id' | 'qty' | 'kind'> & Partial<Pick<RawMaterialMovement, 'movement_date' | 'note' | 'company_id'>>>;
      stock_transfers: Table<StockTransfer, Pick<StockTransfer, 'from_company' | 'to_company'> & Partial<Pick<StockTransfer, 'transfer_date' | 'invoice_id' | 'vehicle_no' | 'note'>>>;
      stock_transfer_items: Table<StockTransferItem, Omit<StockTransferItem, 'id'>>;
      marketing_spend: Table<MarketingSpend, Pick<MarketingSpend, 'month' | 'source' | 'amount'> & Partial<Pick<MarketingSpend, 'note'>>>;
      prospects: Table<Prospect, Pick<Prospect, 'name'> & Partial<Omit<Prospect, 'id' | 'name' | 'created_at' | 'updated_at' | 'created_by'>>>;
      invoices: Table<Invoice, Pick<Invoice, 'party_id'> & Partial<Omit<Invoice, 'id' | 'party_id' | 'number' | 'created_at' | 'updated_at'>>>;
      invoice_items: Table<InvoiceItem, Omit<InvoiceItem, 'id' | 'line_kind' | 'unit'> & Partial<Pick<InvoiceItem, 'line_kind' | 'unit'>>>;
      payments: Table<Payment, Pick<Payment, 'party_id' | 'amount'> & Partial<Pick<Payment, 'invoice_id' | 'received_on' | 'mode' | 'reference'>>>;
      purchase_orders: Table<PurchaseOrder, Pick<PurchaseOrder, 'supplier_id'> & Partial<Omit<PurchaseOrder, 'id' | 'number' | 'supplier_id' | 'created_at' | 'updated_at' | 'created_by'>>>;
      purchase_order_items: Table<PurchaseOrderItem, Omit<PurchaseOrderItem, 'id' | 'metres' | 'material_id' | 'product_id'> & { material_id?: string | null; product_id?: string | null }>;
      bar_receipts: Table<BarReceipt, never>;
      batch_tests: Table<BatchTest, Pick<BatchTest, 'batch_no'> & Partial<Omit<BatchTest, 'id' | 'batch_no' | 'created_at' | 'created_by'>>>;
      batch_test_values: Table<BatchTestValue, Omit<BatchTestValue, 'id'>>;
      tasks: Table<Task, Pick<Task, 'title' | 'assigned_to'> & Partial<Omit<Task, 'id' | 'title' | 'assigned_to' | 'created_at' | 'updated_at' | 'created_by'>>>;
      lead_calls: Table<LeadCall, Pick<LeadCall, 'lead_id' | 'outcome'>>;
      lead_stage_changes: Table<LeadStageChange, never>;
      daily_reports: Table<DailyReport, never>;
      parties: Table<Party, Pick<Party, 'name'> & Partial<Omit<Party, 'id' | 'created_at' | 'updated_at' | 'created_by'>>>;
      brain_profile: Table<BrainProfile, never, Pick<BrainProfile, 'profile' | 'updated_by'>>;
      lead_reads: Table<LeadRead, never>;
      brain_log: Table<BrainLog, never>;
      academy_paths: Table<AcademyPath, Pick<AcademyPath, 'title'> & Partial<Pick<AcademyPath, 'position' | 'description' | 'manager_id' | 'active' | 'sort'>>>;
      academy_modules: Table<AcademyModule, Pick<AcademyModule, 'path_id' | 'title'> & Partial<Omit<AcademyModule, 'id' | 'path_id' | 'title' | 'created_at' | 'updated_at'>>>;
      academy_lessons: Table<AcademyLesson, Pick<AcademyLesson, 'module_id' | 'title' | 'source'> & Partial<Pick<AcademyLesson, 'summary' | 'sort' | 'storage_path' | 'youtube_id' | 'duration_seconds' | 'status'>>>;
      academy_assignments: Table<AcademyAssignment, Pick<AcademyAssignment, 'path_id' | 'person_id'> & Partial<Pick<AcademyAssignment, 'start_date'>>>;
      academy_watch: Table<AcademyWatch, never>;
      academy_activity: Table<AcademyActivity, never>;
      academy_transcripts: Table<AcademyTranscript, Pick<AcademyTranscript, 'lesson_id'> & Partial<Omit<AcademyTranscript, 'lesson_id' | 'updated_at'>>>;
      academy_questions: Table<AcademyQuestion, never, Partial<Pick<AcademyQuestion, 'status'>>>;
      academy_options: Table<AcademyOption, never>;
      academy_points: Table<AcademyPoint, never>;
      academy_levels: Table<AcademyLevel, Pick<AcademyLevel, 'title'> & Partial<Omit<AcademyLevel, 'id' | 'created_at' | 'updated_at'>>>;
      academy_level_reviews: Table<AcademyLevelReview, Pick<AcademyLevelReview, 'person_id' | 'level_id' | 'created_by'> & Partial<Pick<AcademyLevelReview, 'note'>>>;
      academy_certificates: Table<AcademyCertificate, never>;
      academy_faq: Table<AcademyFaq, Pick<AcademyFaq, 'path_id' | 'question' | 'answer' | 'created_by'> & Partial<Pick<AcademyFaq, 'lesson_id' | 'at_seconds'>>, Partial<Pick<AcademyFaq, 'question' | 'answer' | 'lesson_id' | 'at_seconds'>>>;
      academy_doubts: Table<AcademyDoubt, never>;
      incentive_settings: Table<IncentiveSettings & { id: number; updated_at: string }, Partial<IncentiveSettings>>;
      incentive_staff: Table<IncentiveStaff, Pick<IncentiveStaff, 'profile_id' | 'kind'>>;
      incentive_months: Table<IncentiveMonth, Pick<IncentiveMonth, 'month'> & Partial<Omit<IncentiveMonth, 'month'>>>;
      incentive_entries: Table<IncentiveEntry, Pick<IncentiveEntry, 'month' | 'profile_id'> & Partial<Omit<IncentiveEntry, 'month' | 'profile_id'>>>;
      hiring_members: Table<HiringMember, Pick<HiringMember, 'user_id'> & Partial<Pick<HiringMember, 'can_l1' | 'can_l2'>>>;
      hiring_positions: Table<HiringPosition, Pick<HiringPosition, 'slug' | 'title'> & HiringPositionEdit, HiringPositionEdit>;
      hiring_questions: Table<HiringQuestion, Pick<HiringQuestion, 'code' | 'area' | 'title' | 'prompt'> & HiringQuestionEdit, HiringQuestionEdit>;
      hiring_candidates: Table<HiringCandidate, never, Partial<Pick<HiringCandidate, 'name' | 'email' | 'city' | 'source' | 'notes'>>>;
      hiring_applications: Table<HiringApplication, never, never>;
      hiring_l1: Table<HiringL1, never, never>;
      hiring_events: Table<HiringEvent, never, never>;
      hiring_values: Table<HiringValues, never, never>;
      hiring_values_items: Table<HiringValuesItem, never, Partial<Pick<HiringValuesItem, 'stem' | 'sub' | 'options' | 'theme' | 'active'>>>;
      hiring_values_key: Table<HiringValuesKey, never, never>;
      hiring_walk_questions: Table<HiringWalkQuestion, HiringWalkQuestion, Partial<Pick<HiringWalkQuestion, 'prompt'>>>;
      hiring_l2: Table<HiringL2, never, never>;
      hiring_offers: Table<HiringOffer, never, never>;
    };
    Views: {
      current_rates: { Row: CurrentRate; Relationships: [] };
      finished_stock: { Row: FinishedStock; Relationships: [] };
      finished_stock_by_unit: { Row: FinishedStockByUnit; Relationships: [] };
      raw_material_stock_by_unit: { Row: RawMaterialStockByUnit; Relationships: [] };
      lead_performance: { Row: LeadPerformance; Relationships: [] };
      invoice_balances: { Row: InvoiceBalance; Relationships: [] };
      material_cost: { Row: MaterialCost; Relationships: [] };
      raw_material_stock: { Row: RawMaterialStock; Relationships: [] };
    };
    Functions: {
      log_call: {
        Args: {
          p_lead: string;
          p_outcome: CallOutcome;
          p_duration_sec?: number | null;
          p_tags?: string[];
          p_note?: string | null;
          p_next_step?: string | null;
          p_next_date?: string | null;
        };
        Returns: string;
      };
      team_results: {
        Args: { p_from: string; p_to: string };
        Returns: TeamResult[];
      };
      submit_day_report: {
        Args: { p_missed?: MissedFollowUp[]; p_note?: string | null };
        Returns: string;
      };
      academy_record_watch: {
        Args: { p_lesson: string; p_from: number; p_to: number; p_position: number; p_duration?: number | null };
        Returns: AcademyWatchResult;
      };
      academy_progress: { Args: Record<string, never>; Returns: AcademyProgressRow[] };
      academy_module_time: { Args: Record<string, never>; Returns: AcademyModuleTime[] };
      academy_start_check: { Args: { p_lesson: string }; Returns: AcademyAttemptPayload };
      academy_start_test: { Args: { p_module: string }; Returns: AcademyAttemptPayload };
      academy_answer: { Args: { p_attempt: string; p_question: string; p_option: string | null }; Returns: undefined };
      academy_submit: { Args: { p_attempt: string; p_answers?: Record<string, string | null> | null }; Returns: AcademyResult };
      academy_attempt_result: { Args: { p_attempt: string }; Returns: AcademyResult };
      academy_path_state: { Args: { p_path: string }; Returns: AcademyPathState | null };
      academy_save_question: { Args: { p: AcademyQuestionInput }; Returns: string };
      academy_reset: { Args: { p_person: string; p_module: string; p_note?: string }; Returns: undefined };
      academy_can_edit: { Args: { p_lesson: string }; Returns: boolean };
      academy_missed_questions: { Args: { p_limit?: number }; Returns: AcademyMissedQuestion[] };
      academy_transparency: { Args: { p_from: string; p_to: string }; Returns: AcademyTransparencyRow[] };
      academy_adjust_points: { Args: { p_person: string; p_points: number; p_reason: string }; Returns: undefined };
      academy_revoke_certificate: { Args: { p_id: string; p_reason?: string }; Returns: undefined };
      academy_open_doubt: { Args: { p_path: string; p_question: string; p_lesson?: string | null }; Returns: string };
      academy_escalate_doubt: { Args: { p_doubt: string }; Returns: undefined };
      academy_doubt_seen: { Args: { p_doubt: string; p_helped?: boolean | null }; Returns: undefined };
      academy_reply_doubt: { Args: { p_doubt: string; p_answer: string; p_to_faq?: boolean; p_faq_question?: string | null }; Returns: string | null };
      academy_most_asked: { Args: { p_path?: string | null }; Returns: AcademyMostAsked[] };
      academy_person_time: { Args: Record<string, never>; Returns: AcademyPersonTime[] };
      hiring_am_member: { Args: Record<string, never>; Returns: boolean };
      hiring_values_reset: { Args: { p_application: string }; Returns: undefined };
      hiring_score: { Args: { p_position: string; p_profile: HiringProfileKind; p_scores: Record<string, number>; p_knockouts: string[] }; Returns: HiringScore | null };
      hiring_add_candidate: {
        Args: {
          p_name: string;
          p_phone: string;
          p_position: string;
          p_email?: string | null;
          p_city?: string | null;
          p_source?: string | null;
          p_profile?: HiringProfileKind;
          p_current_ctc?: number | null;
          p_expected_ctc?: number | null;
          p_notice_days?: number | null;
          p_notes?: string | null;
        };
        Returns: string;
      };
      hiring_set_stage: { Args: { p_app: string; p_stage: HiringStage; p_note?: string | null }; Returns: undefined };
      hiring_add_note: { Args: { p_app: string; p_note: string; p_kind?: 'note' | 'message' }; Returns: undefined };
      hiring_save_l1: {
        Args: {
          p_app: string;
          p_scores: Record<string, number>;
          p_notes?: Record<string, string>;
          p_knockouts?: string[];
          p_summary?: string;
          p_finish?: boolean;
          p_decision?: HiringDecision | null;
          p_profile?: HiringProfileKind | null;
        };
        Returns: HiringScore;
      };
      hiring_save_l2: { Args: { p_app: string; p: Record<string, unknown>; p_finish?: boolean; p_decision?: HiringL2Decision | null }; Returns: HiringL2 };
      hiring_save_offer: { Args: { p_app: string; p: HiringOfferInput }; Returns: HiringOffer };
      hiring_offer_status: { Args: { p_app: string; p_status: 'sent' | 'accepted' | 'declined'; p_reason?: string | null }; Returns: HiringOffer };
      hiring_complete_hire: { Args: { p_app: string; p_user: string; p_start: string; p_path?: string | null }; Returns: { tasks: number; path: string | null } };
      hiring_can_l2: { Args: Record<string, never>; Returns: boolean };
      revise_quote: { Args: { p_quote: string }; Returns: string };
      incentive_sheet: { Args: { p_month: string }; Returns: IncentiveSheet };
      hiring_insights: { Args: { p_position?: string | null; p_days?: number | null }; Returns: HiringInsights };
    };
    Enums: {
      app_role: AppRole;
      party_type: PartyType;
      rebar_surface: RebarSurface;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
