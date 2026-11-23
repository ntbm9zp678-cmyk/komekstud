// РК маусымына арналған карусель посттарды PNG-ге айналдырады.
// Іске қосу: node posts/rk/build.js  → posts/rk/<карусель>/<n>.png (1080×1350)
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const carousels = require('./content');

const W = 1080, H = 1350;
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

const css = `
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: ${W}px; height: ${H}px; }
body { font-family: "Manrope", sans-serif; background: #0f0d2e; color: #fff; overflow: hidden; }
.slide { position: relative; width: ${W}px; height: ${H}px; padding: 64px 72px 56px; display: flex; flex-direction: column;
  background:
    radial-gradient(700px 520px at 0% 0%, rgba(124,58,237,.55), transparent 60%),
    radial-gradient(700px 600px at 100% 100%, rgba(6,182,212,.38), transparent 60%),
    linear-gradient(160deg, #1b1650 0%, #0f0d2e 100%); }
.slide.alt { background:
    radial-gradient(760px 560px at 100% 0%, rgba(6,182,212,.42), transparent 60%),
    radial-gradient(700px 600px at 0% 100%, rgba(124,58,237,.5), transparent 60%),
    linear-gradient(200deg, #1b1650 0%, #0f0d2e 100%); }
.top { display: flex; justify-content: space-between; align-items: center; }
.logo { display: flex; align-items: center; gap: 14px; font-size: 32px; font-weight: 800; letter-spacing: -.02em; }
.logo__mark { width: 56px; height: 56px; border-radius: 16px; display: grid; place-items: center; font-size: 30px;
  background: linear-gradient(135deg, #4f46e5, #7c3aed 50%, #06b6d4); box-shadow: 0 10px 30px -8px rgba(124,58,237,.8); }
.logo b { color: #67e8f9; }
.page { font-size: 22px; font-weight: 800; padding: 10px 20px; border-radius: 999px; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.18); }
.body { flex: 1; display: flex; flex-direction: column; justify-content: center; padding-bottom: 20px; min-height: 0; }
.body.center { justify-content: center; }
.foot { display: flex; justify-content: space-between; align-items: center; margin-top: 28px; }
.dots { display: flex; gap: 10px; }
.dots i { width: 12px; height: 12px; border-radius: 999px; background: rgba(255,255,255,.25); }
.dots i.on { width: 40px; background: linear-gradient(90deg, #a78bfa, #67e8f9); }
.swipe { font-size: 24px; font-weight: 800; color: #c7d2fe; display: flex; align-items: center; gap: 10px; }
.swipe span { display: inline-grid; place-items: center; width: 46px; height: 46px; border-radius: 50%; background: rgba(255,255,255,.12); font-size: 26px; }
.handle { font-size: 24px; font-weight: 700; color: #a5b4fc; }

.tag { align-self: flex-start; font-size: 24px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; padding: 12px 22px; border-radius: 999px;
  color: #fde68a; background: rgba(250,204,21,.12); border: 1.5px solid rgba(250,204,21,.45); }
.grad { background: linear-gradient(90deg, #a78bfa, #67e8f9); -webkit-background-clip: text; background-clip: text; color: transparent; }
h1 { margin-top: 34px; font-size: 100px; line-height: 1.02; font-weight: 800; letter-spacing: -.04em; }
.sub { margin-top: 28px; font-size: 34px; line-height: 1.35; color: #c7d2fe; font-weight: 600; max-width: 860px; }
.hero-emoji { position: absolute; right: 60px; bottom: 150px; font-size: 230px; line-height: 1; filter: drop-shadow(0 30px 50px rgba(0,0,0,.45)); transform: rotate(-8deg); }

.kicker { font-size: 28px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: #67e8f9; }
h2 { margin-top: 16px; font-size: 80px; line-height: 1.05; font-weight: 800; letter-spacing: -.035em; }
.items { margin-top: 48px; display: flex; flex-direction: column; gap: 26px; }
.card { display: flex; gap: 32px; align-items: flex-start; padding: 40px 38px; border-radius: 32px;
  background: rgba(255,255,255,.065); border: 1px solid rgba(255,255,255,.14); box-shadow: 0 24px 50px -24px rgba(0,0,0,.6); }
.ico { flex: none; width: 108px; height: 108px; border-radius: 28px; display: grid; place-items: center; font-size: 56px;
  background: linear-gradient(135deg, rgba(79,70,229,.45), rgba(6,182,212,.3)); border: 1px solid rgba(255,255,255,.18); }
.num { flex: none; width: 104px; height: 104px; border-radius: 28px; display: grid; place-items: center; font-size: 52px; font-weight: 800;
  background: linear-gradient(135deg, #4f46e5, #7c3aed 55%, #0891b2); }
.card.bad .num { background: linear-gradient(135deg, #dc2626, #be185d); }
.ct { font-size: 43px; font-weight: 800; line-height: 1.2; letter-spacing: -.01em; }
.cd { margin-top: 10px; font-size: 31px; line-height: 1.4; color: #cbd5e1; font-weight: 500; }
.fix { margin-top: 18px; display: inline-flex; gap: 10px; align-items: center; font-size: 28px; font-weight: 700; color: #a7f3d0;
  padding: 10px 20px; border-radius: 999px; background: rgba(16,185,129,.16); border: 1px solid rgba(52,211,153,.4); }
.fix svg { width: 20px; height: 20px; }

.qa { margin-top: 40px; display: flex; flex-direction: column; gap: 26px; }
.q { display: flex; gap: 20px; align-items: center; font-size: 42px; font-weight: 800; }
.q b { flex: none; width: 66px; height: 66px; border-radius: 50%; display: grid; place-items: center; font-size: 32px; background: linear-gradient(135deg, #7c3aed, #06b6d4); }
.a { margin-top: 18px; padding-left: 86px; font-size: 33px; line-height: 1.45; color: #dbeafe; font-weight: 500; }
.a strong { color: #67e8f9; }

.table { margin-top: 40px; border-radius: 30px; overflow: hidden; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.14); }
.tr { display: grid; grid-template-columns: 1fr 230px 230px; align-items: stretch; }
.tr.two { grid-template-columns: 1fr 330px; }
.tr + .tr { border-top: 1px solid rgba(255,255,255,.09); }
.th > div { padding: 26px 0; font-size: 23px; font-weight: 800; text-transform: uppercase; letter-spacing: .07em; text-align: center; color: #a5b4fc; background: rgba(255,255,255,.05); }
.th > div:first-child { text-align: left; padding-left: 32px; }
.th .hl { color: #6ee7b7; background: rgba(16,185,129,.14); }
.td-name { padding: 36px 0 36px 32px; display: flex; align-items: center; gap: 20px; font-size: 39px; font-weight: 800; }
.td-name em { font-style: normal; font-size: 46px; }
.td-name small { display: block; font-size: 25px; font-weight: 600; color: #94a3b8; margin-top: 2px; }
.td { display: grid; place-items: center; text-align: center; font-size: 39px; font-weight: 800; }
.td small { display: block; font-size: 20px; color: #94a3b8; font-weight: 600; }
.td.hl { background: rgba(16,185,129,.08); color: #a7f3d0; }
.note { margin-top: 30px; font-size: 29px; color: #c7d2fe; font-weight: 600; line-height: 1.4; }

.stat { margin-top: 40px; display: flex; align-items: center; gap: 34px; padding: 34px 38px; border-radius: 30px;
  background: linear-gradient(135deg, rgba(16,185,129,.22), rgba(6,182,212,.18)); border: 1.5px solid rgba(52,211,153,.45); }
.stat .big { white-space: nowrap; font-size: 104px; font-weight: 800; letter-spacing: -.04em; line-height: 1; color: #6ee7b7; }
.stat .lbl { font-size: 34px; font-weight: 700; line-height: 1.35; }

.duo { margin-top: 40px; display: flex; flex-direction: column; gap: 26px; }
.meme { display: flex; gap: 34px; align-items: center; padding: 48px 40px; border-radius: 30px; background: rgba(255,255,255,.065); border: 1px solid rgba(255,255,255,.14); }
.meme .e { flex: none; font-size: 140px; line-height: 1; }
.meme .st { font-size: 28px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: #67e8f9; }
.meme .say { margin-top: 12px; font-size: 48px; font-weight: 800; line-height: 1.25; }
.solo { align-items: center; text-align: center; }
.solo .e { font-size: 250px; line-height: 1; filter: drop-shadow(0 30px 50px rgba(0,0,0,.45)); }
.solo .st { margin-top: 34px; font-size: 28px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: #6ee7b7; }
.solo .say { margin-top: 18px; font-size: 64px; font-weight: 800; line-height: 1.15; letter-spacing: -.03em; }

.steps { margin-top: 44px; display: flex; flex-direction: column; gap: 0; }
.step { display: flex; gap: 32px; align-items: flex-start; position: relative; padding-bottom: 44px; }
.step:not(:last-child)::before { content: ""; position: absolute; left: 51px; top: 110px; bottom: 6px; width: 3px; background: linear-gradient(#7c3aed, rgba(6,182,212,.2)); }
.step .num { width: 104px; height: 104px; border-radius: 50%; }

.chips { margin-top: 36px; display: flex; flex-wrap: wrap; gap: 14px; }
.chip { font-size: 27px; font-weight: 700; padding: 13px 24px; border-radius: 999px; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.2); }
.cta-box { margin-top: 48px; padding: 40px; border-radius: 34px; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 55%, #0891b2 100%);
  box-shadow: 0 30px 60px -20px rgba(124,58,237,.75); }
.cta-box .l1 { font-size: 26px; font-weight: 700; opacity: .9; }
.cta-box .l2 { margin-top: 8px; font-size: 54px; font-weight: 800; letter-spacing: -.02em; }
.cta-box .l3 { margin-top: 18px; display: flex; gap: 30px; font-size: 28px; font-weight: 700; }
.dm { margin-top: 30px; font-size: 30px; font-weight: 700; color: #fde68a; }
`;

