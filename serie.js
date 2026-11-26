// Serien i August FC: 8 lag, 14 omgångar per säsong. Testas i test/serie.test.js.
//
// - Varje match spelaren gör är en omgång. Han möter de 7 andra lagen två gånger per säsong.
// - De andra lagens matcher räknas fram av koden samtidigt (påhittade resultat, men samma varje gång).
// - Topp två flyttas upp en division när säsongen är slut. Ingen åker ur (det ska vara kul).
// - Manchester United är alltid ett riktigt svagt lag och finns i varje division (Andreas önskan).
(function (root) {
  var LAG = [
    { namn: "Ekbackens IF", kort: "EKB", styrka: 1.2 },
    { namn: "Grusvägens BK", kort: "GRU", styrka: 0.9 },
    { namn: "Manchester United", kort: "MUN", styrka: 0.2, svag: true },
    { namn: "Nordstjärnan", kort: "NOR", styrka: 1.6 },
    { namn: "Bergsviks FF", kort: "BER", styrka: 1.4 },
    { namn: "Sjöviks SK", kort: "SJÖ", styrka: 1.1 },
    { namn: "Lindgårdens IF", kort: "LIN", styrka: 1.0 }
  ];
  var EGET = "__eget", OMGANGAR = 14, UPP = 2, FORSTA_DIV = 4;

  function divnamn(div) { return "Division " + div; }
  function slump(fro) { var s = (fro * 2654435761) >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function nyRad() { return { s: 0, v: 0, o: 0, f: 0, gm: 0, im: 0, p: 0 }; }

  function nySerie(div, sasong) {
    var lag = {}; lag[EGET] = nyRad();
    LAG.forEach(function (l) { lag[l.namn] = nyRad(); });
    return { div: div || FORSTA_DIV, sasong: sasong || 1, omgang: 0, lag: lag };
  }
  function nastaMot(serie) { return LAG[serie.omgang % LAG.length]; }
  function lagInfo(namn) { for (var i = 0; i < LAG.length; i++) if (LAG[i].namn === namn) return LAG[i]; return null; }

  function registrera(lag, a, b, ma, mb) {
    var A = lag[a], B = lag[b];
    A.s++; B.s++; A.gm += ma; A.im += mb; B.gm += mb; B.im += ma;
    if (ma > mb) { A.v++; B.f++; A.p += 3; }
    else if (ma < mb) { B.v++; A.f++; B.p += 3; }
    else { A.o++; B.o++; A.p++; B.p++; }
  }
  function mal(styrka, rnd) { // slumpat antal mål kring styrkan
    var L = Math.exp(-styrka), k = 0, p = 1;
    do { k++; p *= rnd(); } while (p > L && k < 8);
    return k - 1;
  }

  // Spelarens match är klar: lägg in den och räkna fram omgångens andra matcher. Returnerar motståndaren.
  function spelaOmgang(serie, vi, de) {
    var mot = nastaMot(serie);
    registrera(serie.lag, EGET, mot.namn, vi, de);
    var rnd = slump(serie.sasong * 1009 + serie.omgang * 31 + serie.div * 7);
    var ovriga = LAG.filter(function (l) { return l.namn !== mot.namn; });
    for (var i = ovriga.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), x = ovriga[i]; ovriga[i] = ovriga[j]; ovriga[j] = x; }
    var hojning = (FORSTA_DIV - serie.div) * 0.15; // högre division = lite jämnare och fler mål
    for (var k = 0; k + 1 < ovriga.length; k += 2) {
      var a = ovriga[k], b = ovriga[k + 1];
      registrera(serie.lag, a.namn, b.namn, mal(a.styrka + (a.svag ? 0 : hojning), rnd), mal(b.styrka + (b.svag ? 0 : hojning), rnd));
    }
    serie.omgang++;
    return mot;
  }
  function bonus(serie, poang) { serie.lag[EGET].p += poang || 1; }

  // Tabellen, bäst först: poäng, målskillnad, gjorda mål, namn
  function tabell(serie) {
    return Object.keys(serie.lag).map(function (namn) {
      var r = serie.lag[namn], info = lagInfo(namn);
      return { namn: namn, eget: namn === EGET, svag: !!(info && info.svag), s: r.s, v: r.v, o: r.o, f: r.f, gm: r.gm, im: r.im, p: r.p };
    }).sort(function (a, b) {
      return b.p - a.p || (b.gm - b.im) - (a.gm - a.im) || b.gm - a.gm || (a.eget ? -1 : b.eget ? 1 : a.namn.localeCompare(b.namn, "sv"));
    });
  }
  function plats(serie) { var t = tabell(serie); for (var i = 0; i < t.length; i++) if (t[i].eget) return i + 1; }
  function klar(serie) { return serie.omgang >= OMGANGAR; }
  // Säsongen är slut: placering, uppflyttning och nästa säsongs serie
  function avsluta(serie) {
    var pl = plats(serie), upp = pl <= UPP && serie.div > 1, mastare = serie.div === 1 && pl === 1;
    return { plats: pl, upp: upp, mastare: mastare, gammalDiv: serie.div, ny: nySerie(upp ? serie.div - 1 : serie.div, serie.sasong + 1) };
  }

  root.Serie = { LAG: LAG, EGET: EGET, OMGANGAR: OMGANGAR, UPP: UPP, divnamn: divnamn, nySerie: nySerie, nastaMot: nastaMot,
    spelaOmgang: spelaOmgang, bonus: bonus, tabell: tabell, plats: plats, klar: klar, avsluta: avsluta, lagInfo: lagInfo };
})(typeof window !== "undefined" ? window : globalThis);
