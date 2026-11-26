// Provkörning av hela appen i en iPhone-webbläsare (Playwright). Kör från en mapp som har playwright installerat, t.ex.:
//   cp test/robot.mjs ../traningsportal/_august_robot.mjs, kör den där med: node _august_robot.mjs "<sökväg till august-fc>" <utmapp>
// Ta bort kopian efteråt. Skapar också ikon-180.png från ikon.svg.
import { chromium, devices } from 'playwright';
const [,, mapp, ut] = process.argv;
const b = await chromium.launch();
{ const p = await b.newPage({ viewport: { width: 180, height: 180 } });
  await p.goto('file://' + mapp + '/ikon.svg'); await p.screenshot({ path: mapp + '/ikon-180.png' }); await p.close(); }

const ctx = await b.newContext({ ...devices['iPhone 13'] });
const p = await ctx.newPage();
const fel = [];
p.on('pageerror', e => fel.push(e.message));
p.on('console', m => { if (m.type() === 'error') fel.push(m.text()); });
p.on('dialog', d => d.accept());
const ok = (v, t) => { if (!v) { fel.push('MISSLYCKADES: ' + t); console.log('FEL  ' + t); } else console.log('ok   ' + t); };
const text = async sel => (await p.textContent(sel)) || '';
const kod = async k => { for (const c of k) await p.click(`#kodPad [data-k="${c}"]`); await p.waitForTimeout(350); };

// Spelar en hel match. felPa = vilka frågor (0–9) som besvaras fel med flit. vantaUt = fråga som får tiden att ta slut.
async function spelaMatch({ felPa = [], vantaUt = -1, bild = '' } = {}) {
  let quiz = 0, halvtid = false, malBild = false;
  for (let i = 0; i < 10; i++) {
    if (await p.isVisible('#halvtid.visas')) {
      halvtid = true; if (bild) await p.screenshot({ path: ut + '/' + bild + '-halvtid.png' });
      const sek = (await text('#htKnapp')).startsWith('Starta');
      await p.click('#htKnapp'); if (sek) { await p.waitForTimeout(16500); await p.click('#htKnapp'); }
      await p.waitForTimeout(300);
    }
    const f = await p.evaluate(() => window.__fraga && window.__fraga());
    if (i === vantaUt) { if (bild) await p.screenshot({ path: ut + '/' + bild + '-klocka.png' }); await p.waitForTimeout(26500); continue; }
    const felMedFlit = felPa.includes(i);
    if (f.typ === 'quiz') {
      quiz++;
      if (bild && quiz === 1) await p.screenshot({ path: ut + '/' + bild + '-quiz.png' });
      for (const k of await p.$$('#mVal button')) { const t = await k.textContent(); if ((t === f.ratt) !== felMedFlit) { await k.click(); break; } }
    } else {
      const ratt = String(f.svar).replace('-', '−');
      const skriv = felMedFlit ? (ratt === '1' ? '2' : '1') : ratt;
      for (const c of skriv) await p.click(c === '−' ? '#mPad [data-n="minus"]' : `#mPad [data-n="${c}"]`);
      await p.click('#mSkjut');
    }
    if (bild && !malBild && (await p.isVisible('.utrop.mal'))) { await p.waitForTimeout(350); await p.screenshot({ path: ut + '/' + bild + '-mal.png' }); malBild = true; }
    await p.waitForTimeout(2200);
  }
  await p.waitForTimeout(700);
  return { quiz, halvtid };
}

await p.goto('file://' + mapp + '/index.html?robot'); await p.waitForTimeout(800);
ok(await p.isVisible('#valkommen.visas'), 'välkomstskärmen visas första gången');
await p.fill('#vNamn', 'august'); ok((await text('#vLag')) === 'August FC', 'laget blir August FC');
await p.click('#vVidare');
ok(await p.isVisible('#kod.visas'), 'får välja föräldrakod');
await kod('1234'); await kod('1234');
ok(await p.isVisible('#start.visas'), 'startsidan efter koden');
await p.waitForTimeout(700); await p.screenshot({ path: ut + '/r2-start.png', fullPage: false });
ok((await text('#sTidStor')) === '20 min kvar i dag', '20 min kvar från början');
ok((await text('#sOmgang')) === 'OMGÅNG 1 AV 14', 'omgång 1 av 14');
ok((await text('#sTabell')).includes('Manchester United'), 'tabellen visar Manchester United');
ok(await p.isVisible('#sBossKnapp'), 'veckans bossmatch kan spelas');

// Match 1: fel på fråga 4 och 5
await p.click('#sAvspark'); await p.waitForTimeout(600);
ok((await text('#mVi')) === 'AFC', 'resultattavlan visar AFC');
const m1 = await spelaMatch({ felPa: [3, 4], bild: 'r3' });
ok(m1.halvtid, 'halvtidsövningen visades'); ok(m1.quiz === 5, 'matchen hade 5 quizfrågor (' + m1.quiz + ')');
ok(await p.isVisible('#slut.visas'), 'slutsignalen efter 10 frågor');
await p.screenshot({ path: ut + '/r6-slut.png' });
ok((await text('#slRatt')) === '8/10', '8 av 10 rätt räknades');
ok((await text('#slSerie')).includes('omgång 1 av 14'), 'slutskärmen visar tabellplatsen efter omgång 1');
ok(await p.isVisible('#slMarken'), 'nytt märke efter första matchen');
ok(await p.isVisible('#slBonus'), 'en bonusutmaning delas ut');
await p.click('#slHem'); await p.waitForTimeout(500);
ok((await text('#sOmgang')) === 'OMGÅNG 2 AV 14', 'nästa match är omgång 2');
ok(await p.isVisible('#sBonus'), 'startsidan visar bonusutmaningen som väntar');
await p.screenshot({ path: ut + '/r7-start-efter.png' });
await p.evaluate(() => document.getElementById('start').scrollTop = 900); await p.waitForTimeout(300);
await p.screenshot({ path: ut + '/r7b-tabell.png' });

