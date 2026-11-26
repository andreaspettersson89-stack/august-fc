// Mattefrågorna i August FC. Koden räknar fram varje tal, så svaret är alltid rätt och frågorna tar aldrig slut.
// Ingen AI. Testas i test/matte.test.js (kör: node test/matte.test.js).
//
// En fråga är { niva, q, svar, nyckel } där
//   q      = texten som visas. "□" är rutan där svaret skrivs. Saknas □ visas svaret under texten.
//   svar   = heltal (kan vara negativt på nivå 8)
//   nyckel = vad frågan tränar, för föräldravyns "det som tar emot" (t.ex. "7 × 8")
(function (root) {
  var NIVAER = [
    null,
    "Gångertabellerna 2–10",
    "Tabellerna 11–12 och division",
    "Större gånger och division med rest",
    "Plus och minus med stora tal",
    "Bråk av tal",
    "Procent",
    "Textuppgifter",
    "Ekvationer och minustal"
  ];
  var MAXNIVA = 8;

  function verktyg(rnd) {
    rnd = rnd || Math.random;
    return {
      r: function (a, b) { return a + Math.floor(rnd() * (b - a + 1)); },
      valj: function (lista) { return lista[Math.floor(rnd() * lista.length)]; },
      chans: function (p) { return rnd() < p; }
    };
  }

  function gangerNyckel(a, b) { return Math.min(a, b) + " × " + Math.max(a, b); }

  var skapare = {
    1: function (t) {
      var a = t.r(2, 10), b = t.r(2, 10);
      return { q: a + " × " + b + " = □", svar: a * b, nyckel: gangerNyckel(a, b) };
    },
    2: function (t) {
      if (t.chans(0.5)) {
        var a = t.r(11, 12), b = t.r(2, 10);
        return t.chans(0.5)
          ? { q: a + " × " + b + " = □", svar: a * b, nyckel: gangerNyckel(a, b) }
          : { q: b + " × " + a + " = □", svar: a * b, nyckel: gangerNyckel(a, b) };
      }
      var d = t.r(2, 12), s = t.r(2, 12);
      return { q: d * s + " ÷ " + d + " = □", svar: s, nyckel: "delat med " + d };
    },
    3: function (t) {
      if (t.chans(0.5)) {
        var a = t.r(13, 99), b = t.r(2, 9);
        return { q: a + " × " + b + " = □", svar: a * b, nyckel: "tvåsiffrigt gånger ensiffrigt" };
      }
      var d = t.r(3, 9), k = t.r(3, 12), rest = t.r(1, d - 1), tal = d * k + rest;
      return t.chans(0.5)
        ? { q: tal + " ÷ " + d + " = □ rest " + rest, svar: k, nyckel: "division med rest" }
        : { q: tal + " ÷ " + d + " = " + k + " rest □", svar: rest, nyckel: "division med rest" };
    },
    4: function (t) {
      var a, b;
      if (t.chans(0.5)) { a = t.r(12, 95) * 10 + t.valj([0, 0, 5]); b = t.r(3, 90) * 10 + t.valj([0, 5]); }
      else { a = t.r(10, 45) * 100 + t.r(0, 9) * 10; b = t.r(2, 9) * 100 + t.r(0, 9) * 10; }
      if (t.chans(0.5)) return { q: a + " + " + b + " = □", svar: a + b, nyckel: "plus med stora tal" };
      if (a < b) { var x = a; a = b; b = x; }
      if (a === b) a += 100;
      return { q: a + " − " + b + " = □", svar: a - b, nyckel: "minus med stora tal" };
    },
    5: function (t) {
      var b = t.valj([[2, "Hälften"], [3, "En tredjedel"], [4, "En fjärdedel"], [5, "En femtedel"], [10, "En tiondel"], [4, "Tre fjärdedelar", 3]]);
      var namnare = b[0], text = b[1], taljare = b[2] || 1;
      var tal = namnare * (namnare === 10 ? t.r(2, 15) : t.r(2, 12));
      return { q: text + " av " + tal + " = □", svar: tal / namnare * taljare, nyckel: text.toLowerCase() + " av" };
    },
    6: function (t) {
      var p = t.valj([10, 50, 25, 20, 75]), tal;
      if (p === 10) tal = t.r(2, 50) * 10;
      else if (p === 50) tal = t.r(2, 150) * 2;
      else if (p === 20) tal = t.r(2, 40) * 5;
      else tal = t.r(2, 40) * 4; // 25 % och 75 %
      return { q: p + " % av " + tal + " = □", svar: tal * p / 100, nyckel: p + " % av" };
    },
    7: function (t) {
      var typ = t.r(1, 6), a, b;
      if (typ === 1) { a = t.r(2, 5); b = t.r(3, 9);
        return { q: "Laget gjorde " + a + " mål i varje match, i " + b + " matcher. Hur många mål blev det?", svar: a * b, nyckel: "textuppgift gånger" }; }
      if (typ === 2) { a = t.r(20, 95) * 10; b = t.r(2, Math.floor(a / 10) - 1) * 10;
        return { q: "Det satt " + a + " supportrar på läktaren. " + b + " gick hem i halvtid. Hur många var kvar?", svar: a - b, nyckel: "textuppgift minus" }; }
      if (typ === 3) { b = t.r(3, 7); a = b * t.r(2, 6);
        return { q: a + " spelare ska delas in i lag med " + b + " i varje. Hur många lag blir det?", svar: a / b, nyckel: "textuppgift delat med" }; }
      if (typ === 4) { a = t.r(3, 9) * 50; b = t.r(2, 4);
        return { q: "En matchtröja kostar " + a + " kr. Vad kostar " + b + " tröjor?", svar: a * b, nyckel: "textuppgift pengar" }; }
      if (typ === 5) { a = t.r(1, 8);
        return { q: "En match är 90 minuter. Domaren lägger till " + a + " minuter. Hur många minuter spelas det totalt?", svar: 90 + a, nyckel: "textuppgift tid" }; }
      a = t.r(5, 30); b = t.r(2, 6);
      return { q: "Laget har " + a + " poäng. En vinst ger 3 poäng. Hur många poäng har laget efter " + b + " vinster till?", svar: a + 3 * b, nyckel: "textuppgift poäng" };
    },
    8: function (t) {
      var typ = t.r(1, 5), x, a;
      if (typ === 1) { x = t.r(2, 30); a = t.r(2, 20);
        return { q: "□ + " + a + " = " + (x + a), svar: x, nyckel: "ekvation plus" }; }
      if (typ === 2) { x = t.r(2, 12); a = t.r(2, 9);
        return { q: a + " · □ = " + a * x, svar: x, nyckel: "ekvation gånger" }; }
      if (typ === 3) { x = t.r(10, 40); a = t.r(2, 9);
        return { q: "□ − " + a + " = " + (x - a), svar: x, nyckel: "ekvation minus" }; }
      if (typ === 4) { var s = t.r(1, 9), d = t.r(s + 1, s + 10);
        return { q: s + " − " + d + " = □", svar: s - d, nyckel: "minustal" }; }
      var n = t.r(2, 9), m = t.r(1, 15);
      return t.chans(0.5)
        ? { q: "−" + n + " + " + m + " = □", svar: m - n, nyckel: "minustal" }
        : { q: "−" + n + " − " + m + " = □", svar: -n - m, nyckel: "minustal" };
    }
  };

  function skapa(niva, rnd) {
    niva = Math.max(1, Math.min(MAXNIVA, niva | 0));
    var f = skapare[niva](verktyg(rnd));
    f.niva = niva;
    return f;
  }

  // Svårigheten följer spelaren: 3 rätt i rad på nivån → upp en nivå. 2 fel i rad → ner en nivå.
  // Returnerar ett nytt läge { niva, iRad, felIRad, andring } där andring är +1, -1 eller 0.
  function efterSvar(lage, ratt) {
    var niva = lage.niva || 1, iRad = lage.iRad || 0, felIRad = lage.felIRad || 0, andring = 0;
    if (ratt) {
      iRad++; felIRad = 0;
      if (iRad >= 3 && niva < MAXNIVA) { niva++; iRad = 0; andring = 1; }
    } else {
      felIRad++; iRad = 0;
      if (felIRad >= 2 && niva > 1) { niva--; felIRad = 0; andring = -1; }
    }
    return { niva: niva, iRad: iRad, felIRad: felIRad, andring: andring };
  }

  // Läser spelarens inskrivna svar. Tom ruta eller bara ett minus = inget svar.
  function tolka(text) {
    if (text === "" || text === "−" || text === "-") return null;
    var n = Number(String(text).replace("−", "-"));
    return isFinite(n) ? n : null;
  }

  root.Matte = { skapa: skapa, efterSvar: efterSvar, tolka: tolka, NIVAER: NIVAER, MAXNIVA: MAXNIVA };
})(typeof window !== "undefined" ? window : globalThis);
