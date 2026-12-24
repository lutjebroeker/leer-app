// Korte tonen via Web Audio. Geen bestanden. Op iOS pas na een tik van de gebruiker hoorbaar.
let ctx = null;
let aan = true;
export const zetGeluid = (v) => { aan = v; };

function toon(freq, start, duur, { type = 'sine', volume = 0.18 } = {}) {
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + duur + 0.05);
}

function klaar() {
  if (!aan) return false;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  } catch { return false; }
}

export const geluid = {
  goed() { if (klaar()) { toon(660, 0, 0.12, { type: 'triangle' }); toon(990, 0.08, 0.22, { type: 'triangle' }); } },
  fout() { if (klaar()) { toon(196, 0, 0.18, { type: 'square', volume: 0.06 }); toon(147, 0.1, 0.25, { type: 'square', volume: 0.06 }); } },
  hap() { if (klaar()) [0, 0.16, 0.42, 0.58].forEach((s, i) => toon(i % 2 ? 150 : 210, s, 0.07, { type: 'sawtooth', volume: 0.05 })); },
  tik() { if (klaar()) toon(880, 0, 0.05, { volume: 0.06 }); },
  klaar() { if (klaar()) [523, 659, 784, 1047].forEach((f, i) => toon(f, i * 0.09, 0.35, { type: 'triangle', volume: 0.15 })); },
};

// Voorlezen met de stem die al op het toestel staat: gratis en zonder server. Geeft false als dat niet kan.
export function spreek(tekst, taal) {
  if (!('speechSynthesis' in window)) return false;
  const stemmen = speechSynthesis.getVoices(), kort = taal.slice(0, 2).toLowerCase(), stem = stemmen.find((s) => s.lang.replace('_', '-') === taal) ?? stemmen.find((s) => s.lang.toLowerCase().startsWith(kort));
  if (stemmen.length && !stem) return false; // zonder passende stem klinkt het als Nederlands
  const u = new SpeechSynthesisUtterance(tekst); u.lang = taal; u.rate = .85; if (stem) u.voice = stem;
  speechSynthesis.cancel(); speechSynthesis.speak(u); return true;
}
