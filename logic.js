// Règles du jeu : tout (XP, niveau, quêtes, records) se recalcule depuis l'historique des séances.
// Séance : { id, t: fin en ms, start, name, ex: [{ n: nom, m: muscle, sets: [{ kg, r, ok }] }] }

const MUSCLES = ['Pectoraux', 'Dos', 'Épaules', 'Bras', 'Jambes', 'Abdos'];

// nom, muscle, reps min, reps max, repos en s
const EXOS = [
  ['Développé couché', 'Pectoraux', 6, 10, 150],
  ['Développé incliné haltères', 'Pectoraux', 8, 12, 120],
  ['Écarté à la poulie', 'Pectoraux', 10, 15, 75],
  ['Dips', 'Pectoraux', 5, 12, 120],
  ['Tirage vertical', 'Dos', 8, 12, 120],
  ['Rowing barre', 'Dos', 6, 10, 150],
  ['Rowing à la poulie', 'Dos', 8, 12, 120],
  ['Tractions', 'Dos', 4, 12, 150],
  ['Soulevé de terre', 'Dos', 4, 8, 180],
  ['Développé militaire', 'Épaules', 6, 10, 150],
  ['Élévations latérales', 'Épaules', 12, 20, 75],
  ['Face pull', 'Épaules', 12, 20, 75],
  ['Curl haltères', 'Bras', 8, 12, 75],
  ['Curl à la poulie', 'Bras', 10, 15, 75],
  ['Extension triceps poulie', 'Bras', 10, 15, 75],
  ['Squat', 'Jambes', 6, 10, 180],
  ['Presse à cuisses', 'Jambes', 8, 12, 150],
  ['Soulevé de terre roumain', 'Jambes', 8, 12, 150],
  ['Leg extension', 'Jambes', 10, 15, 90],
  ['Leg curl', 'Jambes', 10, 15, 90],
  ['Hip thrust', 'Jambes', 8, 12, 120],
  ['Mollets debout', 'Jambes', 10, 20, 60],
  ['Crunch à la poulie', 'Abdos', 10, 15, 60],
  ['Crunch', 'Abdos', 12, 20, 60],
  ['Relevé de genoux', 'Abdos', 8, 15, 60],
].map(([n, m, lo, hi, rest]) => ({ n, m, lo, hi, rest }));

const PROGRAMS = {
  push: { name: 'Poussée', main: ['Pectoraux'], list: ['Développé couché', 'Développé incliné haltères', 'Développé militaire', 'Élévations latérales', 'Extension triceps poulie'] },
  pull: { name: 'Tirage', main: ['Dos'], list: ['Tirage vertical', 'Rowing barre', 'Face pull', 'Curl haltères', 'Relevé de genoux'] },
  legs: { name: 'Jambes', main: ['Jambes'], list: ['Squat', 'Soulevé de terre roumain', 'Presse à cuisses', 'Mollets debout', 'Crunch'] },
  full: { name: 'Corps entier', main: ['Pectoraux', 'Dos', 'Jambes'], list: ['Squat', 'Développé couché', 'Tirage vertical', 'Développé militaire', 'Crunch'] },
};

const pad = n => String(n).padStart(2, '0');
const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
// Numéro de jour local, insensible au changement d'heure
const dayNum = t => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const weekNum = t => Math.floor((dayNum(t) + 3) / 7); // semaine du lundi
const monthNum = t => { const d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); };

const doneSets = s => s.ex.flatMap(e => e.sets.filter(x => x.ok && x.r > 0));
const setScore = x => (x.kg || 0) * (1 + Math.min(x.r, 30) / 30) + x.r / 1000; // 1RM estimé (Epley), reps si sans charge

const METRICS = {
  seances: s => s.length,
  series: s => s.reduce((a, x) => a + x.nSets, 0),
  reps: s => s.reduce((a, x) => a + x.nReps, 0),
  muscles: s => new Set(s.flatMap(x => x.muscles)).size,
  exos: s => new Set(s.flatMap(x => x.exos)).size,
  records: s => s.reduce((a, x) => a + x.records.length, 0),
};

