// Lightweight Web Audio API offline sound synthesizer (zero external audio files)
export type SoundKind =
  | 'tick'
  | 'delete'
  | 'back'
  | 'remove'
  | 'error'
  | 'success'
  | 'cash'
  | 'truck'
  | 'print'
  | 'download'
  | 'warning'
  | 'alert';

let audioCtx: AudioContext | null = null;
let mutedState = false;

export function setSoundMuted(muted: boolean) {
  mutedState = muted;
}

function getCtx(): AudioContext | null {
  if (mutedState || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    try {
      audioCtx = new AC();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.14,
  endFreq?: number
) {
  const t = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
  }
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(gainPeak, t + Math.min(0.012, duration * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

export function playSound(kind: SoundKind) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    switch (kind) {
      case 'tick':
        tone(ctx, 760, 0, 0.045, 'triangle', 0.11, 520);
        break;
      case 'back':
        tone(ctx, 420, 0, 0.07, 'sine', 0.1, 290);
        break;
      case 'remove':
        tone(ctx, 500, 0, 0.08, 'triangle', 0.11, 240);
        break;
      case 'delete':
        tone(ctx, 360, 0, 0.09, 'sawtooth', 0.09, 170);
        tone(ctx, 210, 0.07, 0.13, 'sawtooth', 0.08, 100);
        break;
      case 'error':
        tone(ctx, 190, 0, 0.14, 'sawtooth', 0.12, 165);
        tone(ctx, 150, 0.15, 0.19, 'sawtooth', 0.12, 120);
        break;
      case 'alert':
        tone(ctx, 640, 0, 0.13, 'square', 0.07);
        tone(ctx, 480, 0.14, 0.18, 'square', 0.07);
        break;
      case 'warning':
        tone(ctx, 520, 0, 0.11, 'triangle', 0.13);
        tone(ctx, 415, 0.12, 0.15, 'triangle', 0.13);
        break;
      case 'success':
        tone(ctx, 523.25, 0, 0.11, 'sine', 0.13);
        tone(ctx, 659.25, 0.08, 0.12, 'sine', 0.13);
        tone(ctx, 783.99, 0.16, 0.22, 'sine', 0.15);
        break;
      case 'cash':
        // Crisp register bell cha-ching
        tone(ctx, 1174.66, 0, 0.09, 'triangle', 0.14);
        tone(ctx, 1567.98, 0.07, 0.28, 'sine', 0.15);
        tone(ctx, 2349.32, 0.08, 0.34, 'sine', 0.08);
        break;
      case 'truck': {
        // Low engine rumble + friendly double horn
        tone(ctx, 68, 0, 0.95, 'sawtooth', 0.07, 92);
        tone(ctx, 96, 0.25, 0.75, 'triangle', 0.06, 115);
        tone(ctx, 370, 0.35, 0.16, 'square', 0.065);
        tone(ctx, 466, 0.35, 0.16, 'square', 0.05);
        tone(ctx, 370, 0.56, 0.22, 'square', 0.065);
        tone(ctx, 466, 0.56, 0.22, 'square', 0.05);
        break;
      }
      case 'print':
        tone(ctx, 900, 0, 0.04, 'square', 0.05);
        tone(ctx, 1200, 0.05, 0.05, 'triangle', 0.06);
        tone(ctx, 700, 0.11, 0.07, 'triangle', 0.07);
        break;
      case 'download':
        tone(ctx, 660, 0, 0.09, 'sine', 0.12, 440);
        tone(ctx, 523.25, 0.09, 0.11, 'sine', 0.12);
        tone(ctx, 783.99, 0.19, 0.18, 'sine', 0.13);
        break;
    }
  } catch {
    // Ignore audio errors on restricted devices
  }
}
