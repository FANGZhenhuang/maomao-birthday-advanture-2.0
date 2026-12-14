import {getAudioContext} from './sound';

export type BgmTrackId = 'general' | 'demon' | 'win' | 'birthday';

const BGM_SOURCES: Record<BgmTrackId, string> = {
  general: '/assets/aistudio/general-bgm_200d2c8c.mp3',
  demon: '/assets/aistudio/demon-bgm_3b6ce4a1.mp3',
  win: '/assets/aistudio/win-bgm_f4ba8bc4.mp3',
  birthday: '/assets/aistudio/birthday_409fc61f.mp3',
};

// Balanced permanent volumes matched by perceived loudness (dB) across all tracks
const BGM_TRACK_VOLUMES: Record<BgmTrackId, number> = {
  general: 0.34,
  demon: 0.11,
  win: 0.18,
  birthday: 0.88,
};

// Keep BGM steady without pumping up/down during dialogues
const DUCK_MULTIPLIER = 1.0;

const rawBufferPromises: Partial<Record<BgmTrackId, Promise<ArrayBuffer | null>>> =
  {};
const decodedBuffers: Partial<Record<BgmTrackId, AudioBuffer>> = {};
const decodePromises: Partial<
  Record<BgmTrackId, Promise<AudioBuffer | null>>
> = {};
const htmlAudioCache: Partial<Record<BgmTrackId, HTMLAudioElement>> = {};

let desiredTrack: BgmTrackId | null = null;
let playingTrack: BgmTrackId | null = null;
let activeSource: AudioBufferSourceNode | null = null;
let activeGain: GainNode | null = null;
let activeHtmlAudio: HTMLAudioElement | null = null;
let isDucked = false;
let playToken = 0;

function getEffectiveVolume(track: BgmTrackId): number {
  return BGM_TRACK_VOLUMES[track] * (isDucked ? DUCK_MULTIPLIER : 1);
}

export function getBgmTrackForPage(page: number): BgmTrackId {
  if (page === 2) return 'demon';
  if (page === 10) return 'win';
  if (page === 11) return 'birthday';
  return 'general';
}

function getHtmlAudio(track: BgmTrackId): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  let audio = htmlAudioCache[track];
  if (!audio) {
    audio = new Audio(BGM_SOURCES[track]);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = getEffectiveVolume(track);
    htmlAudioCache[track] = audio;
  }
  return audio;
}

function fetchRawAudio(track: BgmTrackId): Promise<ArrayBuffer | null> {
  const existing = rawBufferPromises[track];
  if (existing) return existing;

  const promise = fetch(BGM_SOURCES[track])
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .catch(() => null);
  rawBufferPromises[track] = promise;
  return promise;
}

function ensureDecodedBuffer(track: BgmTrackId): Promise<AudioBuffer | null> {
  const cached = decodedBuffers[track];
  if (cached) return Promise.resolve(cached);

  const existing = decodePromises[track];
  if (existing) return existing;

  const promise = (async () => {
    const raw = await fetchRawAudio(track);
    if (!raw) return null;

    const ctx = getAudioContext();
    if (!ctx) return null;

    try {
      const buffer = await ctx.decodeAudioData(raw.slice(0));
      decodedBuffers[track] = buffer;
      return buffer;
    } catch {
      return null;
    }
  })();

  decodePromises[track] = promise;
  return promise;
}

export function preloadAllBgm(): void {
  if (typeof window === 'undefined') return;
  const order: BgmTrackId[] = ['general', 'demon', 'win', 'birthday'];
  for (const track of order) {
    getHtmlAudio(track)?.load();
    void ensureDecodedBuffer(track);
  }
}

export function setBgmDucking(ducked: boolean): void {
  if (isDucked === ducked) return;
  isDucked = ducked;

  const track = playingTrack;
  if (!track) return;

  const targetVolume = getEffectiveVolume(track);

  if (activeGain) {
    try {
      const ctx = activeGain.context;
      const now = ctx.currentTime;
      activeGain.gain.cancelScheduledValues(now);
      activeGain.gain.setValueAtTime(activeGain.gain.value, now);
      activeGain.gain.linearRampToValueAtTime(
        targetVolume,
        now + (ducked ? 0.32 : 0.6),
      );
    } catch {
      // Ignore gain ramp errors
    }
  }

  if (activeHtmlAudio) {
    activeHtmlAudio.volume = targetVolume;
  }
}

