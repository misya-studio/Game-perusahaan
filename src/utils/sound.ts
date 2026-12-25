class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainPeak = 0.06, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playHire() {
    this.playTone(523.25, 0.14, 'triangle', 0.05, 0);
    this.playTone(659.25, 0.18, 'triangle', 0.05, 0.08);
  }

  playBonus() {
    this.playTone(587.33, 0.1, 'sine', 0.045, 0);
    this.playTone(783.99, 0.14, 'sine', 0.045, 0.06);
    this.playTone(1046.5, 0.2, 'sine', 0.04, 0.12);
  }

  playMonthClose(profitable: boolean) {
    if (profitable) {
      this.playTone(440, 0.12, 'triangle', 0.05, 0);
      this.playTone(554.37, 0.14, 'triangle', 0.05, 0.07);
      this.playTone(659.25, 0.22, 'triangle', 0.05, 0.14);
    } else {
      this.playTone(329.63, 0.15, 'sine', 0.05, 0);
      this.playTone(261.63, 0.24, 'sine', 0.05, 0.1);
    }
  }

  playAlert() {
    this.playTone(280, 0.18, 'triangle', 0.05, 0);
    this.playTone(220, 0.22, 'triangle', 0.05, 0.11);
  }
}

export const soundFX = new SoundEngine();
