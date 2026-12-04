/**
 * Shared Gatepass Audio & Natural Speech Feedback Utilities
 *
 * Uses a single reused AudioContext and selects the cleanest Natural/Google
 * English voice available in Chrome or Edge WebView2 at normal cadence (rate 1.0)
 * with anti-clipping spacing after chimes/cancellations.
 */

let sharedAudioCtx: AudioContext | null = null;
let cachedBestVoice: SpeechSynthesisVoice | null = null;
let activeUtteranceRef: SpeechSynthesisUtterance | null = null;
let pendingSpeechTimer: ReturnType<typeof setTimeout> | null = null;

function getAudioContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    try {
        const AudioCtor = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtor) return null;
        if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
            sharedAudioCtx = new AudioCtor();
        }
        if (sharedAudioCtx.state === "suspended") {
            sharedAudioCtx.resume().catch(() => {});
        }
        return sharedAudioCtx;
    } catch {
        return null;
    }
}

export function playGateChime(): void {
    try {
        const ctx = getAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
        notes.forEach((freq, index) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, now + index * 0.075);
            gain.gain.setValueAtTime(0.11, now + index * 0.075);
            gain.gain.exponentialRampToValueAtTime(0.008, now + index * 0.075 + 0.22);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + index * 0.075);
            osc.stop(now + index * 0.075 + 0.26);
        });
    } catch (e) {
        console.error("Audio chime error:", e);
    }
}

export function playGateWarningBuzz(): void {
    try {
        const ctx = getAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.linearRampToValueAtTime(70, now + 0.32);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.34);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.36);
    } catch (e) {
        console.error("Audio buzzer error:", e);
    }
}

function scoreVoiceQuality(voice: SpeechSynthesisVoice): number {
    const name = (voice.name || "").toLowerCase();
    const lang = (voice.lang || "").toLowerCase();
    let score = 0;

    if (lang.startsWith("en-us")) score += 40;
    else if (lang.startsWith("en-in")) score += 38;
    else if (lang.startsWith("en-gb")) score += 35;
    else if (lang.startsWith("en")) score += 25;
    else return -100;

    // Prefer crisp Chrome Google TTS and Edge Natural Neural voices
    if (name.includes("natural")) score += 120;
    if (name.includes("aria") || name.includes("jenny") || name.includes("neerja")) score += 50;
    if (name.includes("google")) score += 100;
    if (name.includes("online")) score += 40;
    if (name.includes("zira") || name.includes("samantha") || name.includes("heera")) score += 20;
    if (name.includes("david") || name.includes("ravi")) score += 10;
    if (voice.default) score += 5;

    return score;
}

export function pickBestGateVoice(): SpeechSynthesisVoice | null {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
    try {
        const voices = window.speechSynthesis.getVoices() || [];
        if (voices.length === 0) return cachedBestVoice;
        let best: SpeechSynthesisVoice | null = null;
        let bestScore = -999;
        for (const v of voices) {
            const s = scoreVoiceQuality(v);
            if (s > bestScore) {
                bestScore = s;
                best = v;
            }
        }
        if (best) cachedBestVoice = best;
        return cachedBestVoice;
    } catch {
        return null;
    }
}

export function warmupGateVoices(): void {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
        pickBestGateVoice();
        if (typeof window.speechSynthesis.addEventListener === "function") {
            const handler = () => {
                pickBestGateVoice();
            };
            window.speechSynthesis.addEventListener("voiceschanged", handler, { once: true });
        }
    } catch {}
}

export function speakGateStatus(text: string, delayMs = 150): void {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return;
    try {
        if (pendingSpeechTimer) {
            clearTimeout(pendingSpeechTimer);
            pendingSpeechTimer = null;
        }
        // Cancel previous clipped/queued speech cleanly BEFORE scheduling next utterance
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
            window.speechSynthesis.cancel();
        }
        // Resume if Chromium/WebView2 paused queue
        if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
        }

        const effectiveDelay = Math.max(40, delayMs);
        pendingSpeechTimer = setTimeout(() => {
            pendingSpeechTimer = null;
            try {
                const voice = pickBestGateVoice();
                const utterance = new SpeechSynthesisUtterance(text);
                if (voice) {
                    utterance.voice = voice;
                    utterance.lang = voice.lang || "en-US";
                } else {
                    utterance.lang = "en-US";
                }
                utterance.rate = 1.0;
                utterance.pitch = 1.0;
                utterance.volume = 1.0;
                activeUtteranceRef = utterance;
                utterance.onend = () => {
                    if (activeUtteranceRef === utterance) activeUtteranceRef = null;
                };
                utterance.onerror = () => {
                    if (activeUtteranceRef === utterance) activeUtteranceRef = null;
                };
                window.speechSynthesis.speak(utterance);
            } catch (e) {
                console.error("Speech synthesis error:", e);
            }
        }, effectiveDelay);
    } catch (e) {
        console.error("Speech synthesis setup error:", e);
    }
}
