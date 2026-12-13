import { assertEquals } from 'jsr:@std/assert@1';
import { normalise } from './normalise.ts';

Deno.test('accepts real codes in any case and spacing', () => {
  assertEquals(normalise(' apt-acd-2026-0042-7kq2 '.replace('kq', 'ab')), 'APT-ACD-2026-0042-7AB2');
  assertEquals(normalise('APT–ACD–2026–0001–AF82'), 'APT-ACD-2026-0001-AF82');
});
Deno.test('refuses anything else', () => {
  for (const bad of ['', 'APT-ACD-2026-0042', "'; drop table x; --", 42, null, 'APT-ACD-2026-0042-ZZZZ']) assertEquals(normalise(bad), null);
});
