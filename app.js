// August FC – spelet. Allt sparas bara i telefonen (localStorage). Ingen server, ingen AI.
(function () {
  "use strict";
  var NYCKEL = "august-fc-v1";
  var MATCH_FRAGOR = 10;
  var MINSTA_TID_FOR_MATCH = 5 * 60; // sekunder: en ny match startar bara om minst 5 minuter är kvar
  var BOSS_SEKUNDER = 25;            // tidspress i bossmatchen
  var MAX_BONUS = 3;                 // högst så många bonusutmaningar väntar samtidigt
  var $ = function (id) { return document.getElementById(id); };
  var tel = $("tel");

  // En ny boss varje vecka. Bossmatchen är svårare och har tidspress, och vinsten ger märket Bossjägare.
  var BOSSAR = [
    { namn: "Stålbergs IK", kort: "STÅ" }, { namn: "Järnvägens FF", kort: "JÄR" },
    { namn: "Kungsholmens BK", kort: "KUN" }, { namn: "Fjällets IF", kort: "FJÄ" }
  ];
  var OVNINGAR = [
    { ikon: "🦵", ovn: "5 air squats", hur: "Ner som om du ska sätta dig på en stol, sedan upp igen.", visste: "I en knäböj jobbar framsida lår och rumpan mest. Det är de som gör att du hoppar högt och springer snabbt." },
    { ikon: "💪", ovn: "5 armhävningar", hur: "På knäna går också bra. Rak i kroppen!", visste: "I en armhävning jobbar bröstet, axlarna och baksidan av armen (triceps)." },
    { ikon: "🦘", ovn: "10 hopp på stället", hur: "Landa mjukt på framfoten.", visste: "Vaderna och hälsenan funkar som fjädrar när du hoppar. Bra för nickar och snabba starter." },
    { ikon: "🧱", ovn: "Planka 15 sekunder", hur: "Rak som en bräda, från huvud till hälar.", visste: "Plankan tränar magen och bålen. En stark bål gör att du står emot i närkamper.", sek: 15 },
    { ikon: "🏃", ovn: "10 snabba knälyft", hur: "Spring på stället och lyft knäna högt.", visste: "Knälyft tränar musklerna framtill på höften. Dem använder du när du sprintar." },
    { ikon: "🦩", ovn: "Stå på ett ben i 15 sekunder", hur: "Byt ben om du vill. Titta på en punkt framför dig.", visste: "Balansen sitter i innerörat och i fötterna. Bra balans gör att du står kvar i tacklingar.", sek: 15 }
  ];
  // Bonusutmaningar: görs på riktigt, en vuxen bockar av i föräldravyn
  var UTMANINGAR = [
    { ikon: "🦶", text: "10 passningar mot väggen med vänsterfoten" },
    { ikon: "⚽", text: "Jonglera bollen 10 gånger" },
    { ikon: "💪", text: "10 armhävningar (knäna går bra)" },
    { ikon: "🦵", text: "15 air squats" },
    { ikon: "🏃", text: "5 sprinter så fort du kan, 10 meter" },
    { ikon: "🎯", text: "Träffa en burk eller kon 3 gånger med bollen" },
    { ikon: "🔄", text: "Dribbla runt 5 koner (eller skor) och tillbaka" },
    { ikon: "🧱", text: "Planka i 30 sekunder" }
  ];
  var ZONER = { "-2": "Eget straffområde", "-1": "Egen planhalva", "0": "Mittplan", "1": "Anfall", "2": "Skottläge" };

  // ---------- Sparat läge ----------
  function tomData() { return { version: 1, pin: null, aktiv: null, profiler: {} }; }
  function las() {
    try { var d = JSON.parse(localStorage.getItem(NYCKEL)); if (d && d.version === 1) return d; } catch (e) {}
    return tomData();
  }
  var data = las();
  function spara() { try { localStorage.setItem(NYCKEL, JSON.stringify(data)); } catch (e) {} }
  function datumtext(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function idag() { return datumtext(new Date()); }
  // Veckonummer enligt svensk kalender (måndag först)
  function vecka() {
    var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
    var v1 = new Date(d.getFullYear(), 0, 4);
    return d.getFullYear() + "-v" + (1 + Math.round(((d - v1) / 864e5 - 3 + ((v1.getDay() + 6) % 7)) / 7));
  }
  function veckoBoss() { var n = parseInt(vecka().split("-v")[1], 10) || 0; return BOSSAR[n % BOSSAR.length]; }
  function lagnamn(namn) { return namn + " FC"; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function lagkort(lag) {
    var ord = lag.trim().split(/\s+/);
    if (ord.length > 1 && /^FC$/i.test(ord[ord.length - 1])) return (ord[0].charAt(0) + "FC").toUpperCase(); // August FC → AFC
    return (ord.length > 1 ? ord.map(function (o) { return o[0]; }).join("") : lag.slice(0, 3)).toUpperCase().slice(0, 3);
  }
  function nyProfil(namn) {
    var id = "p" + Date.now().toString(36) + Math.floor(Math.random() * 1000);
    data.profiler[id] = { id: id, namn: namn, lag: lagnamn(namn), maxtid: 20, niva: 1, iRad: 0, felIRad: 0,
      matcher: [], miss: {}, perNiva: {}, tid: { datum: idag(), sek: 0, extra: 0 } };
    return data.profiler[id];
  }
  function profil() { return data.profiler[data.aktiv]; }
  // Delar som kom till senare skapas när de behövs, så att gamla spelare fungerar
  function serie(p) { if (!p.serie) p.serie = Serie.nySerie(); return p.serie; }
  function stat(p) { if (!p.stat) p.stat = { matcher: p.matcher.length, matteniva: p.niva }; return p.stat; }
  function bonuslista(p) { if (!p.bonus) p.bonus = []; return p.bonus; }
  function quizLage(p, amne) {
    if (!p.quiz) p.quiz = {};
    if (!p.quiz[amne]) p.quiz[amne] = Quiz.nyttLage();
    return p.quiz[amne];
  }
  function bossKlar(p) { return p.boss && p.boss.vecka === vecka(); }
  function amneInfo(id) { for (var i = 0; i < Quiz.AMNEN.length; i++) if (Quiz.AMNEN[i].id === id) return Quiz.AMNEN[i]; }
  function blanda(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function kopia(o) { return JSON.parse(JSON.stringify(o)); }
  function lagetsNamn(p, namn) { return namn === Serie.EGET ? p.lag : namn; }
  function plats(n) { return n + ":a"; }
  // Matchens 10 frågor: 5 matte och 5 quiz, halvtid efter 5. Alla tre quizämnen kommer med i varje match.
  function matchordning() {
    var amnen = blanda(Quiz.AMNEN.map(function (a) { return a.id; }));
    var quiz = amnen.concat(blanda(amnen).slice(0, 2));
    var forsta = blanda(["m", "m", "m", "q", "q"]), andra = blanda(["m", "m", "q", "q", "q"]);
    var k = 0;
    return forsta.concat(andra).map(function (t) { return t === "m" ? "m" : quiz[k++]; });
  }
  function tidIdag(p) {
    if (!p.tid || p.tid.datum !== idag()) p.tid = { datum: idag(), sek: 0, extra: 0 };
    return p.tid;
  }
  // Sekunder kvar i dag, eller Infinity om spelaren saknar gräns
  function kvar(p) {
    if (!p.maxtid) return Infinity;
    var t = tidIdag(p);
    return Math.max(0, (p.maxtid + t.extra) * 60 - t.sek);
  }
  function minuter(sek) { return Math.ceil(sek / 60); }
  function nastaMot(p) { return Serie.nastaMot(serie(p)); }

  // ---------- Skärmbyte ----------
  var aktivSkarm = null;
  function ga(id) {
    document.querySelectorAll(".skarm").forEach(function (s) { s.classList.remove("visas"); });
    var s = $(id); void s.offsetWidth; s.classList.add("visas"); s.scrollTop = 0;
    aktivSkarm = id;
  }

  // Speltiden räknas bara när matchen syns på skärmen
  setInterval(function () {
    if (aktivSkarm !== "match" || document.visibilityState !== "visible" || !profil()) return;
    var t = tidIdag(profil()); t.sek++;
    if (t.sek % 5 === 0) spara();
  }, 1000);
  document.addEventListener("visibilitychange", spara);

  // ---------- Effekter: körs en gång när något händer ----------
  function konfetti(n) {
    var farger = ["#c8102e", "#ffffff", "#d4a017", "#8f1424", "#ffe27a"];
    for (var k = 0; k < n; k++) {
      var d = document.createElement("div"); d.className = "konfetti";
      d.style.left = Math.random() * 100 + "%";
      d.style.background = farger[k % farger.length];
      d.style.setProperty("--x", (Math.random() * 160 - 80) + "px");
      d.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
      d.style.animationDelay = Math.random() * 0.35 + "s";
      tel.appendChild(d);
      (function (el) { setTimeout(function () { el.remove(); }, 2300); })(d);
    }
  }
  function blixtar() { // kamerablixtar över den bortre läktaren på fotot
    for (var k = 0; k < 22; k++) {
      var d = document.createElement("div"); d.className = "blixt";
      d.style.left = Math.random() * 100 + "%"; d.style.top = (122 + Math.random() * 85) + "px";
      d.style.animationDelay = Math.random() * 0.9 + "s";
      $("scen").appendChild(d);
      (function (el) { setTimeout(function () { el.remove(); }, 1900); })(d);
    }
  }
  function skaka() { tel.classList.remove("skak"); void tel.offsetWidth; tel.classList.add("skak"); }
  function omstart(el, klass) { el.classList.remove(klass); void el.offsetWidth; el.classList.add(klass); }

  // ---------- Välkommen ----------
  function visaValkommen() {
    ga("valkommen");
    var falt = $("vNamn");
    falt.value = "";
    $("vLag").textContent = "… FC";
    falt.oninput = function () { var n = falt.value.trim(); $("vLag").textContent = lagnamn(n ? n.charAt(0).toUpperCase() + n.slice(1) : "…"); };
    $("vVidare").onclick = function () {
      var namn = falt.value.trim();
      if (!namn) { falt.focus(); return; }
      namn = namn.charAt(0).toUpperCase() + namn.slice(1);
      var p = nyProfil(namn); data.aktiv = p.id;
      if (data.pin) { spara(); visaStart(); return; }
      valjKod(function () { spara(); visaStart(); });
    };
  }

  // ---------- Föräldrakoden ----------
  function kodSkarm(rubrik, text, klar, avbryt) {
    ga("kod");
    var inmat = "";
    $("kodRubrik").textContent = rubrik; $("kodText").textContent = text; $("kodFel").textContent = "";
    var prickar = $("kodPrickar").children;
    function rita() { for (var i = 0; i < 4; i++) prickar[i].classList.toggle("fylld", i < inmat.length); }
    rita();
    var pad = $("kodPad");
    pad.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "⌫"].map(function (n) {
      return n === "" ? "<span></span>" : '<button data-k="' + n + '">' + n + "</button>";
    }).join("");
    pad.querySelectorAll("button").forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.k;
        if (k === "⌫") inmat = inmat.slice(0, -1);
        else if (inmat.length < 4) inmat += k;
        rita();
        if (inmat.length === 4) setTimeout(function () { var v = inmat; inmat = ""; rita(); klar(v, function (fel) { $("kodFel").textContent = fel; }); }, 150);
      };
    });
    $("kodAvbryt").style.display = avbryt ? "" : "none";
    $("kodAvbryt").onclick = avbryt || null;
  }
  function valjKod(klar, avbryt) {
    kodSkarm("Välj föräldrakod", "Fyra siffror. Koden behövs för speltid och för att byta spelare.", function (forsta) {
      kodSkarm("Skriv koden igen", "Så att vi vet att den blev rätt.", function (andra) {
        if (andra !== forsta) { valjKod(klar, avbryt); setTimeout(function () { $("kodFel").textContent = "Koderna var inte lika. Försök igen."; }, 50); return; }
        data.pin = forsta; spara(); klar();
      }, avbryt);
    }, avbryt);
  }
  function fragaKod(klar) {
    kodSkarm("Föräldrar", "Skriv föräldrakoden", function (v, visaFel) {
      if (v === data.pin) klar(); else visaFel("Fel kod");
    }, function () { visaStart(); });
  }

  // ---------- Tabellen ----------
  function tabellHtml(p, kompakt) {
    var s = serie(p), t = Serie.tabell(s), h = "<tr class='rubrikrad'><td></td><td>Lag</td><td class='s'>S</td><td class='md'>+/−</td><td class='p'>P</td></tr>";
    t.forEach(function (r, i) {
      var sist = i === t.length - 1;
      var klass = (r.eget ? "eget " : "") + (i < Serie.UPP && s.div > 1 ? "upp " : "") + (i === Serie.UPP - 1 && s.div > 1 ? "grans" : "");
      var md = r.gm - r.im;
      h += "<tr class='" + klass + "'><td class='pl'>" + (i + 1) + "</td><td>" + esc(lagetsNamn(p, r.namn)) + (r.svag && sist ? "<span class='skamt'>sist, som vanligt</span>" : "") + "</td><td class='s'>" + r.s + "</td><td class='md'>" + (md > 0 ? "+" : "") + md + "</td><td class='p'>" + r.p + "</td></tr>";
    });
    return h;
  }

  // ---------- Start ----------
  function ritaTid(p, ring, stor, sma) {
    var k = kvar(p);
    if (k === Infinity) {
      stor.textContent = "Ingen tidsgräns"; sma.textContent = "Spela så mycket du vill";
      ring.setAttribute("stroke-dasharray", "97.4 97.4"); return;
    }
    var tot = (p.maxtid + tidIdag(p).extra) * 60;
    ring.setAttribute("stroke-dasharray", (97.4 * k / tot).toFixed(1) + " 97.4");
    stor.textContent = minuter(k) + " min kvar i dag";
    sma.textContent = "av " + (p.maxtid + tidIdag(p).extra) + " minuter · " + (k >= MINSTA_TID_FOR_MATCH ? "räcker till en match till" : "för lite för en match till");
  }
  function markIkon(def, steg, ny) {
    return "<div class='mark" + (steg ? "" : " las") + "' title='" + esc(def.namn) + "'>" + def.ikon + (steg ? "<span class='st'>" + steg + "</span>" : "") + "</div>";
  }
  function forsok(fn) { return function () { if (kvar(profil()) < MINSTA_TID_FOR_MATCH) visaTidSlut(); else fn(); }; }
  function visaStart() {
    var p = profil();
    if (!p) { visaValkommen(); return; }
    ga("start");
    var s = serie(p), mot = nastaMot(p), bokstav = p.lag.charAt(0).toUpperCase();
    $("sLag").textContent = p.lag; $("sLag2").textContent = p.lag;
    $("sSkold").textContent = bokstav; $("sSkold2").textContent = bokstav;
    $("sSub").textContent = Serie.divnamn(s.div) + " · säsong " + s.sasong;
    $("sOmgang").textContent = "OMGÅNG " + (s.omgang + 1) + " AV " + Serie.OMGANGAR;
    $("sMot").textContent = mot.namn; $("sMotSkold").textContent = mot.namn.charAt(0);
    ritaTid(p, $("sRing"), $("sTidStor"), $("sTidSma"));
    $("sAvspark").onclick = forsok(function () { startaMatch(false); });
    // Veckans boss
    var boss = veckoBoss(), bk = $("sBoss");
    bk.style.display = "block";
    if (bossKlar(p)) {
      bk.className = "yta bosskort klar";
      bk.innerHTML = "<div class='etikett'>👑 Veckans bossmatch</div><div>" + (p.boss.vann ? "Du slog " + esc(p.boss.mot) + " " + p.boss.vi + "–" + p.boss.de + "! " : esc(p.boss.mot) + " vann " + p.boss.de + "–" + p.boss.vi + ". ") + "<span class='dim'>Ny boss på måndag.</span></div>";
    } else {
      bk.className = "yta bosskort";
      bk.innerHTML = "<div class='etikett'>👑 Veckans bossmatch</div><b>mot " + esc(boss.namn) + "</b><div class='dim liten'>Svårare frågor och " + BOSS_SEKUNDER + " sekunder per fråga. En chans per vecka.</div><button class='knapp' id='sBossKnapp'>Utmana bossen</button>";
      $("sBossKnapp").onclick = forsok(function () { startaMatch(true); });
    }
    // Väntande bonusutmaning
    var bl = bonuslista(p), bon = $("sBonus");
    bon.style.display = bl.length ? "flex" : "none";
    if (bl.length) bon.innerHTML = "<div class='ikon'>" + bl[0].ikon + "</div><div><div class='etikett' style='margin-bottom:2px'>⭐ Bonusutmaning" + (bl.length > 1 ? " (" + bl.length + " väntar)" : "") + "</div><b>" + esc(bl[0].text) + "</b><div class='not' style='margin-top:2px'>Gör den på riktigt. En vuxen bockar av: +1 poäng i tabellen.</div></div>";
    // Tabellen och märkena
    $("sTabellRubrik").textContent = "Tabellen · " + Serie.divnamn(s.div);
    $("sTabell").innerHTML = tabellHtml(p, true);
    var lista = Marken.lista(stat(p)).filter(function (x) { return x.steg; });
    $("sMarken").innerHTML = lista.length ? lista.map(function (x) { return markIkon(x.def, x.steg); }).join("") : "<span class='dim liten'>Inga märken än. Det första kommer efter första matchen!</span>";
    $("sAllaMarken").onclick = visaMarken;
    $("sForalder").onclick = function () { fragaKod(visaForalder); };
  }
  function visaMarken() {
    var p = profil(), lista = Marken.lista(stat(p));
    ga("marken");
    var tot = 0, max = 0; lista.forEach(function (x) { tot += x.steg; max += x.def.steg.length; });
    $("mkSumma").textContent = tot + " av " + max + " märken";
    $("mkLista").innerHTML = lista.map(function (x) {
      var trappa = x.def.steg.map(function (g, i) { return "<i class='" + (i < x.steg ? "ja" : "") + "'></i>"; }).join("");
      var text = x.def.text + ": " + x.varde + (x.nasta ? " · nästa steg vid " + x.nasta : " · alla steg klara!");
      return "<div class='markkort'>" + markIkon(x.def, x.steg) + "<div style='flex:1'><b>" + esc(x.def.namn) + "</b><div class='dim liten'>" + esc(text) + "</div><div class='trappa'>" + trappa + "</div></div></div>";
    }).join("");
    $("mkTillbaka").onclick = visaStart;
  }

  // ---------- Matchen ----------
  // Bollen står på mitten (0). Rätt svar = ett steg framåt, fel = ett steg bakåt. Tre rätt från mitten = mål.
  var m = null, upptagen = false, klocka = null;
  function startaMatch(boss) {
    var p = profil(), mot = boss ? veckoBoss() : nastaMot(p);
    m = { boss: !!boss, mot: mot, i: 0, vi: 0, de: 0, pos: 0, ratt: 0, quizRatt: 0, prick: [], startniva: p.niva, fraga: null, inmat: "", ordning: matchordning(), halvtidKlar: false };
    $("mVi").textContent = lagkort(p.lag); $("mDe").textContent = mot.kort;
    $("mVi").parentNode.parentNode.classList.toggle("boss", m.boss);
    $("halvtid").classList.remove("visas"); $("utrop").className = "utrop";
    upptagen = false;
    ga("match"); ritaMatch(); nyFraga();
  }
  function ritaMatch() {
    $("mBoll").style.left = (50 + m.pos * 18) + "%";
    $("mZon").textContent = ZONER[m.pos];
    $("mRes").textContent = m.vi + "–" + m.de;
    $("mMinut").textContent = (m.boss ? "👑 " : "") + Math.round(m.i * 90 / MATCH_FRAGOR) + "'";
    var h = "";
    for (var k = 0; k < MATCH_FRAGOR; k++) h += '<i class="' + (m.prick[k] || "") + (k === m.i ? " nu" : "") + '"></i>';
    $("mPrickar").innerHTML = h;
  }
  function ritaSvar() {
    var visat = m.inmat || " ";
    var ruta = $("mRuta");
    if (ruta) ruta.textContent = visat; else $("mSvarRad").textContent = visat;
  }
  // Tidspressen i bossmatchen
  function startaKlocka() {
    stoppaKlocka();
    var k = $("mKlocka"), bar = $("mKlockaBar");
    k.style.display = m.boss ? "block" : "none";
    if (!m.boss) return;
    var slut = Date.now() + BOSS_SEKUNDER * 1000;
    bar.style.width = "100%"; k.classList.remove("bratt");
    klocka = setInterval(function () {
      var kvarMs = slut - Date.now(), andel = Math.max(0, kvarMs / (BOSS_SEKUNDER * 1000));
      bar.style.width = (andel * 100) + "%"; k.classList.toggle("bratt", andel < 0.3);
      if (kvarMs <= 0) { stoppaKlocka(); if (!upptagen && m) { m.tidenSlut = true; svara(false); } }
    }, 100);
  }
  function stoppaKlocka() { if (klocka) { clearInterval(klocka); klocka = null; } }
  function nyFraga() {
    var p = profil(), typ = m.ordning[m.i];
    m.tidenSlut = false;
    if (typ !== "m") { nyQuizfraga(p, typ); startaKlocka(); return; }
    $("mVal").style.display = "none"; $("mSiffror").style.display = "";
    $("mAmne").style.display = "none"; $("mFlagga").style.display = "none";
    var niva = m.boss ? Math.min(Matte.MAXNIVA, p.niva + 1) : p.niva;
    m.fraga = Matte.skapa(niva); m.fraga.typ = "matte"; m.inmat = "";
    $("mNiva").textContent = "Matte · nivå " + niva + (m.boss ? " 👑" : "");
    var q = m.fraga.q, ar = q.indexOf("□") >= 0;
    var html = ar ? q.replace(/[<>&]/g, "").replace("□", '<span class="ruta" id="mRuta"> </span>') : q;
    $("mQ").className = "q" + (ar ? "" : " text");
    $("mQ").innerHTML = html;
    $("mSvarRad").className = "svar" + (ar ? "" : " synlig");
    $("mSvarRad").textContent = ar ? "" : " ";
    $("mMinus").disabled = niva < 8;
    ritaSvar(); startaKlocka();
  }
  function nyQuizfraga(p, amne) {
    var lage = quizLage(p, amne), info = amneInfo(amne);
    // I bossmatchen väljs frågan en nivå svårare, men hans vanliga nivå ändras inte
    var sparadNiva = lage.niva; if (m.boss) lage.niva = Math.min(Quiz.MAXNIVA, lage.niva + 1);
    var v = Quiz.valj(FRAGOR[amne], lage), f = v.fraga, visadNiva = lage.niva;
    lage.niva = sparadNiva;
    m.fraga = { typ: "quiz", amne: amne, id: f.id, q: f.q, ratt: f.ratt, niva: f.niva, nyckel: info.namn + ": " + f.q + (f.flagga ? " " + f.flagga : "") };
    $("mSiffror").style.display = "none";
    $("mNiva").textContent = info.namn + " · nivå " + visadNiva + (m.boss ? " 👑" : "");
    $("mAmne").style.display = "inline-block"; $("mAmne").textContent = info.ikon + " " + info.namn + (v.igen ? " · igen" : "");
    $("mFlagga").style.display = f.flagga ? "block" : "none"; $("mFlagga").textContent = f.flagga || "";
    $("mQ").className = "q text"; $("mQ").textContent = f.q;
    $("mSvarRad").className = "svar"; $("mSvarRad").textContent = "";
    var val = $("mVal"); val.innerHTML = ""; val.style.display = "flex";
    blanda([f.ratt].concat(f.fel)).forEach(function (s) {
      var b = document.createElement("button"); b.textContent = s;
      b.onclick = function () {
        if (upptagen) return;
        var ratt = s === f.ratt;
        b.classList.add(ratt ? "rattval" : "felval");
        svara(ratt);
      };
      val.appendChild(b);
    });
  }
  function tryck(n) {
    if (upptagen || !m || m.fraga.typ !== "matte") return;
    if (n === "del") m.inmat = m.inmat.slice(0, -1);
    else if (n === "minus") { if (m.fraga.niva >= 8) m.inmat = m.inmat.charAt(0) === "−" ? m.inmat.slice(1) : "−" + m.inmat; }
    else if (m.inmat.replace("−", "").length < 5) m.inmat += n;
    ritaSvar();
  }
  function skjut() {
    if (upptagen || !m || m.fraga.typ !== "matte") return;
    var svar = Matte.tolka(m.inmat);
    if (svar === null) { omstart($("mFraga"), "vobbel"); return; }
    svara(svar === m.fraga.svar);
  }
  $("mPad").querySelectorAll("button").forEach(function (b) { b.onclick = function () { tryck(b.dataset.n); }; });
  $("mSkjut").onclick = skjut;
  document.addEventListener("keydown", function (e) {
    if (aktivSkarm !== "match") return;
    if (/^[0-9]$/.test(e.key)) tryck(e.key);
    else if (e.key === "Backspace") tryck("del");
    else if (e.key === "-") tryck("minus");
    else if (e.key === "Enter") skjut();
  });
  $("mAvsluta").onclick = function () {
    if (upptagen) return;
    if (confirm(m && m.boss ? "Avsluta bossmatchen? Då räknas den som förlorad den här veckan." : "Avsluta matchen? Den räknas inte.")) {
      stoppaKlocka();
      if (m && m.boss) { var p = profil(); p.boss = { vecka: vecka(), mot: m.mot.namn, vi: m.vi, de: Math.max(m.de, m.vi + 1), vann: false }; spara(); }
      m = null; visaStart();
    }
  };

  function facit(f) { if (f.typ === "quiz") return "Rätt svar: " + f.ratt; return f.q.indexOf("□") >= 0 ? f.q.replace("□", String(f.svar).replace("-", "−")) : "Svaret är " + String(f.svar).replace("-", "−"); }
  function svara(ratt) {
    var p = profil(), f = m.fraga, stort, litet, klass, tid = 900;
    upptagen = true; stoppaKlocka();
    m.prick[m.i] = ratt ? "r" : "f";
    if (f.typ === "quiz" && !ratt) $("mVal").querySelectorAll("button").forEach(function (x) { if (x.textContent === f.ratt) x.classList.add("rattval"); });
    // Statistik för föräldravyn
    if (!ratt) p.miss[f.nyckel] = (p.miss[f.nyckel] || 0) + 1;
    // Nivån följer spelaren (matten och varje quizämne för sig). I bossmatchen ändras ingen nivå.
    var l = { andring: 0 };
    if (f.typ === "quiz") {
      var pa = (p.perAmne || (p.perAmne = {}))[f.amne] || (p.perAmne[f.amne] = [0, 0]); pa[1]++; if (ratt) { pa[0]++; m.quizRatt++; }
      var lage = quizLage(p, f.amne), fore = { niva: lage.niva, iRad: lage.iRad, felIRad: lage.felIRad };
      var andr = Quiz.efterSvar(lage, { id: f.id }, ratt);
      if (m.boss) { lage.niva = fore.niva; lage.iRad = fore.iRad; lage.felIRad = fore.felIRad; }
      else l = { andring: andr, niva: lage.niva };
    } else {
      var pn = p.perNiva[f.niva] || (p.perNiva[f.niva] = [0, 0]); pn[1]++; if (ratt) pn[0]++;
      if (!m.boss) { l = Matte.efterSvar(p, ratt); p.niva = l.niva; p.iRad = l.iRad; p.felIRad = l.felIRad; }
    }
    if (ratt) {
      m.ratt++;
      if (m.pos === 2) { m.vi++; m.pos = 0; stort = "MÅL!"; litet = "Publiken jublar!"; klass = "mal"; tid = 1800; }
      else { m.pos++; stort = m.pos === 2 ? "Genombrott!" : "Passning!"; litet = l.andring > 0 ? "Rätt! Upp till nivå " + l.niva + " ⬆" : "Rätt!"; klass = "ratt"; if (l.andring > 0) tid = 1300; }
    } else {
      klass = "fel"; tid = 2000; litet = (m.tidenSlut ? "Tiden tog slut! " : "") + facit(f);
      omstart($("mFraga"), "vobbel");
      var malGrans = m.boss ? -1 : -2; // bossen gör mål lättare
      if (m.pos <= malGrans && m.mot.svag) { stort = "United missade!"; }
      else if (m.pos <= malGrans) { m.de++; m.pos = 0; stort = "Insläppt"; }
      else { m.pos--; stort = "Bollen tappad"; }
    }
    m.i++; ritaMatch(); spara();
    if (klass === "mal") { konfetti(60); blixtar(); skaka(); omstart($("mRes"), "pop"); }
    var u = $("utrop");
    u.className = "utrop"; void u.offsetWidth; u.className = "utrop visas " + klass;
    $("utropStort").textContent = stort; $("utropLitet").textContent = litet;
    setTimeout(function () {
      u.className = "utrop";
      if (!m) return;
      if (m.i >= MATCH_FRAGOR) slutsignal();
      else if (m.i === MATCH_FRAGOR / 2) halvtid();
      else { upptagen = false; nyFraga(); }
    }, tid);
  }
  function halvtid() {
    var o = OVNINGAR[Math.floor(Math.random() * OVNINGAR.length)], h = $("halvtid"), k = $("htKnapp");
    $("htIkon").textContent = o.ikon; $("htOvn").textContent = o.ovn; $("htHur").textContent = o.hur; $("htVisste").textContent = o.visste;
    function klar() { k.disabled = false; k.textContent = "Klar! Andra halvlek"; k.onclick = function () { m.halvtidKlar = true; h.classList.remove("visas"); upptagen = false; nyFraga(); }; }
    if (o.sek) {
      k.disabled = false; k.textContent = "Starta " + o.sek + " sekunder";
      k.onclick = function () {
        var t = o.sek; k.onclick = null; k.disabled = true; k.textContent = t;
        var iv = setInterval(function () { t--; k.textContent = t; if (t <= 0) { clearInterval(iv); klar(); } }, 1000);
      };
    } else klar();
    omstart(h, "visas");
  }

  function slutsignal() {
    var p = profil(), st = stat(p), fore = kopia(st), s = serie(p);
    stoppaKlocka();
    p.matcher.push({ datum: idag(), mot: m.mot.namn, vi: m.vi, de: m.de, ratt: m.ratt, antal: MATCH_FRAGOR, boss: m.boss || undefined });
    if (p.matcher.length > 200) p.matcher = p.matcher.slice(-200);
    // Statistik till märkena
    st.matcher = (st.matcher || 0) + 1;
    st.mal = (st.mal || 0) + m.vi;
    if (m.vi >= 3) st.hattrick = (st.hattrick || 0) + 1;
    if (m.de === 0) st.nollan = (st.nollan || 0) + 1;
    st.quizratt = (st.quizratt || 0) + m.quizRatt;
    if (m.halvtidKlar) st.halvtid = (st.halvtid || 0) + 1;
    st.matteniva = Math.max(st.matteniva || 1, p.niva);
    var vinst = m.vi > m.de, oavg = m.vi === m.de, platsFore = Serie.plats(s), sasongInfo = null;
    if (m.boss) {
      p.boss = { vecka: vecka(), mot: m.mot.namn, vi: m.vi, de: m.de, vann: vinst };
      if (vinst) st.boss = (st.boss || 0) + 1;
    } else {
      Serie.spelaOmgang(s, m.vi, m.de);
      if (Serie.klar(s)) {
        sasongInfo = Serie.avsluta(s); sasongInfo.tabell = Serie.tabell(s);
        if (sasongInfo.upp) st.upp = (st.upp || 0) + 1;
        if (sasongInfo.mastare) st.mastare = (st.mastare || 0) + 1;
        p.serie = sasongInfo.ny;
      }
    }
    // En ny bonusutmaning efter vanliga matcher, om inte för många redan väntar
    var nyBonus = null;
    if (!m.boss && bonuslista(p).length < MAX_BONUS) { nyBonus = UTMANINGAR[Math.floor(Math.random() * UTMANINGAR.length)]; p.bonus.push({ ikon: nyBonus.ikon, text: nyBonus.text, datum: idag() }); }
    var nyaMarken = Marken.nya(fore, st);
    spara();

    ga("slut");
    $("slRes").textContent = m.vi + "–" + m.de;
    $("slText").textContent = m.boss
      ? (vinst ? "Du slog bossen " + m.mot.namn + "!" : oavg ? "Oavgjort mot bossen. Nästan!" : m.mot.namn + " vann. Ny boss på måndag!")
      : (vinst ? "Vinst mot " + m.mot.namn + "!" : oavg ? "Oavgjort mot " + m.mot.namn : "Förlust, revansch nästa gång!");
    var stp = $("slStampel"); stp.style.display = vinst || oavg ? "" : "none";
    stp.textContent = m.boss && vinst ? "BOSS SLAGEN" : vinst ? "VINST" : "OAVGJORT"; stp.style.background = vinst ? "var(--gron)" : "var(--guld)";
    $("slRatt").textContent = m.ratt + "/" + MATCH_FRAGOR;
    $("slNiva").textContent = p.niva; $("slMal").textContent = m.vi;
    var diff = p.niva - m.startniva, up = $("slNivaUpp");
    up.style.display = diff ? "" : "none";
    up.textContent = diff > 0 ? "⬆ Matte: från nivå " + m.startniva + " till " + p.niva : "Matte: nivå " + p.niva + " nästa match";
    // Säsongen slut
    var sk = $("slSasong");
    if (sasongInfo) {
      sk.style.display = "block";
      sk.innerHTML = "<div class='etikett'>Säsongen är slut</div><div class='rubrik'>" + esc(p.lag) + " kom " + plats(sasongInfo.plats) + " i " + Serie.divnamn(sasongInfo.gammalDiv) + "</div><p style='margin-top:8px'>" +
        (sasongInfo.mastare ? "🏆 MÄSTARE! Ni vann Division 1!" : sasongInfo.upp ? "⬆️ Uppflyttade till " + Serie.divnamn(sasongInfo.ny.div) + "!" : "Ny säsong i " + Serie.divnamn(sasongInfo.ny.div) + ". Topp två går upp!") + "</p>";
    } else sk.style.display = "none";
    // Tabellplatsen
    var ss = $("slSerie");
    if (!m.boss && !sasongInfo) {
      var platsNu = Serie.plats(s), rorelse = platsNu < platsFore ? " ⬆ upp " + (platsFore - platsNu) : platsNu > platsFore ? " ⬇ ner " + (platsNu - platsFore) : "";
      ss.style.display = "block";
      ss.innerHTML = "<div class='etikett'>Tabellen · omgång " + s.omgang + " av " + Serie.OMGANGAR + "</div><b style='font-size:18px'>" + plats(platsNu) + " i " + Serie.divnamn(s.div) + rorelse + "</b>";
    } else ss.style.display = "none";
    // Nya märken
    var nm = $("slMarken");
    if (nyaMarken.length) {
      nm.style.display = "block";
      nm.innerHTML = "<div class='etikett'>Nytt märke!</div>" + nyaMarken.map(function (x) { return markIkon(x.def, x.steg); }).join("") +
        "<div class='dim liten' style='margin-top:6px'>" + nyaMarken.map(function (x) { return esc(x.def.namn) + " steg " + x.steg; }).join(" · ") + "</div>";
    } else nm.style.display = "none";
    // Bonusutmaningen
    var sb = $("slBonus");
    if (nyBonus) {
      sb.style.display = "flex";
      sb.innerHTML = "<div class='ikon'>" + nyBonus.ikon + "</div><div><div class='etikett' style='margin-bottom:4px'>⭐ Bonusutmaning</div><b>" + esc(nyBonus.text) + "</b><div class='not' style='margin-top:2px'>En vuxen bockar av. Ger +1 poäng i tabellen.</div></div>";
    } else sb.style.display = "none";
    ritaTid(p, $("slRing"), $("slTidStor"), $("slTidSma"));
    var racker = kvar(p) >= MINSTA_TID_FOR_MATCH;
    $("slVidare").textContent = racker ? "Spela en match till" : "Klar för i dag";
    $("slVidare").onclick = function () { if (racker) startaMatch(false); else visaTidSlut(); };
    $("slHem").onclick = visaStart;
    if (vinst || sasongInfo && (sasongInfo.upp || sasongInfo.mastare)) setTimeout(function () { konfetti(sasongInfo ? 90 : 40); }, 350);
    m = null;
  }
  function visaTidSlut() {
    ga("tidslut");
    $("tsMot").textContent = nastaMot(profil()).namn;
    $("tsHem").onclick = visaStart;
  }

  // ---------- Föräldrar ----------
  function visaForalder() {
    var p = profil();
    ga("foralder");
    $("fNamn").textContent = p.namn + " (" + p.lag + ")";
    $("fTillbaka").onclick = visaStart;
    // Speltid
    document.querySelectorAll("#fMaxtid button").forEach(function (b) {
      b.classList.toggle("på", +b.dataset.min === p.maxtid);
      b.onclick = function () { p.maxtid = +b.dataset.min; spara(); visaForalderBehall(); };
    });
    var t = tidIdag(p), spelat = minuter(t.sek);
    $("fIdag").textContent = p.maxtid ? spelat + " av " + (p.maxtid + t.extra) + " min spelade" + (t.extra ? " (varav " + t.extra + " extra i dag)" : "") : spelat + " min spelade, ingen gräns";
    $("fExtraRuta").style.display = p.maxtid ? "" : "none";
    document.querySelectorAll("#fExtra button").forEach(function (b) {
      b.onclick = function () { t.extra += +b.dataset.extra; spara(); visaForalderBehall(); };
    });
    // Bonusutmaningar
    var bl = bonuslista(p);
    $("fBonus").innerHTML = bl.length ? bl.map(function (b, i) {
      return "<li><span>" + b.ikon + " " + esc(b.text) + "</span><button class='bock' data-bonus='" + i + "'>Klar</button></li>";
    }).join("") : "<li class='tom'>Inga väntar just nu.</li>";
    $("fBonus").querySelectorAll("[data-bonus]").forEach(function (b) {
      b.onclick = function () {
        bl.splice(+b.dataset.bonus, 1);
        var st = stat(p); st.bonus = (st.bonus || 0) + 1;
        Serie.bonus(serie(p)); spara(); visaForalderBehall();
      };
    });
    // Matte
    $("fNiva").textContent = "Nivå " + p.niva + " av " + Matte.MAXNIVA;
    $("fNivaNamn").textContent = Matte.NIVAER[p.niva];
    $("fNivaNer").onclick = function () { if (p.niva > 1) { p.niva--; p.iRad = 0; p.felIRad = 0; spara(); visaForalderBehall(); } };
    $("fNivaUpp").onclick = function () { if (p.niva < Matte.MAXNIVA) { p.niva++; p.iRad = 0; p.felIRad = 0; stat(p).matteniva = Math.max(stat(p).matteniva || 1, p.niva); spara(); visaForalderBehall(); } };
    var rader = "";
    for (var n = 1; n <= Matte.MAXNIVA; n++) {
      var pn = p.perNiva[n]; if (!pn) continue;
      rader += '<div class="stapel"><span class="namn">Nivå ' + n + '</span><span class="bar"><i style="width:' + Math.round(100 * pn[0] / pn[1]) + '%"></i></span><span class="v">' + pn[0] + " av " + pn[1] + " rätt</span></div>";
    }
    $("fPerNiva").innerHTML = rader;
    // Quiz
    var varn = [];
    $("fQuiz").innerHTML = Quiz.AMNEN.map(function (a) {
      var lage = quizLage(p, a.id), kvarNya = Quiz.nyaKvar(FRAGOR[a.id], lage), pa = (p.perAmne || {})[a.id];
      if (kvarNya < 20) varn.push(a.namn + " (" + kvarNya + " nya kvar)");
      return '<div class="stapel"><span class="namn" style="width:92px;color:var(--text)">' + a.ikon + " " + a.namn + '</span><span class="bar"><i style="width:' + (pa ? Math.round(100 * pa[0] / pa[1]) : 0) + '%"></i></span><span class="v">nivå ' + lage.niva + " · " + (pa ? pa[0] + "/" + pa[1] + " rätt" : "inga än") + "</span></div>" +
        '<div class="dim" style="font-size:12px;margin:-2px 0 8px 102px">' + kvarNya + " av " + FRAGOR[a.id].length + " frågor kvar att få" + (lage.omgang > 1 ? " · omgång " + lage.omgang : "") + "</div>";
    }).join("");
    $("fQuizVarning").style.display = varn.length ? "block" : "none";
    $("fQuizVarning").textContent = varn.length ? "Snart slut på nya frågor i " + varn.join(", ") + ". Be Claude om fler." : "";
    // Det som tar emot
    var miss = Object.keys(p.miss).map(function (k) { return [k, p.miss[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 5);
    $("fMiss").innerHTML = miss.length ? miss.map(function (x) { return "<li><span>" + esc(x[0]) + "</span><span class='dim'>" + x[1] + " fel</span></li>"; }).join("") : "<li class='tom'>Inget än.</li>";
    // Spelare
    $("fSpelare").innerHTML = Object.keys(data.profiler).map(function (id) {
      var q = data.profiler[id], ar = id === data.aktiv;
      return "<li><span><b>" + esc(q.namn) + "</b> <span class='dim'>" + esc(q.lag) + " · nivå " + q.niva + "</span></span>" +
        (ar ? "<span class='aktivmark'>Spelar nu</span>" : "<span><button class='smaknapp' data-valj='" + id + "'>Välj</button> <button class='smaknapp rod' data-bort='" + id + "'>Ta bort</button></span>") + "</li>";
    }).join("");
    $("fSpelare").querySelectorAll("[data-valj]").forEach(function (b) { b.onclick = function () { data.aktiv = b.dataset.valj; spara(); visaForalder(); }; });
    $("fSpelare").querySelectorAll("[data-bort]").forEach(function (b) {
      b.onclick = function () {
        var q = data.profiler[b.dataset.bort];
        if (confirm("Ta bort " + q.namn + "? Allt " + q.namn + " har spelat försvinner.")) { delete data.profiler[b.dataset.bort]; spara(); visaForalderBehall(); }
      };
    });
    $("fLaggTill").onclick = function () {
      var namn = $("fNyNamn").value.trim(); if (!namn) { $("fNyNamn").focus(); return; }
      namn = namn.charAt(0).toUpperCase() + namn.slice(1);
      var ny = nyProfil(namn); data.aktiv = ny.id; $("fNyNamn").value = ""; spara(); visaForalder();
    };
    $("fNyKod").onclick = function () { valjKod(visaForalder, visaForalder); };
  }
  function visaForalderBehall() { var s = $("foralder").scrollTop; visaForalder(); $("foralder").scrollTop = s; }

  // Testläge (index.html?robot): provskriptet får läsa aktuell fråga. Finns inte annars.
  if (/[?&]robot\b/.test(location.search)) {
    window.__fraga = function () { return m && m.fraga; };
    window.__satt = function (f) { f(data); spara(); };
    window.__match = function () { return m; };
  }

  // ---------- Igång ----------
  if (data.aktiv && data.profiler[data.aktiv]) visaStart(); else visaValkommen();
})();
