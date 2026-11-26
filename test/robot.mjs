// Provkörning av hela appen i en iPhone-webbläsare (Playwright). Kör från en mapp som har playwright installerat, t.ex.:
//   cp test/robot.mjs ../traningsportal/_august_robot.mjs && (cd ../traningsportal && node _august_robot.mjs "$PWD" /tmp/ut; rm _august_robot.mjs)
// Skapar också ikon-180.png från ikon.svg.
import { chromium, devices } from 'playwright';
const [,, mapp, ut] = process.argv;
const b = await chromium.launch();
// Ikonen 180 px
{ const p = await b.newPage({ viewport: { width: 180, height: 180 } });
  await p.goto('file://' + mapp + '/ikon.svg'); await p.screenshot({ path: mapp + '/ikon-180.png' }); await p.close(); }

const ctx = await b.newContext({ ...devices['iPhone 13'] });
const p = await ctx.newPage();
const fel = [];
p.on('pageerror', e => fel.push(e.message));
p.on('console', m => { if (m.type() === 'error') fel.push(m.text()); });
p.on('dialog', d => d.accept());
const ok = (v, t) => { if (!v) { fel.push('MISSLYCKADES: ' + t); console.log('FEL  ' + t); } else console.log('ok   ' + t); };
await p.goto('file://' + mapp + '/index.html?robot'); await p.waitForTimeout(800);
ok(await p.isVisible('#valkommen.visas'), 'välkomstskärmen visas första gången');
await p.screenshot({ path: ut + '/r1-valkommen.png' });
await p.fill('#vNamn', 'august'); ok((await p.textContent('#vLag')) === 'August FC', 'laget blir August FC');
await p.click('#vVidare');
ok(await p.isVisible('#kod.visas'), 'får välja föräldrakod');
for (const k of '1234') await p.click(`#kodPad [data-k="${k}"]`);
await p.waitForTimeout(300);
for (const k of '1234') await p.click(`#kodPad [data-k="${k}"]`);
await p.waitForTimeout(400);
ok(await p.isVisible('#start.visas'), 'startsidan efter koden');
await p.waitForTimeout(700); await p.screenshot({ path: ut + '/r2-start.png' });
ok((await p.textContent('#sTidStor')) === '20 min kvar i dag', '20 min kvar från början');

// Spela en hel match: svara rätt utom fråga 4 och 5 (två fel i rad → ner en nivå)
await p.click('#sAvspark'); await p.waitForTimeout(600);
ok(await p.isVisible('#match.visas'), 'matchen startar');
ok((await p.textContent('#mVi')) === 'AFC', 'resultattavlan visar AFC');
await p.screenshot({ path: ut + '/r3-match.png' });
let halvtid = false, malBild = false, quizBild = false, quizSett = 0;
for (let i = 0; i < 10; i++) {
  if (await p.isVisible('#halvtid.visas')) {
    halvtid = true; await p.screenshot({ path: ut + '/r5-halvtid.png' });
    const sek = (await p.textContent('#htKnapp')).startsWith('Starta');
    await p.click('#htKnapp'); if (sek) { await p.waitForTimeout(16500); await p.click('#htKnapp'); }
    await p.waitForTimeout(300);
  }
  const f = await p.evaluate(() => window.__fraga && window.__fraga());
  const felMedFlit = (i === 3 || i === 4);
  if (f.typ === 'quiz') {
    quizSett++;
    if (!quizBild) { await p.screenshot({ path: ut + '/r3b-quiz.png' }); quizBild = true; }
    const knappar = await p.$$('#mVal button');
    for (const k of knappar) { const txt = await k.textContent(); if ((txt === f.ratt) !== felMedFlit) { await k.click(); break; } }
  } else {
    const ratt = String(f.svar).replace('-', '−');
    const skriv = felMedFlit ? (ratt === '1' ? '2' : '1') : ratt;
    for (const c of skriv) await p.click(c === '−' ? '#mPad [data-n="minus"]' : `#mPad [data-n="${c}"]`);
    await p.click('#mSkjut');
  }
  if (!malBild && i >= 2 && (await p.isVisible('.utrop.mal'))) { await p.waitForTimeout(350); await p.screenshot({ path: ut + '/r4-mal.png' }); malBild = true; }
  await p.waitForTimeout(2200);
}
ok(halvtid, 'halvtidsövningen visades');
ok(quizSett === 5, 'matchen hade 5 quizfrågor (' + quizSett + ')');
ok(await p.isVisible('#slut.visas'), 'slutsignalen efter 10 frågor');
await p.waitForTimeout(600); await p.screenshot({ path: ut + '/r6-slut.png' });
ok((await p.textContent('#slRatt')) === '8/10', '8 av 10 rätt räknades');
const sparat = await p.evaluate(() => JSON.parse(localStorage.getItem('august-fc-v1')));
const pr = Object.values(sparat.profiler)[0];
ok(pr.matcher.length === 1 && pr.matcher[0].ratt === 8, 'matchen sparades i telefonen');
console.log('     nivå efter matchen:', pr.niva, '· miss:', JSON.stringify(pr.miss));

