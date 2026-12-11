'use strict';
// Post autopilot: keeps the next 7 days of posts scheduled for the NNIT client, 3 per day (09:00, 13:00, 18:00 Berlin time).
// No AI and no cost: texts come from a fixed bank written only from facts about the real apps. Never repeats a text recently used.
// The existing scheduler (runScheduler) publishes them. Switch off with SOCIAL_AUTOPILOT=0.
const SITE = process.env.SOCIAL_AUTOPILOT_SITE || 'https://nnit-enterprise-web-production.up.railway.app';
const TZ = 'Europe/Berlin';
const SLOTS = [{ h: 9, platforms: ['facebook', 'linkedin'] }, { h: 13, platforms: ['facebook', 'linkedin', 'instagram'], paid: true }, { h: 18, platforms: ['facebook'] }];
const CF = '/nnit-chromaforce/index.html', DI = '/nnit-district/index.html', ML = '/nnit-mobility-lab/index.html', HOME = '/promo/index.html', FIT = '/nnit-fitness/index.html', HEA = '/nnit-health/index.html';
const T = (text, path, tags) => ({ text, path, tags });
const BANK = [
  T('NNIT Chromaforce is a 3D action game that runs right in your browser. Nine districts, partners fighting beside you, and ranks from Rookie to Legendary. Free to play.', CF, '#browsergame #freetoplay #action'),
  T('Climb the ranks in NNIT Chromaforce: every rank unlocks new powers like Dragon Surge, Aegis Shield and Chrono Slow. Which one will you pick first?', CF, '#chromaforce #gaming #browsergame'),
  T('Weapon camos in NNIT Chromaforce are earned, not bought: kills and headshots unlock them. Play free in your browser, no download.', CF, '#chromaforce #fps #freetoplay'),
  T('New day, new daily challenge in NNIT Chromaforce. Nine districts are waiting. Free, in your browser.', CF, '#dailychallenge #browsergame #gaming'),
  T('You never fight alone in NNIT Chromaforce: partners fight alongside you across nine districts. Try it free.', CF, '#coop #chromaforce #freetoplay'),
  T('From Rookie to Legendary: how far can you get in NNIT Chromaforce? Free 3D action, nothing to install.', CF, '#gaming #browsergame #challenge'),
  T('NNIT District is a squad shooter in your browser. Pick Engineer, Scout, Medic or Sentinel and deploy with four squadmates against five rival bots. Free to play.', DI, '#squadshooter #browsergame #freetoplay'),
  T('Engineer, Scout, Medic or Sentinel? In NNIT District your class changes how your squad plays. Quick match or full match, free in your browser.', DI, '#nnitdistrict #gaming #teamplay'),
  T('Short on time? NNIT District has a quick match mode. Five minutes, four squadmates, five rival bots. Free.', DI, '#quickmatch #browsergame #shooter'),
  T('Squad tactics beat solo aim: in NNIT District a Medic keeps the team alive and a Scout finds the way. Play free, no download.', DI, '#squadshooter #tactics #freetoplay'),
  T('NNIT Mobility Lab: design a four-legged hydrogen rider or a free-flying camera robot, simulate it and export a spec sheet. Figures are simulation estimates. Free to try.', ML, '#robotics #engineering #simulation'),
  T('Curious how a walking robot or a camera drone comes together? Build one in NNIT Mobility Lab and export your own spec sheet. Simulation estimates only.', ML, '#robot #design #stem'),
  T('Engineering students and tinkerers: NNIT Mobility Lab lets you design, simulate and export a robot concept in your browser. Free.', ML, '#engineering #stem #robotics'),
  T('One founder in Minden, Germany, building free browser games, AI tools and apps: NNIT Enterprise. Come and play what we have made so far.', HOME, '#indiedev #madeingermany #buildinpublic'),
  T('We build in the open at NNIT Enterprise: games, labs and AI tools made by one founder. Everything you can play today is free.', HOME, '#buildinpublic #indiedev #freetoplay'),
  T('Self-taught, one-founder, product first. NNIT Enterprise keeps shipping free games and tools you can try right in your browser.', HOME, '#selftaught #indiedev #nnit'),
  T('No downloads, no sign-up walls for the games: NNIT Chromaforce, NNIT District and NNIT Mobility Lab all run in your browser.', HOME, '#browsergames #freetoplay #nnit'),
  T('Three things you can try free today at NNIT Enterprise: a 3D action game, a squad shooter and a robot design lab.', HOME, '#freetoplay #gaming #robotics'),
  T('What does it take to build a real software platform? NNIT Academy now has a course, How NNIT Enterprise Is Built, with labs and quizzes, in 13 languages.', HOME, '#learntocode #softwareengineering #academy'),
  T('Learn by reading a real system: the NNIT Academy engineering course walks through modules, security, safe releases and keeping automation agents under control.', HOME, '#softwareengineering #learning #nodejs'),
  T('Secrets belong on the server, never in the browser. That is one lesson from the NNIT Academy engineering course, available in 13 languages.', HOME, '#cybersecurity #webdev #learning'),
  T('Automation needs limits: caps per day, no repeats, and a human for anything that needs a login or a decision. A lesson from building NNIT Enterprise.', HOME, '#automation #ai #buildinpublic'),
  T('Two more NNIT games are in the workshop: The Lantern Knight and the NNIT Office Suite for Android. Not released yet. Follow along.', HOME, '#comingsoon #indiegame #android'),
  T('The Lantern Knight: three nights, one lantern, one boss. Made in NNIT Game Studio and still in preparation.', HOME, '#indiegame #comingsoon #pixelart'),
  T('NNIT Office Suite for Android (AI writer, translator, PDF tools, OCR, QR codes) is in testing and not released yet. We will tell you when it is.', HOME, '#android #productivity #comingsoon'),
  T('Good games for a short break: NNIT Chromaforce for action, NNIT District for team shooting. Both free in your browser.', HOME, '#gaming #freetoplay #browsergames'),
  T('Playing on a laptop, phone or tablet? The NNIT games open in a normal browser. Free to play, nothing to install.', HOME, '#browsergames #crossplatform #freetoplay'),
  T('Which would you play first: NNIT Chromaforce (3D action) or NNIT District (squad shooter)? Tell us in the comments.', HOME, '#gaming #poll #freetoplay'),
  T('Mobility Lab question of the day: four legs or free-flying? Pick a robot concept and simulate it in your browser.', ML, '#robotics #stem #engineering'),
  T('NNIT Chromaforce tip: use partners and powers together. Chrono Slow gives your squad time to reposition. Free to play.', CF, '#chromaforce #gamingtips #browsergame'),
  T('NNIT District tip: let the Sentinel hold the line while the Scout flanks. Free squad shooter in your browser.', DI, '#nnitdistrict #gamingtips #squadshooter'),
  T('NNIT Enterprise ist ein Ein-Personen-Unternehmen aus Minden. Wir bauen kostenlose Browser-Spiele, KI-Werkzeuge und Apps. Probier sie aus.', HOME, '#minden #madeingermany #browsergames'),
  T('NNIT Chromaforce: 3D-Action im Browser mit neun Bezirken, Partnern an deiner Seite und Rängen von Rookie bis Legendary. Kostenlos spielen.', CF, '#browsergame #kostenlos #action'),
  T('NNIT District: Squad-Shooter im Browser. Wähle Engineer, Scout, Medic oder Sentinel und tritt mit vier Mitspielern gegen fünf Rivalen-Bots an. Kostenlos.', DI, '#shooter #browsergame #kostenlos'),
  T('NNIT Mobility Lab: Entwirf einen vierbeinigen Wasserstoff-Läufer oder einen fliegenden Kamera-Roboter und simuliere ihn. Werte sind Simulationsschätzungen.', ML, '#robotik #technik #simulation'),
  T('Aus Minden für alle: kostenlose Browser-Spiele und Werkzeuge von NNIT Enterprise. Schau vorbei und spiel mit.', HOME, '#indiegame #minden #kostenlos'),
  T('NNIT Fitness Tracker: log your runs, walks, rides and workouts, set a weekly goal and watch your streak. Free, and your data stays in your browser.', FIT, '#fitness #workoutlog #nodownload'),
  T('The common public guideline for adults is about 150 minutes of moderate activity a week. Set your own goal and track it in NNIT Fitness Tracker. General fitness log, not medical advice.', FIT, '#fitness #weeklygoal #healthyhabits'),
  T('NNIT Health Companion: one daily log for water, sleep, steps, mood and weight, plus a BMI calculator. Your data stays in your browser. Not medical advice.', HEA, '#wellness #habits #nodownload'),
  T('Small daily habits add up. Log water, sleep and steps in NNIT Health Companion, free in your browser. A personal wellness log, not medical advice.', HEA, '#wellness #dailyhabits #selfcare'),
];
/* social-photos-v1 */
const IMG = { lantern: '/promo/img/lantern-knight-square.png', office: '/promo/img/office-suite-square.png', [CF]: '/promo/img/chromaforce-square.png', [DI]: '/promo/img/district-square.png', [ML]: '/promo/img/mobility-lab-square.png', [HOME]: '/promo/img/nnit-home-og.jpg', [FIT]: '/promo/img/fitness-square.png', [HEA]: '/promo/img/health-square.png' };
const imageOf = (b) => SITE + (/Lantern Knight/.test(b.text) ? IMG.lantern : /Office Suite/.test(b.text) ? IMG.office : (IMG[b.path] || IMG[HOME]));
const mediaOf = (b) => JSON.stringify([{ type: 'image', url: imageOf(b) }]);
const PAID = [
  T('NNIT Enterprise plans start at EUR 9.99 per month: VPN access, 10 GB storage and basic antivirus in one account. Pay securely with Stripe.', '/', '#vpn #antivirus #cloudstorage'),
  T('Pro plan, EUR 29.99 per month: unlimited VPN, 100 GB storage, premium antivirus and one free course.', '/', '#vpn #cybersecurity #learning'),
  T('Enterprise plan, EUR 99.99 per month: everything unlimited, all courses free, AI automation and priority support.', '/', '#ai #automation #business'),
  T('One account for VPN, antivirus, cloud storage and courses. Choose your NNIT Enterprise plan, from EUR 9.99 per month.', '/', '#nnit #vpn #cloudstorage'),
  T('Subscribe to NNIT Enterprise and keep VPN, storage and antivirus in one place. Plans from EUR 9.99 per month.', '/', '#nnit #security #subscription'),
  T('NNIT Enterprise Tarife ab 9,99 EUR pro Monat: VPN-Zugang, 10 GB Speicher und Basis-Antivirus. Sicher bezahlen mit Stripe.', '/', '#vpn #antivirus #minden'),
  T('Need a VPN, antivirus and cloud storage without juggling three subscriptions? NNIT Enterprise Basic is EUR 9.99 per month.', '/', '#vpn #privacy #cloud'),
  T('Pick the plan that fits: Basic EUR 9.99, Pro EUR 29.99 or Enterprise EUR 99.99 per month. Payments run through Stripe.', '/', '#nnit #plans #subscription'),
  T('Learning to code or protect your network? The NNIT Enterprise Pro plan includes premium antivirus, 100 GB storage and one free course.', '/', '#learntocode #cybersecurity #vpn'),
  T('NNIT Enterprise: von einem Gründer aus Minden gebaut. Tarife ab 9,99 EUR pro Monat, Zahlung sicher über Stripe.', '/', '#minden #madeingermany #vpn'),
];
const bodyOf = (b) => `${b.text}\n\n${SITE}${b.path}\n\n${b.tags}`;