// Changer ces quêtes change aussi l'XP des périodes passées.
const DAILY_POOL = [
  { label: 'Valider 12 séries', k: 'series', goal: 12, xp: 30 },
  { label: 'Cumuler 100 répétitions', k: 'reps', goal: 100, xp: 30 },
  { label: 'Travailler 3 groupes musculaires', k: 'muscles', goal: 3, xp: 30 },
  { label: 'Enchaîner 4 exercices', k: 'exos', goal: 4, xp: 30 },
];
const QUESTS = {
  day: { name: 'Quotidiennes', num: dayNum, of: n => [{ label: 'Terminer une séance', k: 'seances', goal: 1, xp: 40 }, DAILY_POOL[n % 4], DAILY_POOL[(n + 1) % 4]] },
  week: { name: 'Hebdomadaires', num: weekNum, of: n => [{ label: 'Terminer 3 séances', k: 'seances', goal: 3, xp: 150 }, { label: 'Travailler 5 groupes musculaires', k: 'muscles', goal: 5, xp: 100 }, n % 2 ? { label: 'Valider 45 séries', k: 'series', goal: 45, xp: 120 } : { label: 'Battre 2 records', k: 'records', goal: 2, xp: 120 }] },
  month: { name: 'Mensuelles', num: monthNum, of: () => [{ label: 'Terminer 12 séances', k: 'seances', goal: 12, xp: 500 }, { label: 'Valider 180 séries', k: 'series', goal: 180, xp: 400 }, { label: 'Battre 5 records', k: 'records', goal: 5, xp: 300 }] },
};

// Ajoute à chaque séance ses totaux, ses records et son XP
function enrich(sessions) {
  const best = {};
  let prev = null; // jour de la séance précédente
  return [...sessions].sort((a, b) => a.t - b.t).map(s => {
    const sets = doneSets(s), top = {}, records = [];
    for (const e of s.ex) for (const x of e.sets) if (x.ok && x.r > 0) top[e.n] = Math.max(top[e.n] || 0, setScore(x));
    for (const n in top) {
      if (best[n] && top[n] > best[n] + 1e-9) records.push(n);
      best[n] = Math.max(best[n] || 0, top[n]);
    }
    // Repos récompensé : +25 % par jour de repos (2 max), et un bonus fixe pour tout retour après 6 jours ou plus
    const day = dayNum(s.t), gap = prev === null ? 0 : day - prev;
    const base = sets.length ? 50 + 10 * Math.min(sets.length, 25) + 25 * records.length : 0;
    const restXp = Math.round(base * .25 * Math.min(2, Math.max(0, gap - 1))), backXp = sets.length && gap >= 6 ? 100 : 0;
    if (sets.length) prev = day;
    return {
      ...s, restXp, backXp, records, nSets: sets.length,
      nReps: sets.reduce((a, x) => a + x.r, 0),
      volume: sets.reduce((a, x) => a + (x.kg || 0) * x.r, 0),
      exos: Object.keys(top),
      muscles: [...new Set(s.ex.filter(e => e.n in top).map(e => e.m))],
      // Plafond à 25 séries : le jeu ne doit pas pousser au surentraînement
      xp: base + restXp + backXp,
    };
  }).filter(s => s.nSets);
}

function questState(rich, type, num) {
  const q = QUESTS[type], inside = rich.filter(s => q.num(s.t) === num);
  return q.of(num).map(x => { const v = Math.min(METRICS[x.k](inside), x.goal); return { ...x, v, done: v >= x.goal }; });
}

