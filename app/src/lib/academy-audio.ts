/**
 * Turns an uploaded video's sound into 25-second WAV pieces for Sarvam AI (browser only).
 *
 * Sarvam's quick API takes clips under 30 seconds, so the owner's browser decodes the video's
 * sound once, mixes it down to 16 kHz mono (what speech models use) and sends it piece by piece.
 * A 10-minute video is about 24 pieces of ~800 KB each.
 */
export const PIECE_SECONDS = 25;
export const SAMPLE_RATE = 16000;

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

export function canTranscribeHere() {
  return typeof window !== 'undefined' && typeof OfflineAudioContext !== 'undefined' &&
    !!(window.AudioContext || (window as AudioWindow).webkitAudioContext);
}

/** Downloads the video and returns its sound as 16 kHz mono samples. */
export async function loadSpeech(url: string, onStage?: (s: 'download' | 'decode') => void): Promise<Float32Array> {
  onStage?.('download');
  const res = await fetch(url);
  if (!res.ok) throw new Error('The video could not be downloaded for transcription.');
  const bytes = await res.arrayBuffer();
  onStage?.('decode');
  const AC = window.AudioContext || (window as AudioWindow).webkitAudioContext!;
  const ctx = new AC();
  let decoded: AudioBuffer;
  try {
    decoded = await ctx.decodeAudioData(bytes);
  } catch {
    throw new Error('This browser could not read the sound of this video. Try Chrome on a computer, or paste captions instead.');
  } finally {
    void ctx.close();
  }
  const length = Math.max(1, Math.ceil(decoded.duration * SAMPLE_RATE));
  const off = new OfflineAudioContext(1, length, SAMPLE_RATE);
  const src = off.createBufferSource();
  src.buffer = decoded;
  src.connect(off.destination);
  src.start();
  const rendered = await off.startRendering();
  return rendered.getChannelData(0);
}

/** One piece as a 16-bit PCM WAV file. */
export function wavBytes(samples: Float32Array, startSec: number, seconds: number, rate = SAMPLE_RATE): Uint8Array {
  const from = Math.max(0, Math.floor(startSec * rate));
  const to = Math.min(samples.length, Math.floor((startSec + seconds) * rate));
  const n = Math.max(0, to - from);
  const out = new Uint8Array(44 + n * 2);
  const v = new DataView(out.buffer);
  const text = (at: number, s: string) => {
    for (let i = 0; i < s.length; i++) out[at + i] = s.charCodeAt(i);
  };
  text(0, 'RIFF');
  v.setUint32(4, 36 + n * 2, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  v.setUint32(16, 16, true); // fmt chunk size
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true); // bytes per second
  v.setUint16(32, 2, true); // block align
  v.setUint16(34, 16, true); // bits per sample
  text(36, 'data');
  v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const x = Math.max(-1, Math.min(1, samples[from + i]));
    v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true);
  }
  return out;
}

export function toBase64(bytes: Uint8Array): string {
  let bin = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    bin += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(bin);
}

/** Where to pick up a transcription that stopped part-way ("upto:175" -> 175). */
export function resumeFrom(jobId: string | null | undefined, status: string | null | undefined): number {
  if (status === 'done' || !jobId) return 0;
  const m = jobId.match(/^upto:(\d+)$/);
  return m ? Number(m[1]) : 0;
}
