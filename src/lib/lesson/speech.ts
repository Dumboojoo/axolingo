/**
 * Playing words and sentences: a recording from the course if there is one,
 * otherwise the device's built-in speech synthesis (works offline on most
 * devices, no data leaves the device).
 */

let currentAudio: HTMLAudioElement | undefined;
let currentUrl: string | undefined;

function stopAll(): void {
  currentAudio?.pause();
  currentAudio = undefined;
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = undefined;
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}

export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

/**
 * Whether the device has a voice for this language.
 * `undefined` while the browser hasn't loaded its voice list yet.
 */
export function hasVoiceFor(language: string): boolean | undefined {
  if (!canSpeak()) return false;
  const voices = speechSynthesis.getVoices();
  if (voices.length === 0) return undefined;
  const base = language.toLowerCase().split('-')[0] ?? '';
  return voices.some((voice) => voice.lang.toLowerCase().replace('_', '-').split('-')[0] === base);
}

function pickVoice(language: string): SpeechSynthesisVoice | undefined {
  const wanted = language.toLowerCase();
  const base = wanted.split('-')[0];
  const voices = speechSynthesis.getVoices();
  const normalized = (voice: SpeechSynthesisVoice) => voice.lang.toLowerCase().replace('_', '-');
  return (
    voices.find((voice) => normalized(voice) === wanted && voice.localService) ??
    voices.find((voice) => normalized(voice) === wanted) ??
    voices.find((voice) => normalized(voice).split('-')[0] === base && voice.localService) ??
    voices.find((voice) => normalized(voice).split('-')[0] === base)
  );
}

/** Reads `text` aloud in `language`. Resolves when finished (or immediately if impossible). */
export function speak(text: string, language: string, options: { slow?: boolean } = {}): Promise<void> {
  stopAll();
  if (!canSpeak()) return Promise.resolve();
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;
    const voice = pickVoice(language);
    if (voice) utterance.voice = voice;
    utterance.rate = options.slow ? 0.6 : 0.95;
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    speechSynthesis.speak(utterance);
  });
}

/** Plays an audio file from a course. */
export async function playRecording(file: Blob, options: { slow?: boolean } = {}): Promise<void> {
  stopAll();
  currentUrl = URL.createObjectURL(file);
  const audio = new Audio(currentUrl);
  currentAudio = audio;
  audio.playbackRate = options.slow ? 0.7 : 1;
  audio.preservesPitch = true;
  try {
    await audio.play();
  } catch {
    // Autoplay blocked or unsupported format: the user can press play again.
  }
}

export function stopSpeaking(): void {
  stopAll();
}
