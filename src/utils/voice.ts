import {setBgmDucking} from './bgm';
import {getAudioContext} from './sound';

export type VoiceId =
  | 'demon1'
  | 'demon2'
  | 'dog1'
  | 'dog2'
  | 'dog3'
  | 'dog4'
  | 'monkey1'
  | 'monkey2'
  | 'monkey3'
  | 'monkey4'
  | 'monkey5';

const VOICE_SOURCES: Record<VoiceId, string> = {
  demon1: '/assets/aistudio/demon1_08953e9d.mp3',
  demon2: '/assets/aistudio/demon2_1612b7bd.mp3',
  dog1: '/assets/aistudio/dog1_8cb6b51d.mp3',
  dog2: '/assets/aistudio/dog2_954a712d.mp3',
  dog3: '/assets/aistudio/dog3_d350e174.mp3',
  dog4: '/assets/aistudio/dog4_15c96306.mp3',
  monkey1: '/assets/aistudio/monkey1_2808f631.mp3',
  monkey2: '/assets/aistudio/monkey2_9176149f.mp3',
  monkey3: '/assets/aistudio/monkey3_5a333c58.mp3',
  monkey4: '/assets/aistudio/monkey4_bdea309e.mp3',
  monkey5: '/assets/aistudio/monkey5_5b347e31.mp3',
};

// Clear natural foreground voice level paired with balanced BGM
const VOICE_GAIN = 1.0;

const rawBufferPromises: Partial<Record<VoiceId, Promise<ArrayBuffer | null>>> =
  {};
const decodedBuffers: Partial<Record<VoiceId, AudioBuffer>> = {};
const decodePromises: Partial<Record<VoiceId, Promise<AudioBuffer | null>>> =
  {};
const htmlAudioCache: Partial<Record<VoiceId, HTMLAudioElement>> = {};

let activeSource: AudioBufferSourceNode | null = null;
let activeGain: GainNode | null = null;
let activeHtmlAudio: HTMLAudioElement | null = null;
let voiceToken = 0;

function getHtmlAudio(id: VoiceId): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  let audio = htmlAudioCache[id];
  if (!audio) {
    audio = new Audio(VOICE_SOURCES[id]);
    audio.preload = 'auto';
    audio.volume = 1;
    htmlAudioCache[id] = audio;
  }
  return audio;
}

function fetchRawAudio(id: VoiceId): Promise<ArrayBuffer | null> {
  const existing = rawBufferPromises[id];
  if (existing) return existing;

  const promise = fetch(VOICE_SOURCES[id])
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .catch(() => null);
  rawBufferPromises[id] = promise;
  return promise;
}

function ensureDecodedBuffer(id: VoiceId): Promise<AudioBuffer | null> {
  const cached = decodedBuffers[id];
  if (cached) return Promise.resolve(cached);

  const existing = decodePromises[id];
  if (existing) return existing;

  const promise = (async () => {
    const raw = await fetchRawAudio(id);
    if (!raw) return null;

    const ctx = getAudioContext();
    if (!ctx) return null;

    try {
      const buffer = await ctx.decodeAudioData(raw.slice(0));
      decodedBuffers[id] = buffer;
      return buffer;
    } catch {
      return null;
    }
  })();

  decodePromises[id] = promise;
  return promise;
}

export function preloadAllVoices(): void {
  if (typeof window === 'undefined') return;
  const order: VoiceId[] = [
    'demon1',
    'monkey1',
    'dog1',
    'dog2',
    'dog3',
    'monkey2',
    'monkey3',
    'monkey4',
    'dog4',
    'monkey5',
    'demon2',
  ];
  for (const id of order) {
    getHtmlAudio(id)?.load();
    void ensureDecodedBuffer(id);
  }
}

function stopCurrentInternal(restoreBgm: boolean): void {
  if (activeSource && activeGain) {
    const sourceToStop = activeSource;
    const gainToFade = activeGain;
    activeSource = null;
    activeGain = null;
    sourceToStop.onended = null;

    try {
      const ctx = gainToFade.context;
      const now = ctx.currentTime;
      gainToFade.gain.cancelScheduledValues(now);
      gainToFade.gain.setValueAtTime(
        Math.max(0.0001, gainToFade.gain.value),
        now,
      );
      gainToFade.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
      sourceToStop.stop(now + 0.025);
      window.setTimeout(() => {
        try {
          sourceToStop.disconnect();
          gainToFade.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }, 45);
    } catch {
      try {
        sourceToStop.stop();
        sourceToStop.disconnect();
        gainToFade.disconnect();
      } catch {
        // Ignore stop errors
      }
    }
  }

  if (activeHtmlAudio) {
    const audio = activeHtmlAudio;
    activeHtmlAudio = null;
    audio.onended = null;
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch {
      // Ignore pause errors
    }
  }

  if (restoreBgm) {
    setBgmDucking(false);
  }
}

export function stopVoice(): void {
  voiceToken += 1;
  stopCurrentInternal(true);
}

export function playVoice(id: VoiceId): void {
  voiceToken += 1;
  const currentToken = voiceToken;

  stopCurrentInternal(false);
  setBgmDucking(true);

  const ctx = getAudioContext();
  const cachedBuffer = decodedBuffers[id];

  if (ctx && cachedBuffer && ctx.state === 'running') {
    try {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      source.buffer = cachedBuffer;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(VOICE_GAIN, now + 0.025);

      source.connect(gain);
      gain.connect(ctx.destination);

      source.onended = () => {
        if (activeSource === source) {
          activeSource = null;
          activeGain = null;
        }
        try {
          source.disconnect();
          gain.disconnect();
        } catch {
          // Ignore disconnect errors
        }
        if (currentToken === voiceToken) {
          setBgmDucking(false);
        }
      };

      activeSource = source;
      activeGain = gain;
      source.start(0);
      return;
    } catch {
      // Fall back to HTMLAudio below
    }
  }

  const htmlAudio = getHtmlAudio(id);
  if (htmlAudio) {
    htmlAudio.currentTime = 0;
    htmlAudio.volume = 1;
    htmlAudio.onended = () => {
      if (activeHtmlAudio === htmlAudio) {
        activeHtmlAudio = null;
      }
      if (currentToken === voiceToken) {
        setBgmDucking(false);
      }
    };
    activeHtmlAudio = htmlAudio;

    const playPromise = htmlAudio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (activeHtmlAudio === htmlAudio) {
          activeHtmlAudio = null;
        }
        if (currentToken === voiceToken) {
          setBgmDucking(false);
        }
      });
    }
  } else {
    setBgmDucking(false);
  }

  if (ctx && !cachedBuffer) {
    void ensureDecodedBuffer(id);
  }
}
