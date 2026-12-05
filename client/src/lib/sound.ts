let audio: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}

function context(): AudioContext | null {
  if (!audio) {
    try {
      audio = new AudioContext();
    } catch {
      return null;
    }
  }
  return audio;
}

// os browsers só deixam tocar som depois de um gesto do utilizador
window.addEventListener('pointerdown', () => {
  const c = context();
  if (c?.state === 'suspended') void c.resume();
});

/** Som seco de uma peça a bater na mesa. */
export function clack() {
  const c = enabled ? context() : null;
  if (!c) return;
  const n = Math.floor(c.sampleRate * 0.07);
  const buffer = c.createBuffer(1, n, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const source = c.createBufferSource();
  source.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1700;
  filter.Q.value = 0.9;
  const gain = c.createGain();
  gain.gain.value = 0.5;
  source.connect(filter).connect(gain).connect(c.destination);
  source.start();
}

export function tone(frequencies: number[], duration: number, type: OscillatorType = 'triangle') {
  const c = enabled ? context() : null;
  if (!c) return;
  frequencies.forEach((frequency, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    const start = c.currentTime + i * duration * 0.8;
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.16, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain).connect(c.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  });
}
