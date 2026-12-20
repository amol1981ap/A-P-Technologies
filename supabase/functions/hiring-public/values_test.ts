import { assert, assertEquals } from 'jsr:@std/assert@1';
import { cleanAnswers, cleanTelemetry, scoreIntegrity, scoreValues, valuesVerdict } from './values.ts';
import { cleanPhone, cvExt, int, sourceFrom } from './apply.ts';

// A made-up key for the tests (the real one lives only in the database).
const KEY = {
  x1: { target: 'a', counter: 'b' }, x2: { target: 'b', counter: 'c' }, x3: { target: 'c', counter: 'd' },
  x4: { target: 'd', counter: 'a' }, x5: { target: 'a', counter: 'c' }, x6: { target: 'b', counter: 'd' },
  x7: { target: 'c', counter: 'a' }, x8: { target: 'd', counter: 'b' }, x9: { target: 'a', counter: 'd' },
  x10: { target: 'b', counter: 'a' },
};
const perfect = Object.fromEntries(Object.entries(KEY).map(([c, k]) => [c, { most: k.target, least: k.counter }]));
const longText = { w1: 'x'.repeat(120), w2: 'y'.repeat(120), w3: 'z'.repeat(120) };

Deno.test('perfect answers score 30 / 100% and advance', () => {
  const r = scoreValues(perfect, KEY);
  assertEquals(r, { raw: 30, pct: 100, flags: [] });
  assertEquals(valuesVerdict(r.raw, r.flags.length, false), 'advance');
});

Deno.test('trap picks are flagged and three flags decline', () => {
  const a = { ...perfect, x1: { most: 'b', least: 'a' }, x2: { most: 'c', least: 'a' } };
  const r = scoreValues(a, KEY);
  // x1: most trap -2, least target -2 → 2 flags; x2: most trap -2, least neutral 0 → 1 flag
  assertEquals(r.flags.length, 3);
  assertEquals(r.raw, 30 - 7 - 5);
  assertEquals(valuesVerdict(r.raw, r.flags.length, false), 'decline');
});

Deno.test('neutral picks land in borderline, empty answers decline at 0%', () => {
  // Most = target everywhere, least = a neutral option: 20 points, no flags.
  const a = Object.fromEntries(Object.entries(KEY).map(([c, k]) => {
    const neutral = ['a', 'b', 'c', 'd'].find((l) => l !== k.target && l !== k.counter)!;
    return [c, { most: k.target, least: neutral }];
  }));
  const r = scoreValues(a, KEY);
  assertEquals(r.raw, 20);
  assertEquals(valuesVerdict(r.raw, 0, false), 'borderline');
  const e = scoreValues({}, KEY);
  assertEquals(e.pct, 0);
  assertEquals(valuesVerdict(e.raw, 0, false), 'decline');
  assertEquals(valuesVerdict(30, 0, true), 'decline');
});

Deno.test('clean answers drops junk and same most/least', () => {
  const r = cleanAnswers({ x1: { most: 'A', least: 'a' }, x2: { most: 'z' }, nope: { most: 'a' }, x3: 'x' }, Object.keys(KEY));
  assertEquals(r, { x1: { most: 'a' } });
});

Deno.test('integrity: clean typing on a laptop is clean', () => {
  const t = cleanTelemetry({ w: { w1: { chars: 120, keys: 140, backspaces: 6, maxChunk: 1, ms: 60000 } } });
  const r = scoreIntegrity(t, false, null, longText, 900, 10);
  assertEquals(r.verdict, 'clean');
  assertEquals(r.score, 100);
});

Deno.test('integrity: paste-shaped chunks and paste attempts are suspect', () => {
  const t = cleanTelemetry({ pasteAttempts: 1, w: { w1: { chars: 500, keys: 20, backspaces: 0, maxChunk: 480, ms: 30000 } } });
  const r = scoreIntegrity(t, false, null, longText, 900, 10);
  assertEquals(r.verdict, 'suspect');
  assert(r.notes.some((n) => n.includes('appeared at once')));
});

Deno.test('integrity: phone keyboards skip the keystroke checks', () => {
  const w = { w1: { chars: 500, keys: 60, backspaces: 0, maxChunk: 12, ms: 200000 } };
  const desk = scoreIntegrity(cleanTelemetry({ w }), false, null, longText, 900, 10);
  const phone = scoreIntegrity(cleanTelemetry({ w, touch: true }), false, null, longText, 900, 10);
  assertEquals(desk.score, 60);
  assertEquals(phone.score, 100);
});

Deno.test('integrity: ended test is invalid; server clock catches a 1-minute test', () => {
  assertEquals(scoreIntegrity({}, true, 'left the test twice', longText, 300, 10).verdict, 'invalid');
  const fast = scoreIntegrity({}, false, null, longText, 60, 10);
  assertEquals(fast.score, 80);
  assert(fast.notes[0].includes('60 seconds'));
  const leftOnce = scoreIntegrity(cleanTelemetry({ leaves: 1 }), false, null, longText, 900, 10);
  assertEquals(leftOnce.verdict, 'review');
});

Deno.test('apply helpers', () => {
  assertEquals(cleanPhone('+91 98765-43210'), '9876543210');
  assertEquals(cleanPhone('09876543210'), '9876543210');
  assertEquals(cleanPhone('5876543210'), null);
  assertEquals(int('25,000', 0, 1e7), 25000);
  assertEquals(int('', 0, 10), null);
  assertEquals(int(400, 0, 365), null);
  assertEquals(sourceFrom('IG'), 'instagram');
  assertEquals(sourceFrom('random'), 'website');
  assertEquals(cvExt('application/pdf', 1000), 'pdf');
  assertEquals(cvExt('application/zip', 1000), null);
  assertEquals(cvExt('image/png', 6 * 1024 * 1024), null);
});
