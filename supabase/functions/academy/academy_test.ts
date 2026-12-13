// Offline checks for the Academy function: no keys, no database. Run from supabase/functions:
//   deno test --allow-env academy/academy_test.ts
// Claude and Sarvam are replaced by small fakes, so this tests our parsing and checks, not the models.
import type Anthropic from 'npm:@anthropic-ai/sdk@1.20.0';
import { assert, assertEquals, assertRejects } from 'jsr:@std/assert@1';
import { checkQuestions, questions, splitMix } from './ai.ts';
import { MissingSarvamKeyError, toSegments, transcribePiece } from './sarvam.ts';
import { checkChapters, checkSegments, group, parseCaptions, stamp, toSeconds } from './transcript.ts';

Deno.test('times read and print', () => {
  assertEquals(toSeconds('00:01:05,500'), 65);
  assertEquals(toSeconds('1:02:03'), 3723);
  assertEquals(toSeconds('2:07'), 127);
  assertEquals(toSeconds('hello'), null);
  assertEquals(stamp(65), '1:05');
  assertEquals(stamp(3723), '1:02:03');
});

Deno.test('SRT captions become timed pieces', () => {
  const srt = `1
00:00:00,000 --> 00:00:04,000
GFRP rebar does not rust.

2
00:00:04,000 --> 00:00:09,500
It is <i>four times</i> lighter than steel.
`;
  assertEquals(parseCaptions(srt), [
    { s: 0, e: 4, t: 'GFRP rebar does not rust.' },
    { s: 4, e: 9, t: 'It is four times lighter than steel.' },
  ]);
});

Deno.test('VTT auto captions drop the rolling repeat', () => {
  const vtt = `WEBVTT

00:00:01.000 --> 00:00:03.000
namaskar aaj aapan

00:00:03.000 --> 00:00:05.000
namaskar aaj aapan GFRP baddal bolu
`;
  assertEquals(parseCaptions(vtt).map((c) => c.t), ['namaskar aaj aapan', 'GFRP baddal bolu']);
});

Deno.test('YouTube transcript panel copy (time on its own line)', () => {
  const panel = `0:00
Welcome to A P Technologies
0:05
today we talk about bending
the rebar on site
1:10
questions`;
  const out = parseCaptions(panel);
  assertEquals(out, [
    { s: 0, e: 5, t: 'Welcome to A P Technologies' },
    { s: 5, e: 70, t: 'today we talk about bending the rebar on site' },
    { s: 70, e: null, t: 'questions' },
  ]);
});

Deno.test('plain text with no times is one piece', () => {
  assertEquals(parseCaptions('Just some notes\nabout the product.'), [{ s: 0, e: null, t: 'Just some notes about the product.' }]);
  assertEquals(parseCaptions('   '), []);
});

Deno.test('group joins short pieces into ~15 s lines', () => {
  const out = group([{ s: 0, e: 3, t: 'a' }, { s: 3, e: 7, t: 'b' }, { s: 16, e: 20, t: 'c' }], 15);
  assertEquals(out, [{ s: 0, e: 7, t: 'a b' }, { s: 16, e: 20, t: 'c' }]);
});

Deno.test('checkSegments drops bad pieces and sorts', () => {
  const out = checkSegments([{ s: 10, e: 12, t: ' b ' }, { s: -1, t: 'x' }, { s: 2, e: 1, t: 'a' }, { s: 'z', t: 'y' }, { s: 3 }]);
  assertEquals(out, [{ s: 2, e: null, t: 'a' }, { s: 10, e: 12, t: 'b' }]);
});

Deno.test('chapters stay inside the video', () => {
  const out = checkChapters([
    { start_seconds: 8, title: 'Intro' },
    { start_seconds: 120, title: 'Strength' },
    { start_seconds: 120, title: 'Dup' },
    { start_seconds: 999, title: 'Past the end' },
    { start_seconds: 60, title: '' },
  ], 600);
  assertEquals(out, [{ s: 0, title: 'Intro' }, { s: 120, title: 'Strength' }]);
});

