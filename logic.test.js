const test = require('node:test'), a = require('node:assert');
const L = require('./logic.js');
const at = (d, h = 18) => new Date(2026, 11, d, h).getTime(); // décembre 2026, le 14 est un lundi
const S = (d, n, kg, r, k = 3) => ({ id: 's' + d + n, t: at(d), name: 'x', ex: [{ n, m: L.EXOS.find(e => e.n === n).m, sets: Array.from({ length: k }, () => ({ kg, r, ok: true })) }] });

test('programmes : chaque exercice existe', () => {
  for (const p of Object.values(L.PROGRAMS)) for (const n of p.list) a.ok(L.EXOS.find(e => e.n === n), n);
});
test('semaine du lundi au dimanche', () => {
  a.equal(L.weekNum(at(14, 0)), L.weekNum(at(20, 23)));
  a.notEqual(L.weekNum(at(20)), L.weekNum(at(21)));
});
test('records : jamais au premier passage, puis seulement si mieux', () => {
  const r = L.enrich([S(16, 'Squat', 60, 8), S(14, 'Squat', 60, 8), S(18, 'Squat', 62.5, 8)]);
  a.deepEqual(r.map(s => s.records.length), [0, 0, 1]);
});
test('XP : séries plafonnées, séries non validées ignorées, quêtes comptées', () => {
  const s = S(14, 'Squat', 60, 8, 40); a.equal(L.enrich([s])[0].xp, 300);
  const v = S(14, 'Squat', 60, 8); v.ex[0].sets.forEach(x => x.ok = false); a.equal(L.enrich([v]).length, 0);
  const r = L.enrich([S(14, 'Squat', 60, 8), S(15, 'Squat', 60, 8), S(16, 'Squat', 60, 8)]);
  // séances + quêtes du jour + quête hebdo + flamme + haut fait, et 25 par doublon
  const c = L.chronicle(r, [], at(16));
  a.equal(c.xp, 3 * 80 + 3 * 40 + 150 + 20 + 50 + 25 * c.loot.filter(l => l.dup).length);
});
test('niveaux', () => {
  a.equal(L.levelOf(199).level, 1); a.equal(L.levelOf(200).level, 2); a.equal(L.levelOf(459).level, 2); a.equal(L.levelOf(460).level, 3);
});
const sug = (s, now = at(16)) => { const { why, ...x } = L.suggest('Squat', L.enrich([s]), 6, 10, 3, now); return x; };
test('progression : hausse, +1 rep, ressenti dur, retour de pause', () => {
  a.deepEqual(sug(S(14, 'Squat', 60, 10)), { kg: 62.5, r: 6, n: 3 });
  a.deepEqual(sug(S(14, 'Squat', 60, 8)), { kg: 60, r: 9, n: 3 });
  const dur = S(14, 'Squat', 60, 10); dur.ex[0].sets[2].f = 3; dur.ex[0].sets[2].kg = 55;
  a.deepEqual(sug(dur), { kg: 55, r: 10, n: 3 });
  a.deepEqual(sug(S(1, 'Squat', 60, 10), at(20)), { kg: 55, r: 6, n: 3 });
});
test('ressenti : ajuste la charge, jamais sous un palier', () => {
  a.deepEqual([1, 2, 3].map(f => L.adjustLoad(60, f)), [62.5, 60, 55]);
  a.equal(L.adjustLoad(10, 3), 7.5); a.equal(L.adjustLoad(2.5, 3), 2.5); a.equal(L.adjustLoad(0, 1), 0);
});
test('série suivante : saute le fait et le passé, revient en arrière', () => {
  const e = (oks, skip) => ({ skip, sets: oks.map(ok => ({ ok })) });
  a.deepEqual(L.nextSet([e([true, false]), e([false])], 0), [0, 1]);
  a.deepEqual(L.nextSet([e([false]), e([false], true), e([true])], 1), [0, 0]);
  a.equal(L.nextSet([e([true]), e([false], true)]), null); a.equal(L.nextSet([]), null);
});
test('débutant : alterne A et B, un jour de repos entre deux, séance courte', () => {
  const s = { ...S(14, 'Presse à cuisses', 40, 10), name: 'Découverte A' }, r = L.enrich([s]);
  a.equal(L.recommend([], at(14), true).key, 'a');
  a.deepEqual([L.recommend(r, at(15), true).rest, L.recommend(r, at(16), true).rest, L.recommend(r, at(16), true).key], [true, false, 'b']);
  const ex = L.PROGRAMS.a.list.map(n => L.exoFrom(n, [], '', true));
  a.ok(ex.every(e => e.sets.length === 2 && e.sets[0].r >= 10)); a.ok(L.minutes(ex) <= 35, String(L.minutes(ex)));
});
test('débutant : deux séances battent le boss, chaque semaine et sans record', () => {
  const mkA = d => ({ id: 'n' + d, t: at(d), name: 'x', ex: L.PROGRAMS.a.list.map(n => { const e = L.exoFrom(n, [], '', true); e.sets.forEach(s => s.ok = true); return e; }) });
  const r = L.enrich([1, 3, 8, 10, 15, 17].map(mkA));
  a.equal(r.flatMap(s => s.records).length, 0);
  a.equal(L.chronicle(r, [], at(17)).kills, 3);
});
test('chaque exercice a une consigne', () => a.ok(L.EXOS.every(e => e.cue.length > 20)));
test('recommandation', () => {
  a.equal(L.recommend([], at(14)).key, 'full');
  const r = L.enrich([S(14, 'Développé couché', 50, 8)]);
  a.equal(L.recommend(r, at(14)).rest, true);
  a.deepEqual([L.recommend(r, at(15)).key, L.recommend(r, at(15)).rest], ['pull', false]);
  const r3 = L.enrich([S(14, 'Développé couché', 50, 8), S(15, 'Tractions', 0, 8), S(16, 'Squat', 60, 8)]);
  a.equal(L.recommend(r3, at(17)).rest, true);
  a.deepEqual([L.recommend(r3, at(18)).key, L.recommend(r3, at(18)).rest], ['push', false]);
});

