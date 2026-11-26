// Quizen i August FC: vilken fråga som kommer härnäst och hur nivån flyttar sig. Testas i test/quiz.test.js.
//
// Regler
// - Svårigheten följer spelaren i varje ämne (nivå 1–4): 3 rätt i rad → upp, 2 fel i rad → ner.
// - En fråga kommer inte igen förrän alla frågor i ämnet har kommit en gång (då börjar en ny omgång).
// - En fråga han svarade fel på kommer tillbaka efter minst 4 andra frågor i samma ämne.
// - Frågor väljs i första hand på hans nivå, annars lättare, annars svårare.
(function (root) {
  var AMNEN = [
    { id: "fotboll", namn: "Fotboll", ikon: "⚽", lang: "Fotbollskunskap" },
    { id: "varlden", namn: "Världen", ikon: "🌍", lang: "Världen genom fotbollen" },
    { id: "kroppen", namn: "Kroppen", ikon: "💪", lang: "Kroppen och träningen" }
  ];
  var MAXNIVA = 4, ATERKOMST = 4;

  function nyttLage() { return { niva: 1, iRad: 0, felIRad: 0, antal: 0, sett: {}, felko: [], omgang: 1 }; }

  function nyaKvar(fragor, lage) {
    var n = 0; for (var i = 0; i < fragor.length; i++) if (!lage.sett[fragor[i].id]) n++; return n;
  }

  function valj(fragor, lage, rnd) {
    rnd = rnd || Math.random;
    var pick = function (lista) { return lista[Math.floor(rnd() * lista.length)]; };
    // 1) En fråga han svarade fel på, som legat tillräckligt länge, får komma tillbaka (ungefär varannan gång)
    var klara = lage.felko.filter(function (x) { return lage.antal >= x.efter; });
    if (klara.length && rnd() < 0.5) {
      var id = klara[0].id;
      for (var i = 0; i < fragor.length; i++) if (fragor[i].id === id) return { fraga: fragor[i], igen: true };
    }
    // 2) En ny fråga: hans nivå, annars lättare (närmast först), annars svårare
    var nya = fragor.filter(function (f) { return !lage.sett[f.id]; });
    if (!nya.length) { lage.sett = {}; lage.omgang++; nya = fragor.slice(); }
    for (var steg = 0; steg < MAXNIVA; steg++) {
      var ner = nya.filter(function (f) { return f.niva === lage.niva - steg; });
      if (ner.length) return { fraga: pick(ner), igen: false };
    }
    for (var upp = 1; upp < MAXNIVA; upp++) {
      var hog = nya.filter(function (f) { return f.niva === lage.niva + upp; });
      if (hog.length) return { fraga: pick(hog), igen: false };
    }
    return { fraga: pick(nya), igen: false };
  }

  // Uppdaterar läget (ändrar objektet) och returnerar nivåändringen (+1, -1 eller 0)
  function efterSvar(lage, fraga, ratt) {
    lage.sett[fraga.id] = true;
    lage.antal++;
    var andring = 0;
    var iKo = -1; for (var i = 0; i < lage.felko.length; i++) if (lage.felko[i].id === fraga.id) iKo = i;
    if (ratt) {
      if (iKo >= 0) lage.felko.splice(iKo, 1);
      lage.iRad++; lage.felIRad = 0;
      if (lage.iRad >= 3 && lage.niva < MAXNIVA) { lage.niva++; lage.iRad = 0; andring = 1; }
    } else {
      if (iKo >= 0) lage.felko[iKo].efter = lage.antal + ATERKOMST;
      else lage.felko.push({ id: fraga.id, efter: lage.antal + ATERKOMST });
      lage.felIRad++; lage.iRad = 0;
      if (lage.felIRad >= 2 && lage.niva > 1) { lage.niva--; lage.felIRad = 0; andring = -1; }
    }
    return andring;
  }

  root.Quiz = { AMNEN: AMNEN, MAXNIVA: MAXNIVA, nyttLage: nyttLage, valj: valj, efterSvar: efterSvar, nyaKvar: nyaKvar };
})(typeof window !== "undefined" ? window : globalThis);