Deno.test('Sarvam words become ~8 s lines, shifted by the piece start', () => {
  const out = toSegments({
    transcript: 'x',
    words: [
      { text: 'GFRP', start: 0.2, end: 0.6 }, { text: 'rebar', start: 0.7, end: 1.1 },
      { text: 'जंग', start: 9, end: 9.4 }, { text: 'नाही', start: null, end: null },
    ],
  }, 50);
  assertEquals(out, [{ s: 50, e: 52, t: 'GFRP rebar' }, { s: 59, e: 60, t: 'जंग नाही' }]);
  assertEquals(toSegments({ transcript: ' only text ' }, 25), [{ s: 25, e: null, t: 'only text' }]);
});

Deno.test('Sarvam request shape and errors', async () => {
  const wav = new Uint8Array(4000);
  let sent: { url: string; key: string | null; form: FormData } | null = null;
  const ok = ((url: string, init: RequestInit) => {
    sent = { url, key: new Headers(init.headers).get('api-subscription-key'), form: init.body as FormData };
    return Promise.resolve(new Response(JSON.stringify({ transcript: 'hello', language_code: 'mr-IN', words: [{ text: 'hello', start: 1, end: 2 }] })));
  }) as unknown as typeof fetch;
  const out = await transcribePiece(wav, 25, { key: 'k', fetchFn: ok });
  assertEquals(out, { segments: [{ s: 26, e: 27, t: 'hello' }], language: 'mr-IN' });
  assertEquals(sent!.url, 'https://api.sarvam.ai/speech-to-text');
  assertEquals(sent!.key, 'k');
  assertEquals(sent!.form.get('mode'), 'codemix');
  assertEquals(sent!.form.get('timestamp_granularity'), 'word');

  const denied = (() => Promise.resolve(new Response('{"error":{"message":"bad key"}}', { status: 403 }))) as unknown as typeof fetch;
  await assertRejects(() => transcribePiece(wav, 0, { key: 'k', fetchFn: denied }), Error, 'did not accept the key');
  Deno.env.delete('SARVAM_API_KEY');
  await assertRejects(() => transcribePiece(wav, 0, { fetchFn: ok }), MissingSarvamKeyError);
});

Deno.test('ASK mix follows the module weights', () => {
  assertEquals(splitMix(15, { attitude: 20, skill: 30, knowledge: 50 }), { attitude: 3, skill: 5, knowledge: 7 });
  assertEquals(splitMix(5, { attitude: 20, skill: 30, knowledge: 50 }), { attitude: 1, skill: 2, knowledge: 2 });
  assertEquals(splitMix(3, { attitude: 0, skill: 0, knowledge: 100 }), { attitude: 0, skill: 0, knowledge: 3 });
  const m = splitMix(4, { attitude: 5, skill: 5, knowledge: 90 });
  assertEquals(m.attitude + m.skill + m.knowledge, 4);
  assert(m.attitude >= 1 && m.skill >= 1);
});

