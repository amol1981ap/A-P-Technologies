// Training (the Academy): who is learning, who is behind, scores, points, time and weak spots.
//
// Every tool reads AS the person asking, so the database decides what comes back: staff see
// their own training (and the shared Transparency Centre), path managers see their people,
// the owner sees everyone. The questions people asked are never sent here, only counts per video.
import { type BrainTool, NO_INPUT, type ToolContext } from './types.ts';

const STATUS: Record<string, string> = {
  done: 'finished', not_started: 'not started yet', on_track: 'on track', ahead: 'ahead',
  behind: 'behind', stalled: 'stalled (no learning for 3+ days)', overdue: 'overdue', needs_help: 'needs help (failed tests)',
};

async function call<T>(ctx: ToolContext, fn: string, args: Record<string, unknown> = {}): Promise<T[]> {
  const { data, error } = await ctx.db.rpc(fn, args);
  if (error) throw new Error(error.message);
  return (data ?? []) as T[];
}

const hours = (sec: number) => Math.round((sec / 3600) * 10) / 10;

/** India-time date ranges for this week (from Monday), this month and last month. */
export function periodDates(period: string, now = new Date()): { from: string; to: string } {
  const ist = new Date(now.getTime() + 330 * 60000);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const today = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()));
  if (period === 'month') return { from: iso(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1))), to: iso(today) };
  if (period === 'last_month') {
    return {
      from: iso(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1))),
      to: iso(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 0))),
    };
  }
  const monday = new Date(today);
  monday.setUTCDate(today.getUTCDate() - ((today.getUTCDay() + 6) % 7));
  return { from: iso(monday), to: iso(today) };
}

type Progress = {
  person_id: string; full_name: string; path_title: string; status: string; pct: number; expected_pct: number;
  lessons_done: number; lessons_total: number; current_module: string | null; current_module_due: string | null;
  due_date: string; last_active: string | null; learning_seconds: number; tests_passed: number; modules_total: number;
  avg_score: number | null; failed_tests: number; locked_module: string | null;
};

const trainingTools: BrainTool[] = [
  {
    name: 'training_progress',
    description:
      'Academy training progress per person and path: status (on track, ahead, behind, stalled, overdue, needs help, finished), videos done of total, % done vs % expected by now, current module and its due date, path due date, last day they learned, hours learned, tests passed, average test score, failed tests and any locked module. Use for "who is behind in training?".',
    input_schema: NO_INPUT,
    run: async (_i, ctx) =>
      (await call<Progress>(ctx, 'academy_progress')).map((r) => ({
        person: r.full_name, path: r.path_title, status: STATUS[r.status] ?? r.status,
        videos: `${r.lessons_done}/${r.lessons_total}`, pct_done: r.pct, pct_expected_by_now: r.expected_pct,
        current_module: r.current_module, current_module_due: r.current_module_due, path_due: r.due_date,
        last_learned: r.last_active, hours_learned: hours(r.learning_seconds),
        tests_passed: `${r.tests_passed}/${r.modules_total}`, avg_score: r.avg_score, failed_tests: r.failed_tests,
        locked_module: r.locked_module,
      })),
  },
  {
    name: 'training_scoreboard',
    description:
      'The Transparency Centre scoreboard everyone can see: per person the training points this period and in total, career level and what the next level needs, badges (silver, gold, diamond), certificates, tests passed and average score, beside work numbers for the same period (calls, connected, quotes, orders, tasks done on time, day reports sent).',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      properties: { period: { type: 'string', enum: ['week', 'month', 'last_month'], description: 'Default week.' } },
    },
    run: async (i, ctx) => {
      const { from, to } = periodDates(String(i.period ?? 'week'));
      const rows = await call<Record<string, unknown>>(ctx, 'academy_transparency', { p_from: from, p_to: to });
      return {
        from, to,
        people: rows.map((r) => ({
          person: r.full_name, path: r.path_title, points_period: r.points_period, points_total: r.points_total,
          level: r.level_title, next_level: r.next_level_title, next_level_needs: r.next_level_needs, review_due: r.review_due,
          badges: { silver: r.silver, gold: r.gold, diamond: r.diamond }, certificates: r.certificates,
          tests_passed: r.tests_passed, avg_score: r.avg_score, training_pct: r.pct,
          calls: r.calls, connected: r.connected, quotes: r.quotes, orders: r.orders,
          tasks_done: r.tasks_done, tasks_on_time: r.tasks_on_time, tasks_overdue: r.tasks_overdue,
          day_reports: `${r.reports_sent}/${r.report_days}`, hours_learned_period: hours(Number(r.learning_seconds_period ?? 0)),
        })),
      };
    },
  },
  {
    name: 'training_time',
    description:
      'How long training takes: per module the average and median hours of people who finished it, and per person their hours in each module (video time plus test time), marked slow when over 1.5 times the median. Answers "it takes too long" and "who is slow on which module".',
    input_schema: NO_INPUT,
    run: async (_i, ctx) => {
      const [modules, people, progress] = await Promise.all([
        call<{ module_id: string; title: string; finished: number; avg_hours: number | null; median_hours: number | null }>(ctx, 'academy_module_time'),
        call<{ person_id: string; module_id: string; learn_seconds: number; test_seconds: number; finished: boolean }>(ctx, 'academy_person_time'),
        call<Progress>(ctx, 'academy_progress'),
      ]);
      const name = new Map(progress.map((p) => [p.person_id, p.full_name]));
      const median = new Map(modules.map((m) => [m.module_id, m.median_hours]));
      const title = new Map(modules.map((m) => [m.module_id, m.title]));
      return {
        modules: modules.map((m) => ({ module: m.title, finished_by: m.finished, avg_hours: m.avg_hours, median_hours: m.median_hours })),
        people: people.map((p) => {
          const h = hours(p.learn_seconds + p.test_seconds);
          const med = median.get(p.module_id);
          return {
            person: name.get(p.person_id) ?? 'Team member', module: title.get(p.module_id) ?? 'Module',
            hours: h, video_hours: hours(p.learn_seconds), test_hours: hours(p.test_seconds), finished: p.finished,
            slow: !!med && p.finished && h > med * 1.5,
          };
        }),
      };
    },
  },
  {
    name: 'training_weak_spots',
    description:
      'What to teach better: the test questions people get wrong most (with the video and minute they come from), and which videos raise the most "Ask the Academy" doubts, how many the videos could not answer and how many are still waiting for a reply. Owner and path managers only; others get empty lists.',
    input_schema: NO_INPUT,
    run: async (_i, ctx) => {
      const [missed, asked] = await Promise.all([
        call<Record<string, unknown>>(ctx, 'academy_missed_questions', { p_limit: 15 }),
        call<Record<string, unknown>>(ctx, 'academy_most_asked', {}),
      ]);
      return {
        most_missed_questions: missed.map((q) => ({
          question: q.prompt, kind: q.ask, video: q.lesson_title, at_seconds: q.source_start, asked: q.asked, wrong: q.wrong,
        })),
        most_asked_videos: asked.map((a) => ({
          video: a.lesson_title, module: a.module_title, doubts: a.asked, not_in_videos: a.not_in_videos, waiting: a.waiting,
        })),
      };
    },
  },
];

export default trainingTools;