const week = (d, n = 2) => Array.from({ length: n }, (_, i) => S(d + i, 'Squat', 60, 8));
test('repos et retour : toujours un bonus', () => {
  const r = L.enrich([S(1, 'Squat', 60, 8), S(2, 'Squat', 60, 8), S(4, 'Squat', 60, 8), S(14, 'Squat', 60, 8)]);
  a.deepEqual(r.map(s => [s.restXp, s.backXp]), [[0, 0], [0, 0], [20, 0], [40, 100]]);
});
test('boss : vaincu une seule fois, butin épique ou mieux', () => {
  const r = L.enrich([S(14, 'Squat', 60, 8, 15), S(15, 'Squat', 60, 8, 15), S(16, 'Squat', 60, 8, 15)]), c = L.chronicle(r, [], at(16));
  a.equal(c.kills, 1); a.ok(c.boss.dead); a.equal(c.loot.length, 4);
  a.ok(c.loot.find(l => l.from === r[1].id && l.rarity >= 2));
  a.equal(L.chronicle(r, [], at(21)).boss.dead, false);
});
test('flamme : semaine en cours neutre, semaine ratée divise par deux', () => {
  const r = L.enrich([...week(1), ...week(7)]);
  a.equal(L.chronicle(r, [], at(8)).flame, 2);
  a.equal(L.chronicle(r, [], at(16)).flame, 2);
  a.equal(L.chronicle(r, [], at(21)).flame, 1);
});
test('flamme : le bouclier gagné en 4 semaines absorbe une semaine ratée', () => {
  const r = L.enrich([...week(-6), ...week(1), ...week(7), ...week(14)]);
  const c = L.chronicle(r, [], at(16)); a.deepEqual([c.flame, c.shields], [4, 1]);
  const d = L.chronicle(r, [], at(28)); a.deepEqual([d.flame, d.shields], [4, 0]);
});
test('butin reproductible, raretés conformes', () => {
  a.deepEqual(L.drop('x', [.6, .28, .1, .02]), L.drop('x', [.6, .28, .1, .02]));
  const n = [0, 0, 0, 0]; for (let i = 0; i < 2e4; i++) n[L.drop('id' + i, [.6, .28, .1, .02]).rarity]++;
  a.ok(Math.abs(n[0] / 2e4 - .6) < .02 && Math.abs(n[3] / 2e4 - .02) < .006, n.join());
});
test('GPS : distance et cap', () => {
  const o = { lat: 48.85, lon: 2.35 };
  for (const [g, h] of [[0, 'nord'], [90, 'est'], [225, 'sud-ouest']]) {
    const p = L.pointAt(o, 1000, g * Math.PI / 180);
    a.ok(Math.abs(L.distance(o, p) - 1000) < 1); a.equal(L.heading(o, p), h);
  }
});
test('aventure vide', () => { const c = L.chronicle([], [], at(14)); a.equal(c.xp, 0); a.equal(c.boss.dead, false); });