// Berlin wall-clock hour -> UTC Date (handles summer/winter time)
function berlinToUtc(y, m, d, h) {
  const off = (ms) => { const p = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(ms)).reduce((a, x) => (a[x.type] = x.value, a), {}); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - ms; };
  let guess = Date.UTC(y, m - 1, d, h, 0); guess -= off(guess); guess = Date.UTC(y, m - 1, d, h, 0) - off(guess);
  return new Date(guess);
}

// Berlin wall-clock hour of a date (used to find the 13:00 slot posts)
function berlinHour(d) { return +new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hourCycle: 'h23', hour: 'numeric' }).format(d); }
// Which already-scheduled posts must also go to Instagram: the 13:00 Berlin slot, with a picture, Facebook+LinkedIn but not Instagram yet.
function instagramUpgrades(rows) {
  const out = [];
  for (const r of rows || []) {
    let pl = r.platforms; try { pl = typeof pl === 'string' ? JSON.parse(pl) : pl; } catch (e) { pl = null; }
    if (!Array.isArray(pl) || !pl.includes('linkedin') || pl.includes('instagram')) continue;
    let m = r.media; try { m = typeof m === 'string' ? JSON.parse(m || '[]') : (m || []); } catch (e) { m = []; }
    if (!Array.isArray(m) || !m.some((x) => x && x.type === 'image' && /^https:\/\//.test(x.url || ''))) continue;
    const t = new Date(r.scheduled_time); if (isNaN(t) || berlinHour(t) !== 13) continue;
    out.push({ id: r.id, platforms: pl.concat('instagram') });
  }
  return out;
}

function slotsFor(now = new Date(), days = 7) {
  const out = [];
  for (let i = 0; i <= days; i++) {
    const day = new Date(now.getTime() + i * 864e5);
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(day).split('-').map(Number);
    for (const s of SLOTS) { const at = berlinToUtc(p[0], p[1], p[2], s.h); if (at.getTime() > now.getTime() + 10 * 6e4 && at.getTime() <= now.getTime() + days * 864e5) out.push({ at, platforms: s.platforms, paid: !!s.paid }); }
  }
  return out;
}

async function findClient(pool) {
  if (process.env.SOCIAL_AUTOPILOT_CLIENT_ID) return process.env.SOCIAL_AUTOPILOT_CLIENT_ID;
  // the client that already carries the most posts is the real one
  const busy = await pool.query(`SELECT client_id AS id, COUNT(*) AS n FROM posts WHERE created_at > NOW() - INTERVAL '30 days' AND client_id::text IN (SELECT id::text FROM clients WHERE name ILIKE '%nnit%') GROUP BY client_id ORDER BY COUNT(*) DESC, client_id ASC LIMIT 1`);
  if (busy.rows[0]) return busy.rows[0].id;
  for (const like of ['%nnit cloud%', '%nnit enterprise%', '%nnit%']) {
    const r = await pool.query('SELECT id FROM clients WHERE name ILIKE $1 ORDER BY id ASC LIMIT 1', [like]);
    if (r.rows[0]) return r.rows[0].id;
  }
  return null;
}

// Fills every empty slot in the next 7 days. Safe to run any number of times.
async function ensure(pool, opts = {}) {
  const now = opts.now || new Date();
  const clientId = await findClient(pool);
  if (clientId == null) return { added: 0, reason: 'no client found' };
  // publishing is per platform, not per client: remove any of our own still-unsent posts that sit on another client
  await pool.query(`DELETE FROM posts WHERE status = 'scheduled' AND client_id::text <> $1::text AND content = ANY($2::text[])`, [String(clientId), BANK.map(bodyOf)]);
  const ex = await pool.query(`SELECT content, scheduled_time FROM posts WHERE scheduled_time > $1`, [new Date(now.getTime() - 14 * 864e5).toISOString()]);
  const rows = ex.rows.map((r) => ({ content: String(r.content || ''), t: new Date(r.scheduled_time).getTime() }));
  const lastUse = new Map(); for (const r of rows) for (let i = 0; i < BANK.length; i++) if (r.content.startsWith(BANK[i].text)) lastUse.set(i, Math.max(lastUse.get(i) || 0, r.t));
  // pictures for posts that are already scheduled without one
  for (const b of BANK) { try { await pool.query(`UPDATE posts SET media = $1 WHERE status = 'scheduled' AND COALESCE(media::text, '') IN ('', '[]') AND content = $2`, [mediaOf(b), bodyOf(b)]); } catch (e) { console.error('[Autopilot] picture update:', e.message); } }
  /* social-photos-v3 */
  try {
    const bare = await pool.query(`SELECT id, content FROM posts WHERE status = 'scheduled' AND scheduled_time IS NOT NULL AND COALESCE(media::text, '') IN ('', '[]')`);
    for (const r of bare.rows || []) { const t = String(r.content || ''); const p = /Fitness Tracker/i.test(t) ? FIT : /Health Companion/i.test(t) ? HEA : /Chromaforce/i.test(t) ? CF : /NNIT District/i.test(t) ? DI : /Mobility Lab/i.test(t) ? ML : /Lantern Knight/i.test(t) ? 'lantern' : /Office Suite/i.test(t) ? 'office' : HOME; await pool.query('UPDATE posts SET media = $1 WHERE id = $2', [JSON.stringify([{ type: 'image', url: SITE + IMG[p] }]), r.id]); }
  } catch (e) { console.error('[Autopilot] picture update by text:', e.message); }
  /* instagram-upgrade-v1: posts made before Instagram joined the 13:00 slot get it too (safe to run twice) */
  try {
    const up = await pool.query(`SELECT id, platforms, media, scheduled_time FROM posts WHERE status = 'scheduled' AND scheduled_time > $1`, [now.toISOString()]);
    for (const u of instagramUpgrades(up.rows)) await pool.query('UPDATE posts SET platforms = $1 WHERE id = $2', [JSON.stringify(u.platforms), u.id]);
  } catch (e) { console.error('[Autopilot] instagram upgrade:', e.message); }
  /* paid-now-v1: unsent 13:00 posts already in the queue become paid-plan posts (safe to run twice) */
  try {
    const q = await pool.query(`SELECT id, content, scheduled_time FROM posts WHERE status = 'scheduled' AND scheduled_time > $1 ORDER BY scheduled_time`, [now.toISOString()]);
    let n = 0;
    for (const r of q.rows || []) {
      const t = new Date(r.scheduled_time); if (isNaN(t) || berlinHour(t) !== 13) continue;
      const c = String(r.content || ''); if (PAID.some((p) => c.startsWith(p.text))) continue;
      if (!BANK.some((b) => c.startsWith(b.text))) continue;
      const item = PAID[(Math.floor(t.getTime() / 864e5)) % PAID.length];
      await pool.query(`UPDATE posts SET content = $1, media = $2 WHERE id = $3 AND status = 'scheduled'`, [bodyOf(item), mediaOf(item), r.id]); n++;
    }
    if (n) console.log(`[Autopilot] ${n} queued 13:00 post(s) now offer the paid plans`);
  } catch (e) { console.error('[Autopilot] paid-now:', e.message); }
  let added = 0;
  for (const slot of slotsFor(now, 7)) {
    const tt = slot.at.getTime();
    if (rows.some((r) => Math.abs(r.t - tt) < 90 * 6e4)) continue;
    let pick = -1, best = Infinity;
    for (let k = 0; k < BANK.length; k++) {
      const i = (Math.floor(tt / 864e5) * 3 + Math.round(slot.at.getUTCHours()) + k * 7) % BANK.length;
      const u = lastUse.get(i) || 0; if (u < best) { best = u; pick = i; if (u === 0) break; }
    }
    // the day's other posts must differ in app: avoid two posts of the same path on one day
    const sameDay = rows.filter((r) => Math.abs(r.t - tt) < 20 * 36e5);
    if (best !== 0 || sameDay.some((r) => r.content.includes(SITE + BANK[pick].path))) {
      for (let i = 0; i < BANK.length; i++) { if ((lastUse.get(i) || 0) === 0 && !sameDay.some((r) => r.content.includes(SITE + BANK[i].path))) { pick = i; best = 0; break; } }
    }
    let item = BANK[pick];
    let paidPick = -1;
    if (slot.paid) {
      let pb = Infinity;
      for (let i = 0; i < PAID.length; i++) { let u = 0; for (const r of rows) if (r.content.startsWith(PAID[i].text)) u = Math.max(u, r.t); if (u < pb) { pb = u; paidPick = i; } }
      item = PAID[paidPick];
    }
    const content = bodyOf(item);
    await pool.query(`INSERT INTO posts (client_id, content, platforms, scheduled_time, media, hashtags, status, created_at) VALUES ($1, $2, $3, $4, $5, $6, 'scheduled', NOW())`, [String(clientId), content, JSON.stringify(slot.platforms), slot.at.toISOString(), mediaOf(item), '[]']);
    rows.push({ content, t: tt, paid: !!slot.paid }); if (!slot.paid) lastUse.set(pick, tt); added++;
  }
  return { added, clientId };
}

let started = false;
function start(pool) {
  if (started || process.env.SOCIAL_AUTOPILOT === '0') return false; started = true;
  let busy = false;
  const tick = async () => { if (busy) return; busy = true; try { const r = await ensure(pool); if (r.added) console.log(`[Autopilot] scheduled ${r.added} post(s)`); } catch (e) { console.error('[Autopilot]', e.message); } finally { busy = false; } };
  setTimeout(tick, 30 * 1000); const t = setInterval(tick, 3 * 3600 * 1000); if (t.unref) t.unref();
  console.log('[Autopilot] Started - keeps 7 days of posts scheduled'); return true;
}
module.exports = { start, ensure, slotsFor, instagramUpgrades, berlinHour, BANK, bodyOf, berlinToUtc, imageOf, mediaOf };
