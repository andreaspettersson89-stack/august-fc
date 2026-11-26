// Kör: node test/quiz.test.js
const assert = require("assert");
require("../fragor.js"); require("../quiz.js");
const F = globalThis.FRAGOR, Q = globalThis.Quiz;
let n = 0; const t = (namn, f) => { f(); n++; console.log("ok  " + namn); };
function slump(fro) { let s = fro >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

t("frågebanken: 100 frågor per ämne, hela och utan dubbletter", () => {
  for (const a of Q.AMNEN) {
    const lista = F[a.id]; assert.strictEqual(lista.length, 100, a.id);
    const ids = new Set(), texter = new Set();
    for (const f of lista) {
      assert(f.q && f.ratt && f.fel.length === 2, f.id);
      assert(f.niva >= 1 && f.niva <= 4, f.id);
      assert(!f.fel.includes(f.ratt), "rätt svar finns bland de fel: " + f.id);
      assert.notStrictEqual(f.fel[0], f.fel[1], "två lika fel svar: " + f.id);
      assert(!ids.has(f.id)); ids.add(f.id);
      assert(!texter.has(f.q + (f.flagga || "")), "samma fråga två gånger: " + f.id); texter.add(f.q + (f.flagga || ""));
    }
  }
});
t("flaggfrågorna har en flagga att visa", () => {
  F.varlden.filter(f => /flaggan/.test(f.q)).forEach(f => assert(f.flagga, f.id));
});
t("100 frågor i rad utan fel svar: ingen kommer två gånger", () => {
  const l = Q.nyttLage(), rnd = slump(1), sett = new Set();
  for (let i = 0; i < 100; i++) { const v = Q.valj(F.fotboll, l, rnd); assert(!sett.has(v.fraga.id), "igen: " + v.fraga.id); sett.add(v.fraga.id); Q.efterSvar(l, v.fraga, true); }
  assert.strictEqual(Q.nyaKvar(F.fotboll, l), 0);
});
t("när alla kommit en gång börjar en ny omgång", () => {
  const l = Q.nyttLage(), rnd = slump(2);
  for (let i = 0; i < 100; i++) Q.efterSvar(l, Q.valj(F.varlden, l, rnd).fraga, true);
  Q.valj(F.varlden, l, rnd); assert.strictEqual(l.omgang, 2); assert(Q.nyaKvar(F.varlden, l) === 100);
});
t("på nivå 1 kommer nivå 1-frågor först", () => {
  const l = Q.nyttLage(); l.iRad = -1000; // låt nivån stå still
  for (let i = 0; i < 30; i++) { const v = Q.valj(F.kroppen, l, slump(i)); assert.strictEqual(v.fraga.niva, 1); Q.efterSvar(l, v.fraga, true); l.niva = 1; }
});
t("3 rätt i rad → upp, 2 fel i rad → ner, inom 1–4", () => {
  const l = Q.nyttLage(), f = F.fotboll[0];
  Q.efterSvar(l, f, true); Q.efterSvar(l, f, true); assert.strictEqual(Q.efterSvar(l, f, true), 1); assert.strictEqual(l.niva, 2);
  Q.efterSvar(l, f, false); assert.strictEqual(Q.efterSvar(l, f, false), -1); assert.strictEqual(l.niva, 1);
  for (let i = 0; i < 4; i++) Q.efterSvar(l, f, false); assert.strictEqual(l.niva, 1);
  for (let i = 0; i < 30; i++) Q.efterSvar(l, f, true); assert.strictEqual(l.niva, 4);
});
t("ett fel svar kommer tillbaka, men tidigast efter 4 andra frågor", () => {
  const l = Q.nyttLage(), rnd = slump(5);
  const forsta = Q.valj(F.kroppen, l, rnd).fraga; Q.efterSvar(l, forsta, false);
  let kom = -1;
  for (let i = 1; i <= 30 && kom < 0; i++) { const v = Q.valj(F.kroppen, l, rnd); if (v.fraga.id === forsta.id) { kom = i; assert(v.igen); } Q.efterSvar(l, v.fraga, true); }
  assert(kom > 4, "kom tillbaka efter " + kom); assert(l.felko.length === 0, "rätt svar tar bort den ur kön");
});
t("svårare frågor om de lätta är slut", () => {
  const l = Q.nyttLage(); F.fotboll.filter(f => f.niva === 1).forEach(f => l.sett[f.id] = true);
  assert.strictEqual(Q.valj(F.fotboll, l, slump(9)).fraga.niva, 2);
});
console.log("\n" + n + " tester gröna");
