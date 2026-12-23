// The sound of a chord: six plucked strings, made on the spot so there is
// nothing to download. Each is a short burst of noise sent round a loop that
// loses a little of its edge every time (Karplus and Strong, 1983), which is
// very nearly what a string does.

let context: AudioContext | null = null;
let playing: GainNode | null = null;
const strings = new Map<number, AudioBuffer>();

const SECONDS = 2.2;

function pluck(ctx: AudioContext, midi: number): AudioBuffer {
  const made = strings.get(midi);
  if (made) return made;
  const hz = 440 * 2 ** ((midi - 69) / 12);
  const period = Math.round(ctx.sampleRate / hz);
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * SECONDS), ctx.sampleRate);
  const out = buffer.getChannelData(0);
  // Softened noise: a finger, not a plectrum.
  let soft = 0;
  for (let i = 0; i < period; i++) out[i] = soft = soft * 0.55 + (Math.random() * 2 - 1) * 0.45;
  const keep = 0.996;
  for (let i = period; i < out.length; i++) out[i] = keep * 0.5 * (out[i - period] + out[i - period + (i > period ? -1 : 0)]);
  const fade = Math.floor(ctx.sampleRate * 0.25);
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
  strings.set(midi, buffer);
  return buffer;
}

/** Strums the notes, lowest first. Call it from a click: a browser gives no sound before one. */
export function strum(notes: number[]): void {
  if (!notes.length || typeof AudioContext === "undefined") return;
  try {
    context ??= new AudioContext();
    const ctx = context;
    void ctx.resume();
    const now = ctx.currentTime + 0.02;
    // The last chord is damped by the hand that plays the next.
    playing?.gain.setTargetAtTime(0, now, 0.03);
    const hand = ctx.createGain();
    hand.gain.value = 0.55 / Math.sqrt(notes.length);
    hand.connect(ctx.destination);
    playing = hand;
    notes.forEach((midi, i) => {
      const source = ctx.createBufferSource();
      source.buffer = pluck(ctx, midi);
      source.connect(hand);
      source.start(now + i * 0.028);
    });
  } catch { /* no sound to be had: the chord is on screen all the same */ }
}
