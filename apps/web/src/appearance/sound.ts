type SoundStorage = Pick<Storage, 'getItem' | 'setItem'>;
type SoundAudio = Pick<HTMLAudioElement, 'currentTime' | 'pause' | 'play'>;

export type SoundEvent = 'success' | 'hint' | 'lesson' | 'module';

interface SoundPlaybackOptions {
    enabled?: boolean;
    createAudio?: (source: string) => SoundAudio;
}

const soundStorageKey = 'rdlearn.sound';
const soundSources: Record<SoundEvent, string> = {
    success: new URL('../assets/sounds/success.mp3', import.meta.url).href,
    hint: new URL('../assets/sounds/hint.mp3', import.meta.url).href,
    lesson: new URL('../assets/sounds/lesson.mp3', import.meta.url).href,
    module: new URL('../assets/sounds/module.mp3', import.meta.url).href,
};

let activeAudio: SoundAudio | null = null;

function getBrowserStorage(): SoundStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    } catch {
        return undefined;
    }
}

export function readSoundEnabled(storage: SoundStorage | undefined = getBrowserStorage()): boolean {
    try {
        return storage?.getItem(soundStorageKey) === 'on';
    } catch {
        return false;
    }
}

export function hasSoundPreference(storage: SoundStorage | undefined = getBrowserStorage()): boolean {
    try {
        const preference = storage?.getItem(soundStorageKey);
        return preference === 'on' || preference === 'off';
    } catch {
        return true;
    }
}

export function saveSoundEnabled(enabled: boolean, storage: SoundStorage | undefined = getBrowserStorage()): void {
    try {
        storage?.setItem(soundStorageKey, enabled ? 'on' : 'off');
    } catch {
        // Keep the in-memory preference usable when browser storage is unavailable.
    }
}

export function playSound(event: SoundEvent, options: SoundPlaybackOptions = {}): boolean {
    if (!(options.enabled ?? readSoundEnabled())) return false;

    try {
        activeAudio?.pause();
        const audio = (options.createAudio ?? createBrowserAudio)(soundSources[event]);
        activeAudio = audio;
        audio.currentTime = 0;
        void audio.play().catch(() => {
            if (activeAudio === audio) activeAudio = null;
        });
        return true;
    } catch {
        activeAudio = null;
        return false;
    }
}

function createBrowserAudio(source: string): SoundAudio {
    if (typeof Audio === 'undefined') throw new Error('Audio playback is unavailable.');
    return new Audio(source);
}