Deno.test('checkQuestions keeps only gradable questions', () => {
  const good = {
    ask: 'knowledge', prompt: 'How much lighter is GFRP than steel?', difficulty: 'easy', source_start_seconds: 40, source_end_seconds: 70,
    explanation: 'The video says four times.', options: [{ label: '4 times', points: 5 }, { label: '2 times', points: 0 }, { label: 'Same', points: 0 }],
  };
  const out = checkQuestions([
    good,
    { ...good, prompt: 'Two right answers?', options: [{ label: 'a', points: 5 }, { label: 'b', points: 5 }] },
    { ...good, prompt: 'One choice only?', options: [{ label: 'a', points: 5 }] },
    { ...good, ask: 'trivia', prompt: 'Wrong kind of question' },
    { ...good, prompt: 'Past the end of the video?', source_start_seconds: 900 },
    { ...good, prompt: 'how much LIGHTER is gfrp than steel' }, // duplicate of the first
    { ...good, prompt: 'Old question already in the bank' },
    { ...good, ask: 'knowledge', prompt: 'Knowledge with a 2-point choice?', options: [{ label: 'a', points: 5 }, { label: 'b', points: 2 }] },
    { ...good, ask: 'attitude', prompt: 'A customer shouts about price. You…', source_end_seconds: 10,
      options: [{ label: 'Listen, then explain the total cost', points: 5 }, { label: 'Offer a discount at once', points: 2 }, { label: 'Argue', points: 0 }] },
  ], 600, ['Old question already in the bank']);
  assertEquals(out.map((q) => q.prompt), [
    'How much lighter is GFRP than steel?',
    'Knowledge with a 2-point choice?',
    'A customer shouts about price. You…',
  ]);
  assertEquals(out[1].options.map((o) => o.points), [5, 0]); // only attitude keeps partial marks
  assertEquals(out[2].options.map((o) => o.points), [5, 2, 0]);
  assertEquals([out[2].source_start, out[2].source_end], [40, 60]); // end before start is fixed
});

Deno.test('questions() sends the transcript and module mix, and cleans the reply', async () => {
  let request: Record<string, unknown> = {};
  const reply = {
    questions: [{
      ask: 'skill', prompt: 'A contractor says steel is cheaper. What do you say first?', difficulty: 'medium',
      source_start_seconds: 20, source_end_seconds: 45, explanation: 'Total cost over the life of the structure.',
      options: [{ label: 'Compare the total cost', points: 5 }, { label: 'Agree', points: 0 }, { label: 'Leave', points: 0 }],
    }],
  };
  const fake = {
    beta: {
      messages: {
        create: (req: Record<string, unknown>) => {
          request = req;
          return Promise.resolve({
            model: 'claude-opus-5-5', stop_reason: 'end_turn', usage: { input_tokens: 1000, output_tokens: 500 },
            content: [{ type: 'text', text: JSON.stringify(reply) }],
          });
        },
      },
    },
  } as unknown as Anthropic;
  const out = await questions(
    [{ s: 0, e: 20, t: 'Welcome' }, { s: 20, e: 45, t: 'Steel rusts, GFRP lasts.' }],
    { position: 'Sales Executive', path: 'Sales', module: 'Basics', lesson: 'Why GFRP', summary: '', duration: 120 },
    { count: 5, mix: { attitude: 20, skill: 30, knowledge: 50 }, language: 'en', existing: [], profile: 'GFRP maker', kras: '' },
    fake,
  );
  assertEquals(out.value.length, 1);
  assert(out.cost_usd > 0);
  const msg = JSON.stringify(request.messages);
  assert(msg.includes('2 knowledge, 2 skill, 1 attitude'));
  assert(msg.includes('[0:20] Steel rusts, GFRP lasts.'));
  assertEquals((request.output_config as { format: { type: string } }).format.type, 'json_schema');
});

// ───────── Ask the Academy ─────────
import { askAcademy, type AskVideo, libraryText, pickVideos, readReply } from './ask.ts';

const VIDS: AskVideo[] = [
  { lesson_id: 'l1', title: 'What GFRP rebar is', module: 'Know GFRP', module_id: 'm1', segments: [{ s: 0, e: 30, t: 'GFRP is glass fibre in resin.' }, { s: 30, e: 90, t: 'It is about a quarter of the weight of steel.' }] },
  { lesson_id: 'l2', title: 'Total cost', module: 'Steel vs GFRP', module_id: 'm2', segments: [{ s: 0, e: 400, t: 'Compare the cost over the life of the slab.' }] },
  { lesson_id: 'l3', title: 'No transcript yet', module: 'Steel vs GFRP', module_id: 'm2', segments: [] },
];
const FAQ = [{ id: 'f1', question: 'Do we deliver to Goa?', answer: 'Yes, by truck in 3 days.' }];

