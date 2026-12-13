class SoundEngine {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playSuccess() {
    this.playTone(587.33, 0.12, 'sine', 0.07, 0);
    this.playTone(880, 0.18, 'sine', 0.07, 0.09);
  }

  playWater() {
    this.playTone(440, 0.1, 'sine', 0.06, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.06, 0.07);
  }

  playNotification() {
    this.playTone(523.25, 0.12, 'triangle', 0.06, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.06, 0.1);
    this.playTone(783.99, 0.2, 'triangle', 0.06, 0.2);
  }

  playTimerDone() {
    this.playTone(784, 0.15, 'square', 0.05, 0);
    this.playTone(784, 0.15, 'square', 0.05, 0.2);
    this.playTone(1046.5, 0.3, 'square', 0.06, 0.4);
  }
}

export const soundEngine = new SoundEngine();
