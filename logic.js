// Règles du jeu : tout (XP, niveau, quêtes, records) se recalcule depuis l'historique des séances.
// Séance : { id, t: fin en ms, start, name, ex: [{ n: nom, m: muscle, sets: [{ kg, r, ok }] }] }

const MUSCLES = ['Pectoraux', 'Dos', 'Épaules', 'Bras', 'Jambes', 'Abdos'];

// nom, muscle, reps min, reps max, repos en s, consigne, poids du corps
const EXOS = [
  ['Développé assis à la machine', 'Pectoraux', 8, 12, 120, 'Règle le siège pour avoir les poignées à hauteur de poitrine. Pousse sans décoller le dos, reviens lentement.'],
  ['Développé couché', 'Pectoraux', 6, 10, 150, 'Pieds au sol, omoplates serrées. Descends la barre au milieu de la poitrine, puis pousse. Demande une parade ou utilise les sécurités.'],
  ['Développé incliné haltères', 'Pectoraux', 8, 12, 120, 'Banc incliné à 30°. Descends les haltères de chaque côté de la poitrine, remonte sans les cogner.'],
  ['Écarté à la poulie', 'Pectoraux', 10, 15, 75, 'Coudes légèrement pliés et fixes. Ramène les mains devant toi comme pour enlacer un arbre.'],
  ['Dips', 'Pectoraux', 5, 12, 120, 'Penche un peu le buste. Descends jusqu’à avoir les coudes à angle droit, pas plus bas.', 1],
  ['Tirage vertical', 'Dos', 8, 12, 120, 'Buste droit. Tire la barre vers le haut de la poitrine en baissant les coudes, jamais derrière la nuque.'],
  ['Rowing à la poulie', 'Dos', 8, 12, 120, 'Dos droit. Tire la poignée vers le nombril en serrant les omoplates, sans te balancer.'],
  ['Rowing barre', 'Dos', 6, 10, 150, 'Buste penché, dos plat, genoux souples. Tire la barre vers le nombril. Arrête si le dos s’arrondit.'],
  ['Tractions', 'Dos', 4, 12, 150, 'Épaules basses avant de tirer. Monte le menton vers la barre, redescends en contrôlant. La machine assistée compte aussi.', 1],
  ['Soulevé de terre', 'Dos', 4, 8, 180, 'Barre contre les tibias, dos plat. Pousse le sol avec les jambes. Arrête la série dès que le dos s’arrondit.'],
  ['Développé épaules à la machine', 'Épaules', 8, 12, 120, 'Dos contre le dossier. Pousse vers le haut sans bloquer les coudes ni creuser le dos.'],
  ['Développé militaire', 'Épaules', 6, 10, 150, 'Serre fessiers et abdos. Pousse la barre au-dessus de la tête sans cambrer.'],
  ['Élévations latérales', 'Épaules', 12, 20, 75, 'Très léger. Monte les bras sur les côtés jusqu’à hauteur d’épaules, sans élan.'],
  ['Face pull', 'Épaules', 12, 20, 75, 'Poulie à hauteur du visage. Tire la corde vers le front, coudes hauts et écartés.'],
  ['Curl haltères', 'Bras', 8, 12, 75, 'Coudes collés au corps. Monte sans balancer le buste, redescends lentement.'],
  ['Curl à la poulie', 'Bras', 10, 15, 75, 'Coudes fixes le long du corps. Garde la tension jusqu’en bas.'],
  ['Extension triceps poulie', 'Bras', 10, 15, 75, 'Coudes collés au corps. Tends les bras vers le bas, remonte lentement.'],
  ['Presse à cuisses', 'Jambes', 8, 12, 150, 'Pieds à largeur d’épaules. Descends tant que le bas du dos reste collé, pousse sans verrouiller les genoux.'],
  ['Goblet squat', 'Jambes', 8, 12, 120, 'Tiens un haltère contre la poitrine. Descends comme pour t’asseoir, talons au sol, genoux dans l’axe des pieds.'],
  ['Squat', 'Jambes', 6, 10, 180, 'Barre sur le haut du dos, sécurités réglées. Descends talons au sol et dos plat, remonte en poussant le sol.'],
  ['Soulevé de terre roumain', 'Jambes', 8, 12, 150, 'Genoux souples. Recule les fesses, barre près des cuisses, dos plat. Remonte quand l’arrière des cuisses tire.'],
  ['Leg extension', 'Jambes', 10, 15, 90, 'Genoux alignés avec l’axe de la machine. Tends les jambes sans à-coup, redescends lentement.'],
  ['Leg curl', 'Jambes', 10, 15, 90, 'Genoux alignés avec l’axe de la machine. Ramène les talons vers les fesses, reviens lentement.'],
  ['Hip thrust', 'Jambes', 8, 12, 120, 'Haut du dos sur le banc. Monte le bassin en serrant les fessiers, menton rentré.'],
  ['Mollets debout', 'Jambes', 10, 20, 60, 'Monte sur la pointe des pieds, marque une pause, redescends lentement.'],
  ['Crunch à la poulie', 'Abdos', 10, 15, 60, 'À genoux, enroule le buste vers le sol. Ce sont les abdos qui tirent, pas les bras.'],
  ['Crunch', 'Abdos', 12, 20, 60, 'Décolle seulement les épaules en soufflant. Ne tire pas sur la nuque.', 1],
  ['Relevé de genoux', 'Abdos', 8, 15, 60, 'Monte les genoux vers la poitrine sans te balancer, redescends lentement.', 1],
].map(([n, m, lo, hi, rest, cue, bw]) => ({ n, m, lo, hi, rest, cue, bw: !!bw }));

