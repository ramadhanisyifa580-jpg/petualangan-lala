// Procedural Web Audio API Engine: Cheerful Garden Music, Bird Chirps, SFX & Indonesian TTS

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private birdTimer: number | null = null;
  private isMusicPlaying = false;
  private isMuted = false;
  private volume = 0.7;
  private voiceEnabled = true;
  private noteIndex = 0;

  private readonly melodyNotes = [
    523.25, 659.25, 783.99, 659.25,
    880.0, 783.99, 659.25, 587.33,
    523.25, 587.33, 659.25, 783.99,
    659.25, 587.33, 523.25, 0,
  ];
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private noiseBuffer: AudioBuffer | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const refreshVoices = () => {
        try {
          this.cachedVoices = window.speechSynthesis.getVoices();
        } catch {
          this.cachedVoices = [];
        }
      };
      refreshVoices();
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
      } else {
        window.speechSynthesis.onvoiceschanged = refreshVoices;
      }
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.stopMusic();
      this.stopBirds();
      this.stopSpeaking();
    } else {
      this.startMusic();
      this.startBirds();
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  public setVoiceEnabled(enabled: boolean) {
    this.voiceEnabled = enabled;
    if (!enabled) this.stopSpeaking();
  }

  public unlockAndStart() {
    this.ensureContext();
    if (!this.isMuted) {
      this.startMusic();
      this.startBirds();
    }
  }

  public startMusic() {
    if (this.isMuted || this.isMusicPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.isMusicPlaying = true;

    const playStep = () => {
      if (!this.isMusicPlaying || this.isMuted) return;
      const audioCtx = this.ensureContext();
      if (!audioCtx) return;

      const freq = this.melodyNotes[this.noteIndex % this.melodyNotes.length];
      this.noteIndex += 1;
      const masterGain = this.volume;
      if (masterGain <= 0.01) return;

      if (freq > 0) {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.045 * masterGain, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.36);

        if ((this.noteIndex - 1) % 4 === 0) {
          const bassOsc = audioCtx.createOscillator();
          const bassGain = audioCtx.createGain();
          bassOsc.type = 'sine';
          bassOsc.frequency.setValueAtTime(freq / 4, now);
          bassGain.gain.setValueAtTime(0.001, now);
          bassGain.gain.exponentialRampToValueAtTime(0.035 * masterGain, now + 0.05);
          bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
          bassOsc.connect(bassGain);
          bassGain.connect(audioCtx.destination);
          bassOsc.start(now);
          bassOsc.stop(now + 0.58);
        }
      }
    };

    playStep();
    this.musicTimer = window.setInterval(playStep, 420);
  }

  public stopMusic() {
    this.isMusicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public startBirds() {
    if (this.isMuted || this.birdTimer !== null) return;
    this.birdTimer = window.setInterval(() => {
      if (!this.isMuted && this.volume > 0.05 && Math.random() > 0.35) {
        this.playBirdChirp();
      }
    }, 4200);
  }

  public stopBirds() {
    if (this.birdTimer !== null) {
      window.clearInterval(this.birdTimer);
      this.birdTimer = null;
    }
  }

  public playBirdChirp() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const v = this.volume;

    // Two gentle high-pitched bird tweets
    [0, 0.14].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const base = idx === 0 ? 2200 : 2600;
      const t = now + offset;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base + 700, t + 0.06);
      osc.frequency.exponentialRampToValueAtTime(base - 200, t + 0.1);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.04 * v, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  public playPop() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(820, now + 0.08);
    gain.gain.setValueAtTime(0.14 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playPickup() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880].forEach((f, idx) => {
      const t = now + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.14 * this.volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playJump() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.15);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.22);
    gain.gain.setValueAtTime(0.15 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playGateOpen() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((f, i) => {
      const t = now + i * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.13 * this.volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.35);
    });
  }

  public playSplash() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [340, 480, 640].forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, t + 0.09);
      gain.gain.setValueAtTime(0.13 * this.volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.14);
    });
  }

  public playSuccess() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.16 * this.volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  public playGentleError() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [330, 277].forEach((freq, idx) => {
      const t = now + idx * 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11 * this.volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playFanfare() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const fanfare = [
      { f: 523.25, t: 0 },
      { f: 659.25, t: 0.1 },
      { f: 783.99, t: 0.2 },
      { f: 1046.5, t: 0.34 },
      { f: 783.99, t: 0.48 },
      { f: 1046.5, t: 0.62 },
    ];
    fanfare.forEach(({ f, t }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + t);
      gain.gain.setValueAtTime(0.17 * this.volume, now + t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + t);
      osc.stop(now + t + 0.4);
    });
  }

  /** Crisp cutting-board chop + fresh veggie slice crunch */
  public playChop(sliceStep = 1) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const v = this.volume;

    // 1. Wooden cutting-board thud (pitch gently steps up per slice)
    const knockOsc = ctx.createOscillator();
    const knockGain = ctx.createGain();
    knockOsc.type = 'triangle';
    const baseFreq = 250 + Math.min(3, sliceStep) * 35;
    knockOsc.frequency.setValueAtTime(baseFreq, now);
    knockOsc.frequency.exponentialRampToValueAtTime(78, now + 0.065);
    knockGain.gain.setValueAtTime(0.24 * v, now);
    knockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    knockOsc.connect(knockGain);
    knockGain.connect(ctx.destination);
    knockOsc.start(now);
    knockOsc.stop(now + 0.09);

    // 2. Crisp vegetable slice crunch (band-passed noise burst)
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200 + sliceStep * 180, now);
    filter.Q.setValueAtTime(2.2, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.22 * v, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.065);

    // 3. Playful toy-knife woodblock accent
    const chimeOsc = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chimeOsc.type = 'sine';
    chimeOsc.frequency.setValueAtTime(760 + sliceStep * 110, now + 0.015);
    chimeGain.gain.setValueAtTime(0.09 * v, now + 0.015);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    chimeOsc.connect(chimeGain);
    chimeGain.connect(ctx.destination);
    chimeOsc.start(now + 0.015);
    chimeOsc.stop(now + 0.11);
  }

  /** Expressive soup-pot plop + broth splash + gentle pot ping */
  public playPotPlop(itemIndex = 1) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const v = this.volume;

    // 1. Buoyant water/broth bloop
    const plopOsc = ctx.createOscillator();
    const plopGain = ctx.createGain();
    plopOsc.type = 'sine';
    const base = 240 + Math.min(4, itemIndex) * 40;
    plopOsc.frequency.setValueAtTime(base * 1.15, now);
    plopOsc.frequency.exponentialRampToValueAtTime(base * 0.85, now + 0.045);
    plopOsc.frequency.exponentialRampToValueAtTime(base * 2.45, now + 0.16);
    plopGain.gain.setValueAtTime(0.22 * v, now);
    plopGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    plopOsc.connect(plopGain);
    plopGain.connect(ctx.destination);
    plopOsc.start(now);
    plopOsc.stop(now + 0.2);

    // 2. Soft liquid broth splash
    const splash = ctx.createBufferSource();
    splash.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1350, now + 0.03);
    filter.Q.setValueAtTime(1.4, now + 0.03);
    const splashGain = ctx.createGain();
    splashGain.gain.setValueAtTime(0.001, now);
    splashGain.gain.linearRampToValueAtTime(0.16 * v, now + 0.045);
    splashGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    splash.connect(filter);
    filter.connect(splashGain);
    splashGain.connect(ctx.destination);
    splash.start(now + 0.02);
    splash.stop(now + 0.19);

    // 3. Gentle cheerful stainless-pot chime
    const ping = ctx.createOscillator();
    const pingGain = ctx.createGain();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(660 + itemIndex * 110, now + 0.07);
    pingGain.gain.setValueAtTime(0.1 * v, now + 0.07);
    pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    ping.connect(pingGain);
    pingGain.connect(ctx.destination);
    ping.start(now + 0.07);
    ping.stop(now + 0.28);
  }

  private pickFemaleVoice(): { voice: SpeechSynthesisVoice | null; isExplicitMaleFallback: boolean } {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return { voice: null, isExplicitMaleFallback: false };
    }
    const liveVoices = window.speechSynthesis.getVoices();
    const voices = liveVoices.length > 0 ? liveVoices : this.cachedVoices;
    if (voices.length === 0) return { voice: null, isExplicitMaleFallback: false };

    const femaleHints =
      /gadis|damayanti|putri|siti|maya|ayu|sari|dewi|ratna|kartika|yasmin|google bahasa indonesia|female|woman|perempuan|wanita|girl|samantha|victoria|karen|zira|jenny|aria|hazel|libby/i;
    const maleHints =
      /\b(ardi|andika|budi|joko|rizki|agung|osman|male|man|pria|laki|david|mark|george|daniel|alex)\b/i;

    const idVoices = voices.filter(
      (v) => v.lang.toLowerCase().startsWith('id') || /indonesia|bahasa/i.test(v.name)
    );

    if (idVoices.length > 0) {
      let bestVoice: SpeechSynthesisVoice | null = null;
      let bestScore = -Infinity;
      for (const v of idVoices) {
        let score = 0;
        if (femaleHints.test(v.name)) score += 100;
        if (maleHints.test(v.name)) score -= 80;
        if (/google/i.test(v.name)) score += 20;
        if (/online|natural/i.test(v.name)) score += 15;
        if (score > bestScore) {
          bestScore = score;
          bestVoice = v;
        }
      }
      // If the only Indonesian voice is explicitly male (e.g. Microsoft Andika / Ardi),
      // prefer a Malay female voice (e.g. Microsoft Yasmin) if installed, otherwise pitch-shift higher.
      const onlyMaleId = bestVoice && maleHints.test(bestVoice.name);
      if (onlyMaleId) {
        const msFemale = voices.find(
          (v) => v.lang.toLowerCase().startsWith('ms') && femaleHints.test(v.name) && !maleHints.test(v.name)
        );
        if (msFemale) return { voice: msFemale, isExplicitMaleFallback: false };
        return { voice: bestVoice, isExplicitMaleFallback: true };
      }
      return { voice: bestVoice, isExplicitMaleFallback: false };
    }

    // Fallback when browser has no Indonesian TTS pack installed
    const anyFemale = voices.find(
      (v) => femaleHints.test(v.name) && !maleHints.test(v.name)
    );
    return { voice: anyFemale ?? null, isExplicitMaleFallback: false };
  }

  public speak(text: string) {
    if (this.isMuted || !this.voiceEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const { voice, isExplicitMaleFallback } = this.pickFemaleVoice();
      if (voice) {
        utter.voice = voice;
        utter.lang = voice.lang || 'id-ID';
      } else {
        utter.lang = 'id-ID';
      }
      utter.rate = 0.96;
      // Use a warm feminine pitch; raise pitch if OS only exposes a male fallback voice
      utter.pitch = isExplicitMaleFallback ? 1.48 : 1.24;
      utter.volume = this.volume;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore unavailable TTS
    }
  }

  public stopSpeaking() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }
}

export const soundEngine = new SoundEngine();