Deno.test('ask: library labels videos and FAQ, skips videos without text', () => {
  const picked = pickVideos(VIDS, null);
  assertEquals(picked.map((v) => v.lesson_id), ['l1', 'l2']);
  const text = libraryText(picked, FAQ);
  assert(text.includes('[F1] Q: Do we deliver to Goa?'));
  assert(text.includes('=== [V2] Module "Steel vs GFRP" · Video "Total cost" ==='));
  assert(text.includes('[0:30] It is about a quarter of the weight of steel.'));
});

Deno.test('ask: a very long path keeps the current module first', () => {
  const size = '[0:00] Compare the cost over the life of the slab.'.length + 130;
  const picked = pickVideos(VIDS, 'm2', size);
  assertEquals(picked.map((v) => v.lesson_id), ['l2']);
});

Deno.test('ask: reply labels map back; made-up labels are dropped', () => {
  const out = readReply({ found: true, answer: 'About a quarter.', sources: [{ video: 'V1', start_seconds: 31 }, { video: 'V9', start_seconds: 5 }, { video: 'V1', start_seconds: 9999 }], faq: '' }, VIDS, FAQ);
  assertEquals(out.found, true);
  assertEquals(out.sources, [{ lesson_id: 'l1', title: 'What GFRP rebar is', module: 'Know GFRP', at: 31 }, { lesson_id: 'l1', title: 'What GFRP rebar is', module: 'Know GFRP', at: 90 }]);
  assertEquals(readReply({ found: true, answer: 'Yes, in 3 days.', sources: [], faq: 'F1' }, VIDS, FAQ).faq_id, 'f1');
  // Says found but cites nothing real: treated as not found, so it goes to the manager.
  assertEquals(readReply({ found: true, answer: 'Maybe.', sources: [{ video: 'V7', start_seconds: 1 }], faq: 'F5' }, VIDS, FAQ).found, false);
  assertEquals(readReply({ found: false, answer: 'Not covered.', sources: [{ video: 'V1', start_seconds: 1 }], faq: '' }, VIDS, FAQ).sources, []);
});

Deno.test('ask: library is cached, question goes after it', async () => {
  let request: Record<string, unknown> = {};
  const fake = {
    beta: { messages: { create: (req: Record<string, unknown>) => {
      request = req;
      return Promise.resolve({
        model: 'claude-opus-5-5', stop_reason: 'end_turn', usage: { input_tokens: 800, output_tokens: 60, cache_read_input_tokens: 4000 },
        content: [{ type: 'text', text: JSON.stringify({ found: true, answer: 'About a quarter of steel.', sources: [{ video: 'V1', start_seconds: 30 }], faq: '' }) }],
      });
    } } },
  } as unknown as Anthropic;
  const out = await askAcademy('How heavy is GFRP?', { videos: pickVideos(VIDS, null), faq: FAQ, position: 'Sales Executive', path: 'Sales', watching: 'Total cost' }, fake);
  assertEquals(out.found, true);
  assertEquals(out.sources[0].lesson_id, 'l1');
  const system = request.system as { text: string; cache_control?: unknown }[];
  assert(system[1].cache_control, 'the library block is cached');
  assert(!system[1].text.includes('How heavy'), 'the question is not in the cached part');
  assert(JSON.stringify(request.messages).includes('watching \\"Total cost\\"'));
  assertEquals((request.output_config as { effort: string }).effort, 'low');
});

Deno.test('ask: nothing to read means no Claude call', async () => {
  const fake = { beta: { messages: { create: () => { throw new Error('should not be called'); } } } } as unknown as Anthropic;
  const out = await askAcademy('Anything?', { videos: [], faq: [], position: '', path: 'x', watching: null }, fake);
  assertEquals(out.found, false);
});