function stopActivePlayback(): void {
  if (activeSource && activeGain) {
    const sourceToStop = activeSource;
    const gainToFade = activeGain;
    activeSource = null;
    activeGain = null;

    try {
      const ctx = gainToFade.context;
      const now = ctx.currentTime;
      gainToFade.gain.cancelScheduledValues(now);
      gainToFade.gain.setValueAtTime(
        Math.max(0.0001, gainToFade.gain.value),
        now,
      );
      gainToFade.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      sourceToStop.stop(now + 0.28);
      sourceToStop.onended = () => {
        try {
          sourceToStop.disconnect();
          gainToFade.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      };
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
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch {
      // Ignore pause errors
    }
    activeHtmlAudio = null;
  }

  playingTrack = null;
}

function startWebAudioBuffer(
  track: BgmTrackId,
  buffer: AudioBuffer,
  ctx: AudioContext,
): boolean {
  try {
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;

    const now = ctx.currentTime;
    const targetVolume = getEffectiveVolume(track);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.0001, targetVolume), now + 0.28);

    source.connect(gain);
    gain.connect(ctx.destination);
    source.start(0);

    activeSource = source;
    activeGain = gain;
    playingTrack = track;
    return true;
  } catch {
    return false;
  }
}

function attemptStartTrack(track: BgmTrackId, token: number): void {
  if (token !== playToken || desiredTrack !== track) return;
  if (playingTrack === track && (activeSource || activeHtmlAudio)) return;

  const ctx = getAudioContext();
  const cachedBuffer = decodedBuffers[track];

  if (ctx && cachedBuffer && ctx.state === 'running') {
    stopActivePlayback();
    if (startWebAudioBuffer(track, cachedBuffer, ctx)) {
      return;
    }
  }

  // Fallback to HTMLAudioElement immediately if buffer isn't decoded yet or AudioContext is resuming
  const htmlAudio = getHtmlAudio(track);
  if (htmlAudio) {
    stopActivePlayback();
    htmlAudio.currentTime = 0;
    htmlAudio.volume = getEffectiveVolume(track);
    htmlAudio.loop = true;
    activeHtmlAudio = htmlAudio;
    playingTrack = track;

    const playResult = htmlAudio.play();
    if (playResult && typeof playResult.catch === 'function') {
      playResult.catch(() => {
        if (activeHtmlAudio === htmlAudio) {
          activeHtmlAudio = null;
          if (playingTrack === track) {
            playingTrack = null;
          }
        }
      });
    }
  }

  // Keep Web Audio buffer decoded for instant gapless playback on future transitions
  if (ctx && !cachedBuffer) {
    void ensureDecodedBuffer(track).then((buffer) => {
      if (
        !buffer ||
        token !== playToken ||
        desiredTrack !== track ||
        playingTrack === track
      ) {
        return;
      }
      if (ctx.state === 'running') {
        stopActivePlayback();
        startWebAudioBuffer(track, buffer, ctx);
      }
    });
  }
}

export function setBgmTrack(track: BgmTrackId): void {
  if (
    desiredTrack === track &&
    playingTrack === track &&
    (activeSource || (activeHtmlAudio && !activeHtmlAudio.paused))
  ) {
    return;
  }

  const isSameTrackRetry = desiredTrack === track;
  desiredTrack = track;

  if (!isSameTrackRetry) {
    playToken += 1;
    stopActivePlayback();
  }

  attemptStartTrack(track, playToken);
}

export function unlockBgmPlayback(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().then(() => {
      if (desiredTrack && playingTrack !== desiredTrack) {
        attemptStartTrack(desiredTrack, playToken);
      }
    });
  }

  if (
    desiredTrack &&
    (playingTrack !== desiredTrack ||
      (!activeSource && (!activeHtmlAudio || activeHtmlAudio.paused)))
  ) {
    attemptStartTrack(desiredTrack, playToken);
  }
}

export function stopAllBgm(): void {
  playToken += 1;
  desiredTrack = null;
  isDucked = false;
  stopActivePlayback();
}