const esc = s => s; // мәтін өзіміздікі — HTML рұқсат етілген (<br>, <span class="grad">)

function frame(c, s, i, n, inner, center) {
  const dots = Array.from({ length: n }, (_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
  const last = i === n - 1;
  return `<!doctype html><html lang="kk"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&display=swap" rel="stylesheet">
<style>${css}</style></head><body>
<div class="slide ${i % 2 ? 'alt' : ''}">
  <div class="top"><div class="logo"><span class="logo__mark">K</span><span>Komek<b>Stud</b></span></div><div class="page">${i + 1}/${n}</div></div>
  <div class="body ${center ? 'center' : ''}">${inner}</div>
  <div class="foot"><div class="dots">${dots}</div>${last ? '<div class="handle">@komekstud.kz</div>' : '<div class="swipe">Сырғыт <span>→</span></div>'}</div>
</div></body></html>`;
}

const head = s => `${s.kicker ? `<div class="kicker">${s.kicker}</div>` : ''}<h2>${esc(s.title)}</h2>`;

const render = {
  cover: s => [`<div class="tag">${s.tag}</div><h1>${s.title}</h1><p class="sub">${s.sub}</p>${s.emoji ? `<div class="hero-emoji">${s.emoji}</div>` : ''}`, true],
  list: s => [head(s) + `<div class="items">${s.items.map(it => `
    <div class="card ${s.bad ? 'bad' : ''}">${it.n ? `<div class="num">${it.n}</div>` : `<div class="ico">${it.i}</div>`}
      <div><div class="ct">${it.t}</div>${it.d ? `<div class="cd">${it.d}</div>` : ''}${it.fix ? `<div class="fix">${CHECK}${it.fix}</div>` : ''}</div></div>`).join('')}</div>`
    + (s.stat ? `<div class="stat"><div class="big">${s.stat.big}</div><div class="lbl">${s.stat.lbl}</div></div>` : ''), false],
  qa: s => [head(s) + `<div class="qa">${s.items.map(it => `<div class="card" style="display:block"><div class="q"><b>?</b>${it.q}</div><div class="a">${it.a}</div></div>`).join('')}</div>`, false],
  price: s => [head(s) + `<div class="table">
    <div class="tr th ${s.two ? 'two' : ''}"><div>${s.cols[0]}</div>${s.cols.slice(1).map((c, k) => `<div class="${k === 0 && !s.two ? 'hl' : ''}">${c}</div>`).join('')}</div>
    ${s.rows.map(r => `<div class="tr ${s.two ? 'two' : ''}"><div class="td-name"><em>${r.i}</em><div>${r.t}${r.u ? `<small>${r.u}</small>` : ''}</div></div>
      ${r.v.map((v, k) => `<div class="td ${k === 0 && !s.two ? 'hl' : ''}"><div>${v}</div></div>`).join('')}</div>`).join('')}
  </div>${s.note ? `<p class="note">${s.note}</p>` : ''}`, false],
  memes: s => [head(s) + `<div class="duo">${s.items.map(m => `<div class="meme"><div class="e">${m.e}</div><div><div class="st">${m.st}</div><div class="say">${m.say}</div></div></div>`).join('')}</div>`, false],
  solo: s => [`<div class="solo" style="display:flex;flex-direction:column"><div class="e">${s.e}</div><div class="st">${s.st}</div><div class="say">${s.say}</div></div>`, true],
  steps: s => [head(s) + `<div class="steps">${s.items.map((it, k) => `<div class="step"><div class="num">${k + 1}</div><div><div class="ct">${it.t}</div>${it.d ? `<div class="cd">${it.d}</div>` : ''}</div></div>`).join('')}</div>`
    + (s.note ? `<p class="note">${s.note}</p>` : ''), false],
  cta: s => [`<div class="tag">${s.tag || 'Тапсырыс беру'}</div><h1 style="font-size:84px">${s.title}</h1>
    ${s.chips ? `<div class="chips">${s.chips.map(c => `<span class="chip">${c}</span>`).join('')}</div>` : ''}
    <div class="cta-box"><div class="l1">WhatsApp-қа жазыңыз</div><div class="l2">8 700 233 95 20</div><div class="l3"><span>📸 @komekstud.kz</span><span>🌐 Қазақ · Орыс · Ағылшын</span></div></div>
    <div class="dm">${s.dm || '💬 Директке «РК» деп жазыңыз — бағасын бірден айтамыз'}</div>`, true],
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const only = process.argv[2];
  for (const c of carousels) {
    if (only && c.id !== only) continue;
    const dir = path.join(__dirname, c.id);
    fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; i < c.slides.length; i++) {
      const s = c.slides[i];
      const [inner, center] = render[s.type](s);
      await page.setContent(frame(c, s, i, c.slides.length, inner, center), { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(() => { const b = document.querySelector('.body'); return b.scrollHeight > b.clientHeight + 1; });
      if (overflow) console.warn(`⚠ ${c.id}/${i + 1}: мазмұн сыймай тұр`);
      await page.screenshot({ path: path.join(dir, `${i + 1}.png`) });
    }
    console.log(`✓ ${c.id} (${c.slides.length} слайд)`);
  }
  await browser.close();
})();
