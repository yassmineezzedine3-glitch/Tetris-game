/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class SoundService {
  private ctx: AudioContext | null = null;

  private initCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  private playTone(freq: number, type: OscillatorType, duration: number, volume: number = 0.1) {
    this.initCtx();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playMove() {
    this.playTone(150, 'sine', 0.1, 0.05);
  }

  playRotate() {
    this.playTone(300, 'triangle', 0.1, 0.05);
  }

  playDrop() {
    this.playTone(80, 'sine', 0.2, 0.2);
  }

  playLand() {
    this.playTone(120, 'sine', 0.05, 0.03);
  }

  playClear() {
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const duration = 0.4;
    
    // Arpeggio
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, now + i * 0.05);
      
      gain.gain.setValueAtTime(0.03, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.05 + 0.2);
      
      osc.connect(gain);
      gain.connect(this.ctx!.destination);
      
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.2);
    });
  }

  playGameOver() {
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 1.5);

    gain.gain.setValueAtTime(0.1, now);
    gain.gain.linearRampToValueAtTime(0, now + 1.5);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(now + 1.5);
  }

  private musicInterval: any = null;
  private musicNotes = [
    659.25, 493.88, 523.25, 587.33, 523.25, 493.88, 440.00, 440.00, 
    523.25, 659.25, 587.33, 523.25, 493.88, 523.25, 587.33, 659.25,
    523.25, 440.00, 440.00
  ];
  private currentNote = 0;

  startMusic() {
    this.initCtx();
    if (!this.ctx || this.musicInterval) return;

    const playNext = () => {
      const freq = this.musicNotes[this.currentNote];
      const duration = 0.25;
      
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, this.ctx!.currentTime);
      
      gain.gain.setValueAtTime(0.02, this.ctx!.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx!.currentTime + duration);
      
      osc.connect(gain);
      gain.connect(this.ctx!.destination);
      
      osc.start();
      osc.stop(this.ctx!.currentTime + duration);
      
      this.currentNote = (this.currentNote + 1) % this.musicNotes.length;
    };

    this.musicInterval = setInterval(playNext, 250);
  }

  stopMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}

export const soundService = new SoundService();
