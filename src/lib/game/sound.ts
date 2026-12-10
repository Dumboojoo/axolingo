/**
 * Short feedback sounds, synthesised with the Web Audio API: no sound files,
 * nothing to license, and they work offline. Each sound is a few soft notes
 * with a quick fade, so it stays pleasant when heard a hundred times a day.
 *
 * Sounds only play after a click or key press (browsers block them otherwise)
 * and when they're switched on in the settings.
 */
import { soundEnabled } from '#lib/stores/preferences.svelte.ts';

export type SoundName = 'correct' | 'wrong' | 'combo' | 'complete' | 'celebrate';

interface Note {
  /** Frequency in Hz. */
  frequency: number;
  /** Start, in seconds after the sound begins. */
  at: number;
  duration: number;
  type?: OscillatorType;
  volume?: number;
}

// Note frequencies (equal temperament, A4 = 440 Hz).
const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const A5 = 880;
const C6 = 1046.5;
const E6 = 1318.51;
const G6 = 1567.98;
const A3 = 220;
const F3 = 174.61;

const SOUNDS: Record<SoundName, Note[]> = {
  // Two bright, rising notes.
  correct: [
    { frequency: E5, at: 0, duration: 0.12, type: 'triangle' },
    { frequency: A5, at: 0.09, duration: 0.22, type: 'triangle' }
  ],
  // Two low, soft, falling notes: noticeable, never harsh.
  wrong: [
    { frequency: A3, at: 0, duration: 0.16, type: 'sine', volume: 0.22 },
    { frequency: F3, at: 0.13, duration: 0.28, type: 'sine', volume: 0.22 }
  ],
  // A quick sparkle.
  combo: [
    { frequency: C6, at: 0, duration: 0.08, type: 'triangle', volume: 0.12 },
    { frequency: E6, at: 0.06, duration: 0.08, type: 'triangle', volume: 0.12 },
    { frequency: G6, at: 0.12, duration: 0.16, type: 'triangle', volume: 0.12 }
  ],
  // A rising arpeggio.
  complete: [
    { frequency: C5, at: 0, duration: 0.14, type: 'triangle' },
    { frequency: E5, at: 0.1, duration: 0.14, type: 'triangle' },
    { frequency: G5, at: 0.2, duration: 0.14, type: 'triangle' },
    { frequency: C6, at: 0.3, duration: 0.45, type: 'triangle' }
  ],
  // Arpeggio ending in a chord, for milestones.
  celebrate: [
    { frequency: G5, at: 0, duration: 0.12, type: 'triangle' },
    { frequency: C6, at: 0.1, duration: 0.12, type: 'triangle' },
    { frequency: E6, at: 0.2, duration: 0.12, type: 'triangle' },
    { frequency: C6, at: 0.32, duration: 0.6, type: 'triangle', volume: 0.12 },
    { frequency: E6, at: 0.32, duration: 0.6, type: 'triangle', volume: 0.12 },
    { frequency: G6, at: 0.32, duration: 0.6, type: 'triangle', volume: 0.12 }
  ]
};

let context: AudioContext | undefined;

function audioContext(): AudioContext | undefined {
  if (typeof AudioContext === 'undefined') return undefined;
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
  return context;
}

/** Plays a sound, unless sounds are switched off. Never throws. */
export function playSound(name: SoundName, options: { force?: boolean } = {}): void {
  if (!options.force && !soundEnabled()) return;
  try {
    const audio = audioContext();
    if (!audio) return;
    const start = audio.currentTime + 0.01;
    for (const note of SOUNDS[name]) {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = note.type ?? 'sine';
      oscillator.frequency.value = note.frequency;
      // Fast attack, smooth exponential fade: no clicks.
      const begin = start + note.at;
      const end = begin + note.duration;
      gain.gain.setValueAtTime(0.0001, begin);
      gain.gain.exponentialRampToValueAtTime(note.volume ?? 0.18, begin + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(begin);
      oscillator.stop(end + 0.05);
    }
  } catch {
    // No audio on this device: the app works the same without it.
  }
}