const PROGRAMS = {
  a: { name: 'Découverte A', easy: true, main: ['Jambes'], list: ['Presse à cuisses', 'Développé assis à la machine', 'Tirage vertical', 'Leg curl', 'Crunch'] },
  b: { name: 'Découverte B', easy: true, main: ['Jambes'], list: ['Goblet squat', 'Rowing à la poulie', 'Développé épaules à la machine', 'Hip thrust', 'Crunch'] },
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
  { label: 'Valider 8 séries', k: 'series', goal: 8, xp: 30 },
  { label: 'Cumuler 80 répétitions', k: 'reps', goal: 80, xp: 30 },
  { label: 'Travailler 3 groupes musculaires', k: 'muscles', goal: 3, xp: 30 },
  { label: 'Enchaîner 4 exercices', k: 'exos', goal: 4, xp: 30 },
];
const QUESTS = {
  day: { name: 'Quotidiennes', num: dayNum, of: n => [{ label: 'Terminer une séance', k: 'seances', goal: 1, xp: 40 }, DAILY_POOL[n % 4], DAILY_POOL[(n + 1) % 4]] },
  week: { name: 'Hebdomadaires', num: weekNum, of: n => [{ label: 'Terminer 2 séances', k: 'seances', goal: 2, xp: 150 }, { label: 'Travailler 5 groupes musculaires', k: 'muscles', goal: 5, xp: 100 }, n % 2 ? { label: 'Valider 20 séries', k: 'series', goal: 20, xp: 120 } : { label: 'Battre 2 records', k: 'records', goal: 2, xp: 120 }] },
  month: { name: 'Mensuelles', num: monthNum, of: () => [{ label: 'Terminer 8 séances', k: 'seances', goal: 8, xp: 500 }, { label: 'Valider 80 séries', k: 'series', goal: 80, xp: 400 }, { label: 'Battre 5 records', k: 'records', goal: 5, xp: 300 }] },
};

