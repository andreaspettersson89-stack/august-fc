// Kör: node test/matte.test.js
// Skapar 3 000 frågor per nivå och räknar om varje svar på ett eget sätt (läser talen ur texten).
const assert = require("assert");
require("../matte.js");
const M = globalThis.Matte;
let n = 0; const t = (namn, f) => { f(); n++; console.log("ok  " + namn); };

// Upprepbar slump så att ett fel går att återskapa
function slump(fro) { let s = fro >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const tal = s => (s.match(/−?\d+/g) || []).map(x => Number(x.replace("−", "-")));

function kontrollera(f) {
  const q = f.q, s = f.svar;
  assert(Number.isInteger(s), "svaret är inte ett heltal: " + JSON.stringify(f));
  assert(f.nyckel, "nyckel saknas: " + q);
  let m;
  if ((m = q.match(/^(\d+) × (\d+) = □$/))) return assert.strictEqual(s, m[1] * m[2], q);
  if ((m = q.match(/^(\d+) ÷ (\d+) = □$/))) { assert.strictEqual(m[1] % m[2], 0, q); return assert.strictEqual(s, m[1] / m[2], q); }
  if ((m = q.match(/^(\d+) ÷ (\d+) = □ rest (\d+)$/))) { assert(+m[3] > 0 && +m[3] < +m[2], q); return assert.strictEqual(s * m[2] + +m[3], +m[1], q); }
  if ((m = q.match(/^(\d+) ÷ (\d+) = (\d+) rest □$/))) { assert(s > 0 && s < +m[2], q); return assert.strictEqual(m[3] * m[2] + s, +m[1], q); }
  if ((m = q.match(/^(\d+) \+ (\d+) = □$/))) return assert.strictEqual(s, +m[1] + +m[2], q);
  if ((m = q.match(/^(\d+) − (\d+) = □$/))) return assert.strictEqual(s, m[1] - m[2], q);
  if ((m = q.match(/^(Hälften|En tredjedel|En fjärdedel|En femtedel|En tiondel|Tre fjärdedelar) av (\d+) = □$/))) {
    const del = { "Hälften": 1/2, "En tredjedel": 1/3, "En fjärdedel": 1/4, "En femtedel": 1/5, "En tiondel": 1/10, "Tre fjärdedelar": 3/4 }[m[1]];
    return assert(Math.abs(s - m[2] * del) < 1e-9, q);
  }
  if ((m = q.match(/^(\d+) % av (\d+) = □$/))) return assert(Math.abs(s - m[1] * m[2] / 100) < 1e-9, q);
  if ((m = q.match(/^□ \+ (\d+) = (\d+)$/))) return assert.strictEqual(s + +m[1], +m[2], q);
  if ((m = q.match(/^(\d+) · □ = (\d+)$/))) return assert.strictEqual(s * m[1], +m[2], q);
  if ((m = q.match(/^□ − (\d+) = (\d+)$/))) return assert.strictEqual(s - m[1], +m[2], q);
  if ((m = q.match(/^(−?\d+) ([+−]) (\d+) = □$/))) {
    const a = Number(m[1].replace("−", "-")), b = +m[3];
    return assert.strictEqual(s, m[2] === "+" ? a + b : a - b, q);
  }
  // Textuppgifterna (nivå 7)
  const x = tal(q);
  if (/mål i varje match/.test(q)) return assert.strictEqual(s, x[0] * x[1], q);
  if (/supportrar/.test(q)) { assert(s > 0, q); return assert.strictEqual(s, x[0] - x[1], q); }
  if (/delas in i lag/.test(q)) { assert.strictEqual(x[0] % x[1], 0, q); return assert.strictEqual(s, x[0] / x[1], q); }
  if (/matchtröja/.test(q)) return assert.strictEqual(s, x[0] * x[1], q);
  if (/lägger till/.test(q)) return assert.strictEqual(s, x[0] + x[1], q);
  if (/poäng/.test(q)) return assert.strictEqual(s, x[0] + 3 * x[2], q); // x[1] är "3 poäng"
  throw new Error("okänd sorts fråga: " + q);
}

for (let niva = 1; niva <= M.MAXNIVA; niva++) {
  t("nivå " + niva + " (" + M.NIVAER[niva] + "): 3 000 frågor, alla svar stämmer", () => {
    const rnd = slump(niva * 7919);
    const sett = new Set();
    for (let i = 0; i < 3000; i++) {
      const f = M.skapa(niva, rnd);
      assert.strictEqual(f.niva, niva);
      kontrollera(f);
      sett.add(f.q);
    }
    assert(sett.size > 30, "för få olika frågor på nivå " + niva + ": " + sett.size);
  });
}

t("nivå 1: bara tabellerna 2–10", () => {
  const rnd = slump(1);
  for (let i = 0; i < 2000; i++) tal(M.skapa(1, rnd).q).forEach(v => assert(v >= 2 && v <= 10));
});
t("bara nivå 8 kan ge minussvar", () => {
  const rnd = slump(2);
  for (let niva = 1; niva <= 7; niva++) for (let i = 0; i < 2000; i++) assert(M.skapa(niva, rnd).svar >= 0);
  let minus = 0; for (let i = 0; i < 2000; i++) if (M.skapa(8, rnd).svar < 0) minus++;
  assert(minus > 100, "nivå 8 ger nästan aldrig minustal");
});
t("svaren får plats i rutan (högst 5 tecken)", () => {
  const rnd = slump(3);
  for (let niva = 1; niva <= 8; niva++) for (let i = 0; i < 2000; i++) assert(String(M.skapa(niva, rnd).svar).length <= 5);
});
t("nivå utanför 1–8 blir närmaste nivå", () => {
  assert.strictEqual(M.skapa(0).niva, 1); assert.strictEqual(M.skapa(99).niva, 8);
});

t("tre rätt i rad → upp en nivå", () => {
  let l = { niva: 1 };
  l = M.efterSvar(l, true); l = M.efterSvar(l, true); assert.strictEqual(l.niva, 1);
  l = M.efterSvar(l, true); assert.deepStrictEqual([l.niva, l.andring, l.iRad], [2, 1, 0]);
});
t("ett fel nollar rätt-i-rad, två fel i rad → ner en nivå", () => {
  let l = { niva: 4 };
  l = M.efterSvar(l, true); l = M.efterSvar(l, true); l = M.efterSvar(l, false);
  assert.deepStrictEqual([l.niva, l.iRad, l.felIRad], [4, 0, 1]);
  l = M.efterSvar(l, false); assert.deepStrictEqual([l.niva, l.andring], [3, -1]);
});
t("rätt, fel, rätt, fel ... ändrar ingen nivå", () => {
  let l = { niva: 5 };
  for (let i = 0; i < 10; i++) l = M.efterSvar(l, i % 2 === 0);
  assert.strictEqual(l.niva, 5);
});
t("aldrig under 1 eller över 8", () => {
  let l = { niva: 1 }; for (let i = 0; i < 6; i++) l = M.efterSvar(l, false); assert.strictEqual(l.niva, 1);
  l = { niva: 8 }; for (let i = 0; i < 9; i++) l = M.efterSvar(l, true); assert.strictEqual(l.niva, 8);
});
t("tolka: siffror, minustecken och tom ruta", () => {
  assert.strictEqual(M.tolka("56"), 56); assert.strictEqual(M.tolka("−8"), -8);
  assert.strictEqual(M.tolka(""), null); assert.strictEqual(M.tolka("−"), null);
});

console.log("\n" + n + " tester gröna");