/* ---------- quêtes annexes : { kind: 'side', id, t, type, label } ---------- */
const SIDE_XP = { home: 30, out: 40, gps: 70 };
const SIDES = {
  home: ['Gainage : 3 × 40 secondes', 'Mobilité des hanches : 8 minutes', '3 × 15 squats sans charge', 'Étirements du dos et des épaules : 8 minutes', '3 × 10 pompes, sur les genoux si besoin', 'Pont fessier : 3 × 15', 'Chaise contre le mur : 3 × 40 secondes'],
  out: ['Monter 10 étages par les escaliers', 'Marcher 20 minutes sans téléphone en main', 'Descendre un arrêt plus tôt et finir à pied', '3 × 10 montées sur un banc, par jambe', 'Trottiner 10 minutes à allure facile'],
};
const sideOffer = (type, now) => SIDES[type][dayNum(now) % SIDES[type].length];
const sideId = (type, now) => `side-${dayKey(now)}-${type}`; // une seule de chaque type par jour

const RAD = Math.PI / 180, EARTH = 6371000;
function distance(a, b) {
  const h = Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lon - a.lon) * RAD / 2) ** 2;
  return 2 * EARTH * Math.asin(Math.sqrt(h));
}
function pointAt(o, meters, angle) {
  const d = meters / EARTH, la = o.lat * RAD, lat = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(angle));
  const lon = o.lon * RAD + Math.atan2(Math.sin(angle) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(lat));
  return { lat: lat / RAD, lon: ((lon / RAD + 540) % 360) - 180 };
}
function heading(a, b) {
  const y = Math.sin((b.lon - a.lon) * RAD) * Math.cos(b.lat * RAD), x = Math.cos(a.lat * RAD) * Math.sin(b.lat * RAD) - Math.sin(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos((b.lon - a.lon) * RAD);
  return ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'][Math.round(((Math.atan2(y, x) / RAD + 360) % 360) / 45) % 8];
}

/* ---------- butin (purement cosmétique) ---------- */
const RARITIES = ['Commun', 'Rare', 'Épique', 'Légendaire'];
const SLOTS = {
  head: { name: 'Tête', items: [['Bandeau de coton', '#e9d9c8'], ['Bandeau du challenger', '#4fb3a0'], ['Casque à cornes', '#c8384a'], ['Couronne du titan', '#ffd75e']] },
  cape: { name: 'Cape', items: [['Serviette de salle', '#e9d9c8'], ['Cape du marcheur', '#3f8f86'], ['Cape écarlate', '#a3243b'], ['Cape de l’aube', '#ffd75e']] },
  body: { name: 'Tenue', items: [['Débardeur usé', '#a98f84'], ['Maillot renforcé', '#4f9d8b'], ['Plastron de fonte', '#5c6270'], ['Armure solaire', '#ffbe4d']] },
  iron: { name: 'Disques', items: [['Disques rouillés', '#8f4b32'], ['Disques jade', '#2f8f78'], ['Disques de rubis', '#d42f4c'], ['Disques d’or', '#ffd75e']] },
  pet: { name: 'Compagnon', items: [['Chat de gouttière', '#6b5560'], ['Renard des rues', '#d9662f'], ['Louveteau gris', '#8d93a6'], ['Dragonnet', '#39b58f']] },
};
// Tirage reproductible : le même identifiant donne toujours le même objet, sur tous les appareils
function rng(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(), 16777619);
  return () => { h = h + 0x6d2b79f5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function drop(seed, odds) {
  const r = rng(seed), roll = r(), slots = Object.keys(SLOTS);
  let rarity = 0, acc = 0;
  for (let i = 0; i < 4; i++) { acc += odds[i]; if (roll < acc) { rarity = i; break; } }
  const slot = slots[Math.floor(r() * slots.length)];
  return { key: slot + rarity, slot, rarity, name: SLOTS[slot].items[rarity][0] };
}

/* ---------- boss, flamme, rangs, hauts faits ---------- */
const BOSSES = ['Golem de fonte', 'Spectre du canapé', 'Ogre du lundi', 'Hydre des excuses', 'Gargouille du snooze'];
const MUSCLE_RANKS = [[0, 'E'], [30, 'D'], [90, 'C'], [200, 'B'], [400, 'A'], [800, 'S']]; // séries validées
const BADGES = [
  ['Première séance', 'Aventurier', c => c.n >= 1], ['10 séances', 'Habitué', c => c.n >= 10], ['50 séances', 'Vétéran', c => c.n >= 50], ['150 séances', 'Pilier de la salle', c => c.n >= 150],
  ['Premier record', 'Briseur de limites', c => c.records >= 1], ['25 records', 'Faiseur de records', c => c.records >= 25],
  ['10 tonnes soulevées au total', 'Porteur', c => c.volume >= 1e4], ['250 tonnes soulevées au total', 'Colosse', c => c.volume >= 25e4],
  ['Premier boss vaincu', 'Chasseur', c => c.kills >= 1], ['10 boss vaincus', 'Tueur de géants', c => c.kills >= 10],
  ['Flamme de 4 semaines', 'Constant', c => c.maxFlame >= 4], ['Flamme de 12 semaines', 'Inextinguible', c => c.maxFlame >= 12],
  ['Revenir après une pause', 'Phénix', c => c.backs >= 1], ['10 quêtes annexes', 'Explorateur', c => c.sides >= 10],
].map(([label, title, test]) => ({ label, title, test }));

// Recalcule toute l'aventure. rich : séances enrichies, sides : quêtes annexes.
function chronicle(rich, sides, now) {
  let xp = rich.reduce((a, s) => a + s.xp, 0) + sides.reduce((a, s) => a + SIDE_XP[s.type], 0);
  for (const type in QUESTS)
    for (const n of new Set(rich.map(s => QUESTS[type].num(s.t))))
      for (const q of questState(rich, type, n)) if (q.done) xp += q.xp;

  const cur = weekNum(now), events = [...rich, ...sides].sort((a, b) => a.t - b.t);
  const loot = [], owned = new Set();
  const gain = (item, from) => { const dup = owned.has(item.key); owned.add(item.key); if (dup) xp += 25; loot.push({ ...item, dup, from }); };
  let kills = 0, flame = 0, maxFlame = 0, shields = 0, boss;
  const first = events.length ? Math.min(cur, weekNum(events[0].t)) : cur;
  for (let w = first; w <= cur; w++) {
    const hp = 360 + 15 * Math.min(kills, 8);
    let dmg = 0, dead = false;
    for (const e of events) {
      if (weekNum(e.t) !== w) continue;
      dmg += e.kind ? 20 : 10 * Math.min(e.nSets, 25) + 40 * e.records.length;
      if (!e.kind) gain(drop(e.id, [.6, .28, .1, .02]), e.id);
      if (!dead && dmg >= hp) { dead = true; kills++; xp += 200; gain(drop('boss' + w, [0, 0, .8, .2]), e.id); }
    }
    boss = { name: BOSSES[w % BOSSES.length], look: w % BOSSES.length, hp, left: Math.max(0, hp - dmg), dead };
    // Flamme : 2 séances par semaine. Une semaine ratée consomme un bouclier, sinon la flamme baisse de moitié, jamais à zéro d'un coup.
    const n = rich.filter(s => weekNum(s.t) === w).length;
    if (n >= 2) { flame++; xp += 20 * Math.min(flame, 10); if (flame % 4 === 0) shields = Math.min(2, shields + 1); }
    else if (w < cur) { if (shields) shields--; else flame = Math.floor(flame / 2); }
    maxFlame = Math.max(maxFlame, flame);
  }
  const ctx = { n: rich.length, records: METRICS.records(rich), volume: rich.reduce((a, s) => a + s.volume, 0), kills, maxFlame, backs: rich.filter(s => s.backXp).length, sides: sides.length };
  const badges = BADGES.map(b => ({ label: b.label, title: b.title, got: b.test(ctx) }));
  xp += 50 * badges.filter(b => b.got).length;
  const muscles = MUSCLES.map(m => {
    const v = rich.flatMap(s => s.ex).filter(e => e.m === m).reduce((a, e) => a + e.sets.filter(x => x.ok && x.r > 0).length, 0);
    const i = MUSCLE_RANKS.findLastIndex(r => v >= r[0]), next = MUSCLE_RANKS[i + 1];
    return { m, v, rank: MUSCLE_RANKS[i][1], next: next?.[0], part: next ? (v - MUSCLE_RANKS[i][0]) / (next[0] - MUSCLE_RANKS[i][0]) : 1 };
  });
  return { xp, boss, kills, flame, shields, weekSessions: rich.filter(s => weekNum(s.t) === cur).length, loot, owned, badges, muscles };
}

const RANKS = [[1, 'Novice'], [5, 'Écuyer'], [10, 'Guerrier'], [18, 'Champion'], [28, 'Héros'], [40, 'Légende']];
function levelOf(xp) {
  let level = 1, need = 200;
  while (xp >= need) { xp -= need; level++; need += 60; }
  const rank = RANKS.findLastIndex(r => level >= r[0]);
  return { level, into: xp, need, rank, title: RANKS[rank][1] };
}

// Double progression : toutes les séries au maximum de reps => on augmente la charge, sinon +1 rep
function suggest(name, rich, lo = 8, hi = 12) {
  for (let i = rich.length - 1; i >= 0; i--) {
    const sets = rich[i].ex.filter(e => e.n === name).flatMap(e => e.sets).filter(x => x.ok && x.r > 0);
    if (!sets.length) continue;
    const kg = Math.max(...sets.map(x => x.kg || 0)), r = Math.min(...sets.map(x => x.r));
    if (kg && r >= hi) return { kg: kg + (kg < 20 ? 1 : 2.5), r: lo, n: sets.length, up: true };
    return { kg, r: kg ? Math.min(hi, r + 1) : r + 1, n: sets.length };
  }
  return { kg: 0, r: lo, n: 3 };
}

function exoFrom(name, rich, muscle) {
  const d = EXOS.find(e => e.n === name) || { m: muscle, lo: 8, hi: 12, rest: 90 };
  const p = suggest(name, rich, d.lo, d.hi);
  return { n: name, m: d.m, rest: d.rest, hint: p.up ? 'Charge augmentée : toutes tes séries étaient au maximum.' : '', sets: Array.from({ length: p.n }, () => ({ kg: p.kg, r: p.r, ok: false })) };
}

function recommend(rich, now) {
  const today = dayNum(now), days = new Set(rich.map(s => dayNum(s.t)));
  const last = {};
  for (const s of rich) for (const m of s.muscles) last[m] = dayNum(s.t);
  const lastDay = rich.length ? dayNum(rich.at(-1).t) : -Infinity;
  if (today - lastDay > 10) return { key: 'full', rest: false, why: rich.length ? 'Reprise en douceur après plus de 10 jours de pause.' : 'Idéal pour une première séance : tout le corps travaille.' };
  const age = k => today - (last[PROGRAMS[k].main[0]] ?? -Infinity);
  const key = ['push', 'pull', 'legs'].reduce((a, b) => (age(b) > age(a) ? b : a));
  const m = PROGRAMS[key].main[0].toLowerCase(), a = age(key);
  if (days.has(today)) return { key, rest: true, why: 'Séance déjà faite aujourd’hui. Récupère, la suite attendra demain.' };
  if ([1, 2, 3].every(i => days.has(today - i))) return { key, rest: true, why: 'Trois jours d’affilée : un jour de repos te fera progresser.' };
  if (a < 2) return { key, rest: true, why: 'Tes muscles ont travaillé hier. Laisse-leur 48 h.' };
  return { key, rest: false, why: a === Infinity ? `Pas encore de séance ${m} dans ton historique.` : `${PROGRAMS[key].main[0]} : dernier travail il y a ${a} jours.` };
}

if (typeof module !== 'undefined') module.exports = { MUSCLES, EXOS, PROGRAMS, QUESTS, dayNum, weekNum, dayKey, enrich, questState, chronicle, levelOf, suggest, exoFrom, recommend, drop, distance, pointAt, heading, SIDES, sideId };