// Ajoute à chaque séance ses totaux, ses records et son XP
function enrich(sessions) {
  const best = {};
  let prev = null; // jour de la séance précédente
  const perWeek = {};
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
    if (sets.length) { prev = day; perWeek[weekNum(s.t)] = (perWeek[weekNum(s.t)] || 0) + 1; }
    return {
      ...s, gap, nthInWeek: sets.length ? perWeek[weekNum(s.t)] : 0, restXp, backXp, records, nSets: sets.length,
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
// picked : id de compétence ou d'artéfact -> moment où il a été pris ou équipé (0 ou absent : inactif)
function chronicle(rich, sides, now, picked = {}) {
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
    const hp = 200; // deux séances de débutant (10 séries chacune) suffisent, chaque semaine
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
  // Bonus passifs : seulement pour ce qui suit leur choix, l'XP passée ne bouge jamais
  const artifacts = ARTIFACTS.map(x => ({ ...x, got: x.got(ctx) }));
  const active = [...SKILLS, ...artifacts.filter(x => x.got)].filter(x => picked[x.id] > 0);
  const bonus = {};
  for (const e of [...rich, ...sides]) {
    const pct = Math.min(.5, active.filter(x => e.t >= picked[x.id] && (e.kind ? x.side : x.on?.(e))).reduce((a, x) => a + x.pct, 0));
    const add = Math.round((e.kind ? SIDE_XP[e.type] : e.xp) * pct);
    if (add) { bonus[e.id] = add; xp += add; }
  }
  const muscles = MUSCLES.map(m => {
    const v = rich.flatMap(s => s.ex).filter(e => e.m === m).reduce((a, e) => a + e.sets.filter(x => x.ok && x.r > 0).length, 0);
    const i = MUSCLE_RANKS.findLastIndex(r => v >= r[0]), next = MUSCLE_RANKS[i + 1];
    return { m, v, rank: MUSCLE_RANKS[i][1], next: next?.[0], part: next ? (v - MUSCLE_RANKS[i][0]) / (next[0] - MUSCLE_RANKS[i][0]) : 1 };
  });
  return { xp, boss, kills, flame, shields, weekSessions: rich.filter(s => weekNum(s.t) === cur).length, loot, owned, badges, muscles, artifacts, bonus };
}

const RANKS = [[1, 'Novice'], [5, 'Écuyer'], [10, 'Guerrier'], [18, 'Champion'], [28, 'Héros'], [40, 'Légende']];
function levelOf(xp) {
  let level = 1, need = 200;
  while (xp >= need) { xp -= need; level++; need += 60; }
  const rank = RANKS.findLastIndex(r => level >= r[0]);
  return { level, into: xp, need, rank, title: RANKS[rank][1] };
}

// Le jeu s'ouvre petit à petit. Seul l'affichage attend : XP et butin comptent dès le début.
// Jamais de blocage sur les séances, les exercices, le journal ou la sauvegarde.
const UNLOCKS = [
  { id: 'hero', lv: 2, name: 'Héros', tab: 'heros', tip: 'Une séance, un objet. Touche un objet pour le porter.' },
  { id: 'boss', lv: 4, name: 'Boss et flamme', tab: 'seance', tip: 'Tes séries blessent le boss. Deux séances par semaine font grandir la flamme.' },
  { id: 'day', lv: 6, name: 'Quêtes', tab: 'quetes', tip: 'Les quotidiennes avancent seules en séance. Les annexes occupent les jours sans salle.' },
  { id: 'week', lv: 8, name: 'Quêtes hebdomadaires', tab: 'quetes', tip: 'Elles repartent à zéro chaque lundi.' },
  { id: 'ranks', lv: 9, name: 'Rangs et hauts faits', tab: 'heros', tip: 'Chaque série fait monter le rang du muscle travaillé.' },
  { id: 'month', lv: 12, name: 'Quêtes mensuelles', tab: 'quetes', tip: 'De gros objectifs, à ton rythme.' },
  { id: 'tree', lv: 13, name: 'Compétences et artéfacts', tab: 'heros', tip: 'Un point par niveau. Chaque bonus compte pour tes séances suivantes, jamais pour le passé.' },
];

/* ---------- compétences et artéfacts : bonus d'XP seulement ---------- */
// Un bonus lié au jour ne compte qu'après un jour de repos : le jeu ne pousse jamais à enchaîner
const rested = s => s.gap >= 2, weekday = s => new Date(s.t).getDay(); // 0 dimanche
const works = (s, ...m) => s.muscles.some(x => m.includes(x)), uses = (s, ...n) => s.exos.some(x => n.includes(x));
const SKILLS = [
  ['force', 'Force', [
    ['Poitrail', '+10 % d’XP si la séance travaille pectoraux ou épaules', .1, s => works(s, 'Pectoraux', 'Épaules')],
    ['Échine', '+10 % d’XP si la séance travaille dos ou bras', .1, s => works(s, 'Dos', 'Bras')],
    ['Racines', '+10 % d’XP si la séance travaille les jambes', .1, s => works(s, 'Jambes')]]],
  ['rythme', 'Régularité', [
    ['Routine', '+10 % d’XP du lundi au vendredi, après un jour de repos', .1, s => rested(s) && weekday(s) % 6 > 0],
    ['Week-end actif', '+10 % d’XP le samedi et le dimanche, après un jour de repos', .1, s => rested(s) && weekday(s) % 6 === 0],
    ['Métronome', '+15 % d’XP sur ta 2e séance de la semaine', .15, s => s.nthInWeek === 2]]],
  ['sagesse', 'Sagesse', [
    ['Écoute du corps', '+10 % d’XP si tu notes ton ressenti', .1, s => s.ex.some(e => e.sets.some(x => x.f))],
    ['Patience', '+10 % d’XP après 2 jours de repos ou plus', .1, s => s.gap >= 3],
    ['Grand retour', '+20 % d’XP après une pause de 6 jours ou plus', .2, s => s.gap >= 6]]],
].flatMap(([branch, bname, list]) => list.map(([name, text, pct, on], tier) => ({ id: branch + tier, branch, bname, tier, name, text, pct, on })));
const ARTIFACTS = [
  ['ceinture', 'Ceinture du golem', 'Premier boss vaincu', c => c.kills >= 1, '+10 % d’XP si la séance contient squat, presse ou goblet squat', s => uses(s, 'Squat', 'Presse à cuisses', 'Goblet squat')],
  ['barre', 'Barre bénie', 'Premier record', c => c.records >= 1, '+10 % d’XP si la séance contient un développé', s => s.exos.some(n => n.startsWith('Développé'))],
  ['gantelets', 'Gantelets du spectre', '3 boss vaincus', c => c.kills >= 3, '+10 % d’XP si la séance contient tractions, tirage ou rowing', s => uses(s, 'Tractions', 'Tirage vertical', 'Rowing à la poulie', 'Rowing barre')],
  ['sablier', 'Sablier du lundi', 'Flamme de 4 semaines', c => c.maxFlame >= 4, '+15 % d’XP le lundi, après un jour de repos', s => rested(s) && weekday(s) === 1],
  ['phenix', 'Plume de phénix', 'Revenir après une pause', c => c.backs >= 1, '+20 % d’XP après une pause de 6 jours ou plus', s => s.gap >= 6],
  ['boussole', 'Boussole', '10 quêtes annexes', c => c.sides >= 10, '+20 % d’XP sur les quêtes annexes', null, true],
].map(([id, name, how, got, text, on, side]) => ({ id, name, how, got, text, on, side: !!side, pct: side || id === 'phenix' ? .2 : id === 'sablier' ? .15 : .1 }));
const ART_SLOTS = 2;

const STEP = 2.5, round = kg => Math.max(0, Math.round(kg / STEP) * STEP);
// Charge de la série suivante selon le ressenti : 1 facile, 2 bien, 3 trop dur
const adjustLoad = (kg, f) => !kg ? 0 : f === 1 ? kg + STEP : f === 3 ? Math.min(Math.max(STEP, kg - STEP), Math.max(STEP, round(kg * .9))) : kg;

// Double progression : toutes les séries au maximum de reps => on augmente la charge, sinon +1 rep.
// « Trop dur » bloque toute hausse, et plus de deux semaines sans l'exercice allège de 10 %.
function suggest(name, rich, lo = 8, hi = 12, sets = 3, now = Date.now()) {
  for (let i = rich.length - 1; i >= 0; i--) {
    const done = rich[i].ex.filter(e => e.n === name).flatMap(e => e.sets).filter(x => x.ok && x.r > 0);
    if (!done.length) continue;
    const n = done.length, max = Math.max(...done.map(x => x.kg || 0)), r = Math.min(...done.map(x => x.r));
    if (max && dayNum(now) - dayNum(rich[i].t) > 14) return { kg: Math.min(max, Math.max(STEP, round(max * .9))), r: lo, n, why: 'Charge allégée après ta pause.' };
    if (done.some(x => x.f === 3)) return { kg: done.at(-1).kg || 0, r: Math.max(1, Math.min(r, hi)), n, why: 'Même charge : la dernière fois était dure.' };
    if (max && r >= hi) return { kg: max + STEP, r: lo, n, why: 'Charge augmentée, bravo.' };
    return { kg: max, r: max ? Math.min(hi, r + 1) : r + 1, n };
  }
  return { kg: 0, r: lo, n: sets };
}

// Débutant : 10 répétitions ou plus, 2 séries par exercice, 3 à partir de la 9e séance
function exoFrom(name, rich, muscle, easy = false) {
  const d = EXOS.find(e => e.n === name) || { m: muscle, lo: 8, hi: 12, rest: 90 };
  const p = suggest(name, rich, easy ? Math.max(10, d.lo) : d.lo, easy ? Math.max(12, d.hi) : d.hi, easy ? 2 : 3);
  const n = easy ? (rich.length >= 8 ? 3 : 2) : p.n;
  return { n: name, m: d.m, rest: d.rest, hint: p.why || '', sets: Array.from({ length: n }, () => ({ kg: p.kg, r: p.r, ok: false })) };
}
// 5 min d'échauffement, puis 40 s par série et le repos
const minutes = ex => Math.round((300 + ex.reduce((a, e) => a + e.sets.length * (40 + e.rest), 0)) / 300) * 5;

// Prochaine série à faire à partir d'une position, en revenant au début si besoin
function nextSet(ex, from = 0) {
  for (let k = 0; k < ex.length; k++) {
    const i = (from + k) % ex.length, j = ex[i].skip ? -1 : ex[i].sets.findIndex(s => !s.ok);
    if (j >= 0) return [i, j];
  }
  return null;
}

function recommend(rich, now, easy = false) {
  if (easy) {
    const last = rich.findLast(s => [PROGRAMS.a.name, PROGRAMS.b.name].includes(s.name)), key = last?.name === PROGRAMS.a.name ? 'b' : 'a';
    const gap = rich.length ? dayNum(now) - dayNum(rich.at(-1).t) : Infinity;
    if (gap < 2) return { key, rest: true, why: gap < 1 ? 'Séance faite, bravo. Place au repos.' : 'Séance faite hier. Un jour de repos aide à progresser.' };
    return { key, rest: false, why: rich.length ? 'Tout le corps, à ton rythme.' : 'Tout le corps, guidé série par série.' };
  }
  const today = dayNum(now), days = new Set(rich.map(s => dayNum(s.t)));
  const last = {};
  for (const s of rich) for (const m of s.muscles) last[m] = dayNum(s.t);
  const lastDay = rich.length ? dayNum(rich.at(-1).t) : -Infinity;
  if (today - lastDay > 10) return { key: 'full', rest: false, why: rich.length ? 'Reprise en douceur après ta pause.' : 'Tout le corps, idéal pour commencer.' };
  const age = k => today - (last[PROGRAMS[k].main[0]] ?? -Infinity);
  const key = ['push', 'pull', 'legs'].reduce((a, b) => (age(b) > age(a) ? b : a));
  const m = PROGRAMS[key].main[0].toLowerCase(), a = age(key);
  if (days.has(today)) return { key, rest: true, why: 'Séance faite, bravo. Place au repos.' };
  if ([1, 2, 3].every(i => days.has(today - i))) return { key, rest: true, why: 'Trois jours d’affilée : récupère.' };
  if (a < 2) return { key, rest: true, why: 'Muscles travaillés hier : laisse-leur 48 h.' };
  return { key, rest: false, why: a === Infinity ? `Première séance ${m}.` : `${PROGRAMS[key].main[0]} : repos depuis ${a} jours.` };
}

/* ---------- lecture des données enregistrées ---------- */
const valid = s => s && Number.isFinite(s.t) && Array.isArray(s.ex) && s.ex.every(e => e && Array.isArray(e.sets));
// Une sauvegarde collée est une donnée externe : on n'accepte que les formes connues
const str = v => typeof v === 'string' && v.length < 200, num = Number.isFinite;
const importable = (k, v) => /^[\w:.-]{1,100}$/.test(k) && v && (
  k.startsWith('pref-') ? str(v.v) || num(v.v)
  : v.id === k && num(v.t) && (v.kind === 'side' ? str(v.label) && Object.hasOwn(SIDE_XP, v.type)
  : !v.kind && str(v.name) && valid(v) && v.ex.every(e => str(e.n) && str(e.m) && num(e.rest ?? 90) && e.sets.every(x => x && num(x.kg) && num(x.r)))));
function readSave(all) {
  return {
    rich: enrich(Object.values(all).filter(valid)),
    sides: Object.values(all).filter(s => s?.kind === 'side' && Number.isFinite(s.t) && SIDE_XP[s.type]),
    prefs: Object.fromEntries(Object.entries(all).filter(([k, v]) => k.startsWith('pref-') && v).map(([k, v]) => [k.slice(5), v.v])),
  };
}
// Séance commencée avec une version précédente : on la reprend en mode guidé
function resumeOld(cur) {
  if (cur && !cur.edit && !cur.phase) { cur.phase = 'set'; cur.at = nextSet(cur.ex); cur.plan = !cur.at; cur.last = null; }
  return cur;
}

if (typeof module !== 'undefined') module.exports = { MUSCLES, EXOS, PROGRAMS, QUESTS, dayNum, weekNum, dayKey, enrich, questState, chronicle, levelOf, suggest, exoFrom, recommend, adjustLoad, nextSet, minutes, drop, distance, pointAt, heading, SIDES, sideId, importable, readSave, resumeOld, UNLOCKS, SKILLS, ARTIFACTS, ART_SLOTS };
