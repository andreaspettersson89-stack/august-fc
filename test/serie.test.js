// Kör: node test/serie.test.js
const assert = require("assert");
require("../serie.js"); require("../marken.js");
const S = globalThis.Serie, M = globalThis.Marken;
let n = 0; const t = (namn, f) => { f(); n++; console.log("ok  " + namn); };
const spelaSasong = (serie, resultat) => { for (let i = 0; i < S.OMGANGAR; i++) { const [vi, de] = resultat(i); S.spelaOmgang(serie, vi, de); } return serie; };

t("en säsong: alla 8 lag spelar 14 matcher, han möter alla två gånger", () => {
  const s = S.nySerie(); const mot = {};
  for (let i = 0; i < 14; i++) { const m = S.spelaOmgang(s, 1, 0); mot[m.namn] = (mot[m.namn] || 0) + 1; }
  Object.values(s.lag).forEach(r => assert.strictEqual(r.s, 14));
  assert.strictEqual(Object.keys(mot).length, 7); Object.values(mot).forEach(v => assert.strictEqual(v, 2));
  assert(S.klar(s));
});
t("poängen stämmer: 3 för vinst, 1 för oavgjort, och målen går jämnt upp", () => {
  const s = spelaSasong(S.nySerie(), i => [i % 3, 1]);
  let gm = 0, im = 0;
  Object.values(s.lag).forEach(r => { assert.strictEqual(r.p, 3 * r.v + r.o); assert.strictEqual(r.v + r.o + r.f, r.s); gm += r.gm; im += r.im; });
  assert.strictEqual(gm, im);
});
t("Manchester United hamnar sist nästan alltid (minst 45 av 50 säsonger)", () => {
  let sist = 0;
  for (let sa = 1; sa <= 50; sa++) { const s = spelaSasong(S.nySerie(4, sa), () => [1, 1]); const tab = S.tabell(s); if (tab[tab.length - 1].namn === "Manchester United") sist++; }
  assert(sist >= 45, "sist " + sist + " av 50");
});
t("vinner han allt: etta och uppflyttad till Division 3", () => {
  const r = S.avsluta(spelaSasong(S.nySerie(4, 1), () => [3, 0]));
  assert.deepStrictEqual([r.plats, r.upp, r.ny.div, r.ny.sasong, r.ny.omgang], [1, true, 3, 2, 0]);
});
t("förlorar han allt: ingen uppflyttning och ingen nedflyttning", () => {
  const r = S.avsluta(spelaSasong(S.nySerie(3, 1), () => [0, 3]));
  assert(r.plats > 2); assert.strictEqual(r.upp, false); assert.strictEqual(r.ny.div, 3);
});
t("i Division 1 blir en etta mästare och stannar i Division 1", () => {
  const r = S.avsluta(spelaSasong(S.nySerie(1, 1), () => [3, 0]));
  assert.deepStrictEqual([r.mastare, r.upp, r.ny.div], [true, false, 1]);
});
t("samma säsong ger samma resultat för de andra lagen (inget hoppar när appen öppnas igen)", () => {
  const a = spelaSasong(S.nySerie(4, 7), () => [1, 2]), b = spelaSasong(S.nySerie(4, 7), () => [1, 2]);
  assert.deepStrictEqual(a.lag, b.lag);
});
t("bonuspoäng läggs på hans lag", () => { const s = S.nySerie(); S.bonus(s); assert.strictEqual(s.lag[S.EGET].p, 1); });
t("vid lika poäng ligger hans lag före (snällt vid start)", () => { assert.strictEqual(S.plats(S.nySerie()), 1); });

t("märken: steg räknas som trappor", () => {
  const d = M.MARKEN.find(x => x.id === "matcher");
  assert.deepStrictEqual([0, 1, 9, 10, 100, 500].map(v => M.steg(d, v)), [0, 1, 1, 2, 5, 5]);
});
t("märken: nya märken mellan två lägen", () => {
  const ny = M.nya({ matcher: 9, mal: 9 }, { matcher: 10, mal: 9, hattrick: 1 });
  assert.deepStrictEqual(ny.map(x => x.def.id + x.steg), ["matcher2", "hattrick1"]);
});
t("märken: listan visar nästa steg", () => {
  const l = M.lista({ mal: 12 }).find(x => x.def.id === "mal");
  assert.deepStrictEqual([l.steg, l.nasta], [1, 50]);
});
console.log("\n" + n + " tester gröna");