// Tidsgränsen: låtsas att 17 av 20 minuter är spelade → för lite för en match till
await p.evaluate(() => window.__satt(d => { Object.values(d.profiler)[0].tid.sek = 17 * 60; }));
await p.reload(); await p.waitForTimeout(700);
ok((await p.textContent('#sTidStor')) === '3 min kvar i dag', '3 min kvar visas');
await p.click('#sAvspark'); await p.waitForTimeout(500);
ok(await p.isVisible('#tidslut.visas'), 'ingen ny match när tiden inte räcker');
await p.screenshot({ path: ut + '/r7-tidslut.png' });

// Föräldrar: fel kod, rätt kod, mer tid, ny spelare
await p.click('#tsHem'); await p.waitForTimeout(300);
await p.click('#sForalder');
for (const k of '9999') await p.click(`#kodPad [data-k="${k}"]`); await p.waitForTimeout(300);
ok((await p.textContent('#kodFel')) === 'Fel kod', 'fel kod släpper inte in');
for (const k of '1234') await p.click(`#kodPad [data-k="${k}"]`); await p.waitForTimeout(300);
ok(await p.isVisible('#foralder.visas'), 'rätt kod öppnar föräldravyn');
await p.click('#fExtra [data-extra="10"]'); await p.waitForTimeout(200);
ok((await p.textContent('#fIdag')).includes('av 30 min'), '+10 min ger 30 min i dag');
ok((await p.textContent('#fQuiz')).includes('frågor kvar att få'), 'föräldravyn visar quizen per ämne');
console.log('     quiz i föräldravyn:', (await p.textContent('#fQuiz')).replace(/\s+/g, ' ').slice(0, 170));
await p.screenshot({ path: ut + '/r8-foralder.png', fullPage: false });
await p.click('#fTillbaka'); await p.waitForTimeout(400);
ok((await p.textContent('#sTidStor')) === '13 min kvar i dag', 'startsidan visar 13 min efter extratiden');
await p.click('#sForalder'); for (const k of '1234') await p.click(`#kodPad [data-k="${k}"]`); await p.waitForTimeout(300);
await p.fill('#fNyNamn', 'pappa'); await p.click('#fLaggTill'); await p.waitForTimeout(300);
await p.click('#fMaxtid [data-min="0"]'); await p.waitForTimeout(200);
await p.click('#fTillbaka'); await p.waitForTimeout(500);
ok((await p.textContent('#sLag')) === 'Pappa FC', 'ny spelare Pappa FC');
ok((await p.textContent('#sTidStor')) === 'Ingen tidsgräns', 'Pappa har ingen tidsgräns');
ok((await p.textContent('#sSub')).includes('nivå 1'), 'Pappa börjar på nivå 1, egen nivå');
await p.screenshot({ path: ut + '/r9-pappa.png' });
const bredd = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
ok(bredd, 'ingen sidledsscroll');
console.log(fel.length ? '\nFEL: ' + JSON.stringify(fel) : '\nInga fel på sidan.');
await b.close();