// Données telles que la première version en ligne (79bdae2) les écrivait. Ne pas les adapter au code : c'est le code qui doit savoir les relire.
const V1 = () => JSON.parse(`{
  "s1": { "id": "s1", "start": 1797260400000, "t": 1797264000000, "name": "Jambes", "ex": [{ "n": "Squat", "m": "Jambes", "rest": 180, "sets": [{ "kg": 60, "r": 8, "ok": true }, { "kg": 62.5, "r": 6, "ok": true }] }] },
  "side-2026-12-15-gps": { "kind": "side", "id": "side-2026-12-15-gps", "t": 1797350400000, "type": "gps", "label": "Marche" },
  "pref-title": { "v": "Novice" }
}`);
test('ancienne sauvegarde : importée et relue sans perte', () => {
  const old = V1();
  for (const [k, v] of Object.entries(old)) a.ok(L.importable(k, v), k);
  const { rich, sides, prefs } = L.readSave({ ...old, supprimee: null });
  a.deepEqual(rich.map(s => [s.id, s.t, s.name, s.ex]), [['s1', old.s1.t, 'Jambes', V1().s1.ex]]);
  a.deepEqual(sides, [old['side-2026-12-15-gps']]); a.deepEqual(prefs, { title: 'Novice' });
  const xp = s => L.chronicle(rich, s, old.s1.t).xp; a.ok(xp([]) > 0); a.ok(xp(sides) > xp([]));
});
test('ancienne séance en cours : reprise à la première série non faite', () => {
  const ex = oks => [{ n: 'Squat', m: 'Jambes', rest: 180, hint: '', sets: oks.map(ok => ({ kg: 60, r: 8, ok })) }];
  const old = { id: 'z', start: 1, name: 'Jambes', ex: ex([true, false]) };
  a.deepEqual(L.resumeOld(structuredClone(old)), { ...old, phase: 'set', at: [0, 1], plan: false, last: null });
  a.equal(L.resumeOld({ ...old, ex: ex([true]) }).plan, true);
  const now = { ...old, phase: 'rest', at: [0, 1] }; a.deepEqual(L.resumeOld({ ...now }), now);
  a.equal(L.resumeOld(null), null);
});

test('déblocages : une nouveauté à la fois, tout ouvert en 10 séances de débutant', () => {
  const level = n => L.levelOf(L.chronicle(L.enrich(Array.from({ length: n }, (_, k) => {
    const p = L.PROGRAMS['ab'[k % 2]], ex = p.list.map(x => L.exoFrom(x, [], '', true)); ex.forEach(e => e.sets.forEach(s => s.ok = true));
    return { id: 'u' + k, t: at(1 + 7 * (k >> 1) + k % 2 * 2 - 28), name: p.name, ex };
  })), [], at(1 + 7 * (n - 1 >> 1) + (n - 1) % 2 * 2 - 28)).xp).level;
  const open = n => L.UNLOCKS.filter(u => u.lv <= level(n)).length, steps = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(open);
  a.equal(steps[0], 1); a.equal(steps.at(-1), L.UNLOCKS.length);
  steps.forEach((v, i) => a.ok(v - (steps[i - 1] ?? 0) <= 1, steps.join()));
});

test('bonus : seulement après le choix, jour après repos, artéfact possédé, plafond', () => {
  const r = L.enrich([S(14, 'Squat', 60, 8), S(16, 'Squat', 60, 8), S(17, 'Squat', 60, 8)]); // lun, mer, jeu
  const xp = p => L.chronicle(r, [], at(17), p).xp, none = xp({});
  a.equal(xp({ force2: at(15) }) - none, Math.round(r[1].xp * .1) + Math.round(r[2].xp * .1));
  a.equal(xp({ force2: at(18) }), none);
  a.equal(xp({ rythme0: 1 }) - none, Math.round(r[1].xp * .1)); // jeudi suit mercredi : pas de bonus du jour
  a.equal(xp({ rythme2: 1 }) - none, Math.round(r[1].xp * .15));
  a.equal(xp({ ceinture: 1 }), none); // aucun boss vaincu : artéfact pas encore gagné
  const all = Object.fromEntries([...L.SKILLS, ...L.ARTIFACTS].map(x => [x.id, 1])), big = L.chronicle(r, [], at(17), all);
  a.ok(Object.values(big.bonus).every((v, i) => v <= Math.round(r[i].xp * .5)));
  for (const n of ['Squat', 'Presse à cuisses', 'Goblet squat', 'Tractions', 'Tirage vertical', 'Rowing à la poulie', 'Rowing barre']) a.ok(L.EXOS.find(e => e.n === n), n);
});
