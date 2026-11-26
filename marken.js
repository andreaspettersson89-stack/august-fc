// Märkena i August FC: trappor där varje steg är ett nytt märke. Testas i test/serie.test.js.
(function (root) {
  var MARKEN = [
    { id: "matcher", namn: "Matcher", ikon: "🏟️", steg: [1, 10, 25, 50, 100], text: "Matcher spelade" },
    { id: "mal", namn: "Målskytt", ikon: "⚽", steg: [10, 50, 100, 250], text: "Mål" },
    { id: "hattrick", namn: "Hattrick", ikon: "🎩", steg: [1, 5, 10], text: "Matcher med 3 mål" },
    { id: "nollan", namn: "Hålla nollan", ikon: "🧤", steg: [1, 10, 25], text: "Matcher utan insläppt mål" },
    { id: "matteniva", namn: "Mattegeni", ikon: "🔢", steg: [3, 5, 8], text: "Högsta matte-nivå" },
    { id: "quizratt", namn: "Quizkung", ikon: "🧠", steg: [25, 100, 250], text: "Rätta quizsvar" },
    { id: "boss", namn: "Bossjägare", ikon: "👑", steg: [1, 5, 10], text: "Vunna bossmatcher" },
    { id: "upp", namn: "Uppåt", ikon: "⬆️", steg: [1, 2, 3], text: "Uppflyttningar" },
    { id: "mastare", namn: "Mästare", ikon: "🏆", steg: [1], text: "Vunnit Division 1" },
    { id: "halvtid", namn: "Halvtidshjälte", ikon: "💪", steg: [10, 50, 100], text: "Halvtidsövningar" },
    { id: "bonus", namn: "Bonusstjärna", ikon: "⭐", steg: [1, 10, 25], text: "Bonusutmaningar klara" }
  ];
  function steg(def, varde) { var n = 0; for (var i = 0; i < def.steg.length; i++) if ((varde || 0) >= def.steg[i]) n++; return n; }
  // Alla märken med hur långt spelaren kommit
  function lista(stat) {
    return MARKEN.map(function (def) {
      var v = stat[def.id] || 0, s = steg(def, v);
      return { def: def, varde: v, steg: s, nasta: s < def.steg.length ? def.steg[s] : null };
    });
  }
  // Märken som blev nya mellan två lägen
  function nya(fore, efter) {
    var ut = [];
    MARKEN.forEach(function (def) { var a = steg(def, fore[def.id]), b = steg(def, efter[def.id]); if (b > a) ut.push({ def: def, steg: b, varde: def.steg[b - 1] }); });
    return ut;
  }
  root.Marken = { MARKEN: MARKEN, steg: steg, lista: lista, nya: nya };
})(typeof window !== "undefined" ? window : globalThis);