// Bossmatchen: tidspress, en fråga får tiden att ta slut
await p.evaluate(() => document.getElementById('start').scrollTop = 0);
await p.click('#sBossKnapp'); await p.waitForTimeout(600);
ok(await p.evaluate(() => window.__match().boss), 'bossmatchen startar');
ok(await p.isVisible('#mKlocka'), 'klockan syns i bossmatchen');
const bossNivaFore = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('august-fc-v1')).profiler)[0].niva);
await spelaMatch({ vantaUt: 1, bild: 'r8' });
ok((await text('#slRatt')) === '9/10', 'tiden som tog slut räknas som fel (9/10)');
const efterBoss = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('august-fc-v1')).profiler)[0]);
ok(efterBoss.boss && efterBoss.boss.vecka, 'bossmatchen sparades för veckan');
ok(efterBoss.niva === bossNivaFore, 'bossmatchen ändrar inte matte-nivån');
ok(efterBoss.serie.omgang === 1, 'bossmatchen räknas inte som en omgång i serien');
await p.screenshot({ path: ut + '/r9-boss-slut.png' });
await p.click('#slHem'); await p.waitForTimeout(500);
ok(!(await p.isVisible('#sBossKnapp')), 'bossen kan inte spelas igen samma vecka');

// Säsongsslut: låtsas att det är sista omgången och att laget leder
await p.evaluate(() => window.__satt(d => { const q = Object.values(d.profiler)[0]; q.serie.omgang = 13; q.serie.lag.__eget.p = 40; }));
await p.reload(); await p.waitForTimeout(700);
await p.click('#sAvspark'); await p.waitForTimeout(600);
await spelaMatch({});
ok(await p.isVisible('#slSasong'), 'säsongsslutet visas');
ok((await text('#slSasong')).includes('Uppflyttade till Division 3'), 'etta → uppflyttad till Division 3');
await p.screenshot({ path: ut + '/r10-sasong.png' });
await p.click('#slHem'); await p.waitForTimeout(500);
ok((await text('#sSub')).includes('Division 3 · säsong 2'), 'ny säsong i Division 3');
ok((await text('#sOmgang')) === 'OMGÅNG 1 AV 14', 'ny säsong börjar på omgång 1');

// Märkessidan
await p.click('#sAllaMarken'); await p.waitForTimeout(400);
ok((await text('#mkLista')).includes('Uppåt'), 'märkessidan visar märket Uppåt');
await p.screenshot({ path: ut + '/r11-marken.png' });
await p.click('#mkTillbaka'); await p.waitForTimeout(400);

// Tidsgränsen: 17 av 20 minuter spelade
await p.evaluate(() => window.__satt(d => { Object.values(d.profiler)[0].tid.sek = 17 * 60; }));
await p.reload(); await p.waitForTimeout(700);
ok((await text('#sTidStor')) === '3 min kvar i dag', '3 min kvar visas');
await p.click('#sAvspark'); await p.waitForTimeout(500);
ok(await p.isVisible('#tidslut.visas'), 'ingen ny match när tiden inte räcker');
await p.click('#tsHem'); await p.waitForTimeout(300);

// Föräldrar: fel kod, rätt kod, mer tid, bocka av bonus, ny spelare
await p.click('#sForalder'); await kod('9999');
ok((await text('#kodFel')) === 'Fel kod', 'fel kod släpper inte in');
await kod('1234');
ok(await p.isVisible('#foralder.visas'), 'rätt kod öppnar föräldravyn');
await p.click('#fExtra [data-extra="10"]'); await p.waitForTimeout(200);
ok((await text('#fIdag')).includes('av 30 min'), '+10 min ger 30 min i dag');
ok((await text('#fQuiz')).includes('frågor kvar att få'), 'föräldravyn visar quizen per ämne');
const poangFore = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('august-fc-v1')).profiler)[0].serie.lag.__eget.p);
const antalBonus = (await p.$$('#fBonus [data-bonus]')).length;
ok(antalBonus >= 1, 'bonusutmaningar väntar i föräldravyn (' + antalBonus + ')');
await p.click('#fBonus [data-bonus="0"]'); await p.waitForTimeout(300);
const efterBonus = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('august-fc-v1')).profiler)[0]);
ok(efterBonus.serie.lag.__eget.p === poangFore + 1 && efterBonus.stat.bonus === 1, 'avbockad bonus ger +1 poäng och räknas till märket');
await p.screenshot({ path: ut + '/r12-foralder.png' });
await p.click('#fTillbaka'); await p.waitForTimeout(400);
ok((await text('#sTidStor')) === '13 min kvar i dag', 'startsidan visar 13 min efter extratiden');
await p.click('#sForalder'); await kod('1234');
await p.fill('#fNyNamn', 'pappa'); await p.click('#fLaggTill'); await p.waitForTimeout(300);
await p.click('#fMaxtid [data-min="0"]'); await p.waitForTimeout(200);
await p.click('#fTillbaka'); await p.waitForTimeout(500);
ok((await text('#sLag')) === 'Pappa FC', 'ny spelare Pappa FC');
ok((await text('#sTidStor')) === 'Ingen tidsgräns', 'Pappa har ingen tidsgräns');
ok((await text('#sSub')).includes('Division 4 · säsong 1'), 'Pappa har egen serie och börjar i Division 4');
ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'ingen sidledsscroll');
console.log(fel.length ? '\nFEL: ' + JSON.stringify(fel) : '\nInga fel på sidan.');
await b.close();
