// Getekende plant/wortel in zes fases (0 zaadje … 5 gouden wortel).
// fase: 0..5 · opties.gezicht: ogen en mond tonen · opties.staat: idle | blij | droef | spring
// Alles is inline SVG met CSS-variabelen, zodat licht en donker vanzelf werken.

const blad = (fase) => {
  if (fase === 0) return '';
  if (fase === 1) return `
    <g class="loof" style="transform-origin:60px 68px"><path d="M60 50c-2-10-10-16-20-15 2 9 9 15 20 15z" fill="var(--blad)"/>
    <path d="M60 50c2-12 11-19 22-18-2 11-11 18-22 18z" fill="var(--blad-licht)"/>
    <path d="M60 68V48" stroke="var(--blad)" stroke-width="3.5" stroke-linecap="round"/></g>`;
  const h = fase >= 4 ? 1.15 : 1;
  return `<g class="loof" style="transform-origin:60px 40px">
    <path d="M60 40c-4-14-16-22-30-20 4 11 15 19 30 20z" fill="var(--blad)" transform="scale(${h}) translate(${(1 - h) * 52} ${(1 - h) * 35})"/>
    <path d="M60 40c4-16 17-24 31-22-5 12-16 20-31 22z" fill="var(--blad-licht)" transform="scale(${h}) translate(${(1 - h) * 52} ${(1 - h) * 35})"/>
    <path d="M60 42c0-12 3-22 8-28" stroke="var(--blad)" stroke-width="4" fill="none" stroke-linecap="round"/>
  </g>`;
};

const lijf = (fase) => {
  const kleur = fase === 5 ? 'url(#goud)' : 'var(--wortel)';
  if (fase <= 1) return '';
  if (fase === 2) return `<path d="M48 62c0-6 5-10 12-10s12 4 12 10c0 10-6 20-12 20s-12-10-12-20z" fill="${kleur}" stroke="var(--plant-lijn)" stroke-width="3.5"/>`;
  if (fase === 3) return `<path d="M40 54c0-9 9-15 20-15s20 6 20 15c0 20-12 46-20 46S40 74 40 54z" fill="${kleur}" stroke="var(--plant-lijn)" stroke-width="4"/>
    <path d="M46 66h7M66 78h7" stroke="var(--plant-lijn)" stroke-width="3" stroke-linecap="round" opacity=".35"/>`;
  return `<path d="M34 50c0-10 11-17 26-17s26 7 26 17c0 24-15 62-26 62S34 74 34 50z" fill="${kleur}" stroke="var(--plant-lijn)" stroke-width="4"/>
    <path d="M41 64h8M70 76h9M47 90h7" stroke="var(--plant-lijn)" stroke-width="3" stroke-linecap="round" opacity=".35"/>`;
};

const gezicht = (fase) => {
  if (fase < 2) return `<g class="ogen"><circle cx="53" cy="83" r="2.8" fill="var(--plant-lijn)"/><circle cx="67" cy="83" r="2.8" fill="var(--plant-lijn)"/></g>
    <path class="mond-blij" d="M55 89c3 3 7 3 10 0" fill="none" stroke="var(--plant-lijn)" stroke-width="3" stroke-linecap="round"/>
    <path class="mond-droef" d="M55 92c3-3 7-3 10 0" fill="none" stroke="var(--plant-lijn)" stroke-width="3" stroke-linecap="round"/>`;
  const y = fase === 2 ? 64 : fase === 3 ? 56 : 58, dx = fase === 2 ? 5 : 9, r = fase === 2 ? 2.6 : 4.2;
  const m = y + (fase === 2 ? 7 : 14);
  return `<g class="ogen"><circle cx="${60 - dx}" cy="${y}" r="${r}" fill="var(--plant-lijn)"/><circle cx="${60 + dx}" cy="${y}" r="${r}" fill="var(--plant-lijn)"/></g>
    <path class="mond-blij" d="M${60 - dx} ${m}c${dx * .6} ${dx * .8} ${dx * 1.4} ${dx * .8} ${dx * 2} 0" fill="none" stroke="var(--plant-lijn)" stroke-width="3.5" stroke-linecap="round"/>
    <path class="mond-droef" d="M${60 - dx} ${m + 4}c${dx * .6} -${dx * .7} ${dx * 1.4} -${dx * .7} ${dx * 2} 0" fill="none" stroke="var(--plant-lijn)" stroke-width="3.5" stroke-linecap="round"/>`;
};

// Zaadje (fase 0 en 1): een boontje met gezicht dat in de aarde zit.
const grond = (fase) => fase <= 1
  ? `<ellipse cx="60" cy="96" rx="34" ry="10" fill="var(--aarde)"/>
     <path d="M42 88c0-13 8-21 18-21s18 8 18 21c0 6-8 9-18 9s-18-3-18-9z" fill="var(--zaad)" stroke="var(--plant-lijn)" stroke-width="3.5"/>`
  : '';

const glans = (fase) => fase === 5
  ? `<g class="glinster" fill="var(--goud-licht)"><path d="M95 30l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M24 74l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/></g>`
  : '';

export function plant(fase = 3, { gezicht: metGezicht = true, staat = 'idle', klasse = '', label } = {}) {
  const f = Math.max(0, Math.min(5, fase));
  return `<svg class="plant ${klasse}" data-fase="${f}" data-staat="${staat}" viewBox="0 0 120 120" role="img" aria-label="${label ?? 'Wortel'}">
    <defs><linearGradient id="goud" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--goud-licht)"/><stop offset="1" stop-color="var(--goud)"/></linearGradient></defs>
    ${grond(f)}<g class="lijf">${blad(f)}${lijf(f)}${metGezicht ? gezicht(f) : ''}</g>${glans(f)}
  </svg>`;
}

// Vlam voor de streak, getekend (geen emoji).
export const vlam = (aan = true) => `<svg class="vlam ${aan ? 'aan' : ''}" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z" fill="currentColor"/>
  <path d="M12 13c1 2 3 3 3 5a3 3 0 0 1-6 0c0-1 1-2 1.5-2.5.2 1 .8 1.5 1.5 1.5 0-1.5-.5-2.5 0-4z" fill="var(--vlam-hart)"/></svg>`;

export const icoon = {
  bouw: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11h18v8H3zM6 11V8h4v3M14 11V8h4v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  tuin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16M7 20c0-4 2-7 5-8M17 20c0-3-1.5-5-4-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 12c-1-4 1-7 5-8 0 4-2 7-5 8zM12 12C10 9 7 8 4 9c1 3 4 4 8 3z" fill="currentColor"/></svg>',
  profiel: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  sluit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
  terug: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  slot: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>',
  vink: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ster: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" fill="currentColor"/></svg>',
  boek: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 6v14" stroke="currentColor" stroke-width="2"/></svg>',
  klok: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  doel: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
  herhaal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 8a8 8 0 1 0 1 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M20 3v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
