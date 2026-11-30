// Records the KeyBridge video guides with spoken narration. Needs ffmpeg, Playwright and kokoro-onnx (see README).
// Shared recorder: films a page with Chrome's screencast (JPEG q92) and encodes H.264 at 30 fps.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import readline from 'node:readline';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');

// ---- Narration: every caption and title is spoken (Kokoro TTS, see tts/server.py) ----
let tts, ttsLines, ttsQueue = [];
function ttsStart() {
  if (tts) return;
  tts = spawn('python3', [path.join(HERE, 'tts_server.py')], { stdio: ['pipe', 'pipe', 'inherit'] });
  ttsLines = readline.createInterface({ input: tts.stdout });
  ttsLines.on('line', l => { const cb = ttsQueue.shift(); cb(JSON.parse(l)); });
}
export function ttsStop() { if (tts) { tts.stdin.end(); tts = null; } }
function speechFile(text) { ttsStart(); return new Promise(res => { ttsQueue.push(res); tts.stdin.write(JSON.stringify(text) + '\n'); }); }

// Read key names aloud instead of symbols.
const SYM = { '`': 'backtick', '~': 'tilde', '!': 'exclamation mark', '@': 'at sign', '#': 'hash', '$': 'dollar sign', '%': 'percent', '^': 'caret', '&': 'ampersand', '*': 'asterisk', '(': 'open bracket', ')': 'close bracket', '-': 'dash', '_': 'underscore', '=': 'equals', '+': 'plus', '[': 'open square bracket', ']': 'close square bracket', '{': 'open curly brace', '}': 'close curly brace', '\\': 'backslash', '|': 'vertical bar', ';': 'semicolon', ':': 'colon', "'": 'apostrophe', '"': 'quote', ',': 'comma', '.': 'full stop', '<': 'less than', '>': 'greater than', '/': 'slash', '?': 'question mark' };
export function spoken(t) {
  let s = ' ' + t + ' ';
  s = s.replace(/\bL0?(\d+)\b/g, 'Lesson $1');
  s = s.replace(/\bWPM\b/g, 'words per minute').replace(/\bCSV\b/g, 'C S V').replace(/\bPIN\b/g, 'pin').replace(/\bA S D F\b/g, 'A, S, D, F').replace(/\bJ K L ;/g, 'J, K, L, semicolon');
  // a symbol standing alone (between spaces, or before closing punctuation) is a key name
  // a key symbol is one symbol after a space or "(", followed only by sentence punctuation
  s = s.replace(/(^|[\s(])([`~!@#$%^&*()\-_=+\[\]{}\\|;:'",.<>\/?])([),.;:]*)(?=\s|$)/g, (m, a, c, tail) => a + SYM[c] + tail.replace(/\)/g, ''));
  return s.replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim();
}
let filmT0 = null, speakingUntil = 0, voiceEvents = [];
async function speak(text) {
  if (filmT0 === null || !text) return 0;
  const [file, dur] = await speechFile(spoken(text));
  if (DRY) return 0;
  const now = Date.now();
  if (speakingUntil > now) await sleep(speakingUntil - now); // never overlap two sentences
  voiceEvents.push({ file, at: Date.now() / 1000 });
  speakingUntil = Date.now() + dur * 1000 + 250;
  return dur * 1000;
}

export const W = 1100, H = 860;
export const APP = pathToFileURL(path.join(ROOT, 'src', 'index.html')).href;
export const OUT = path.join(ROOT, 'src', 'videos');
fs.mkdirSync(OUT, { recursive: true });

export async function launch() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--hide-scrollbars'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, acceptDownloads: true });
  const page = await ctx.newPage();
  await page.goto(APP);
  return { browser, ctx, page };
}

export const DRY = !!process.env.DRY;
const sleep = ms => new Promise(r => setTimeout(r, DRY ? 0 : ms));
export { sleep };

// Overlay: caption bar, title card, cursor. Styles set through the CSSOM (allowed by the page's CSP).
export async function overlay(page) {
  await page.evaluate(() => {
    if (document.getElementById('kbCap')) return;
    const cap = document.createElement('div'); cap.id = 'kbCap';
    Object.assign(cap.style, { position: 'fixed', left: '50%', bottom: '22px', transform: 'translateX(-50%)', maxWidth: '900px', background: 'rgba(14,32,52,.92)', color: '#fff', font: '600 22px/1.35 system-ui,sans-serif', padding: '12px 22px', borderRadius: '12px', zIndex: 99, pointerEvents: 'none', textAlign: 'center', boxShadow: '0 6px 24px rgba(0,0,0,.25)', opacity: '0', transition: 'opacity .25s' });
    document.body.appendChild(cap);
    const cur = document.createElement('div'); cur.id = 'kbCur';
    Object.assign(cur.style, { position: 'fixed', left: '560px', top: '420px', width: '26px', height: '26px', marginLeft: '-13px', marginTop: '-13px', borderRadius: '50%', border: '3px solid #f2a900', background: 'rgba(242,169,0,.25)', zIndex: 100, pointerEvents: 'none', transition: 'left .5s ease, top .5s ease, transform .15s', opacity: '0' });
    document.body.appendChild(cur);
    const card = document.createElement('div'); card.id = 'kbTitle';
    Object.assign(card.style, { position: 'fixed', inset: '0', display: 'grid', placeItems: 'center', background: 'rgba(246,244,239,.96)', zIndex: 98, opacity: '0', transition: 'opacity .35s', pointerEvents: 'none' });
    card.innerHTML = '<div><img id="kbLogo" src="logo.png" alt="" width="110" height="110"><div id="kbT1"></div><div id="kbT2"></div></div>';
    document.body.appendChild(card);
    Object.assign(document.getElementById('kbLogo').style, { display: 'block', margin: '0 auto 18px', borderRadius: '26px', boxShadow: '0 8px 24px rgba(15,61,94,.25)' });
    Object.assign(document.getElementById('kbT1').style, { font: '600 20px system-ui,sans-serif', color: '#1f5f8b', textAlign: 'center', marginBottom: '10px' });
    Object.assign(document.getElementById('kbT2').style, { font: '800 44px/1.15 system-ui,sans-serif', color: '#17233b', textAlign: 'center', maxWidth: '900px' });
  });
}

export async function caption(page, text, hold = 2600, pos) {
  await overlay(page);

  await page.evaluate(([t, pos]) => {
    const c = document.getElementById('kbCap'); c.textContent = t; c.style.opacity = t ? '1' : '0';
    if (pos === 'top') { c.style.top = '18px'; c.style.bottom = 'auto'; } else if (pos === 'bottom') { c.style.bottom = '22px'; c.style.top = 'auto'; }
  }, [text, pos || '']);
  const ms = await speak(text);
  if (hold) await sleep(Math.max(hold, ms + 450));
}

export async function title(page, small, big, hold = 2200) {
  await overlay(page);
  await page.evaluate(([a, b]) => { document.getElementById('kbT1').textContent = a; document.getElementById('kbT2').textContent = b; document.getElementById('kbTitle').style.opacity = '1'; }, [small, big]);
  const line = small.replace(/^KeyBridge (lesson guide - .*|video guide \d+)$/, m => m.startsWith('KeyBridge lesson') ? 'KeyBridge lesson guide.' : m.replace('KeyBridge video guide', 'KeyBridge guide') + '.');
  const ms = await speak(line + ' ' + big + '.');
  await sleep(Math.max(hold, ms + 400));
  await page.evaluate(() => { document.getElementById('kbTitle').style.opacity = '0'; });
  await sleep(450);
}

export async function point(page, selector, hold = 700) {
  await overlay(page);
  const el = page.locator(selector).first();
  // Smooth scroll so the element sits in view without a jump.
  await el.evaluate(e => { const r = e.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 140) window.scrollBy({ top: r.top - innerHeight * 0.3, behavior: 'smooth' }); }).catch(() => {});
  await sleep(450);
  const b = await el.boundingBox();
  if (!b) return;
  await page.evaluate(([x, y]) => {
    const c = document.getElementById('kbCur'); c.style.opacity = '1'; c.style.left = x + 'px'; c.style.top = y + 'px';
    // Keep the caption away from what is being pointed at.
    const cap = document.getElementById('kbCap');
    if (y > innerHeight * 0.55) { cap.style.top = '18px'; cap.style.bottom = 'auto'; } else { cap.style.bottom = '22px'; cap.style.top = 'auto'; }
  }, [b.x + b.width / 2, b.y + b.height / 2]);
  await sleep(hold);
}

export async function click(page, selector) {
  await point(page, selector, 650);
  await page.evaluate(() => { const c = document.getElementById('kbCur'); c.style.transform = 'scale(.7)'; });
  await sleep(140);
  await page.evaluate(() => { const c = document.getElementById('kbCur'); c.style.transform = 'scale(1)'; });
  await page.locator(selector).first().click();
  await sleep(500);
  await overlay(page);
}

export async function hideCursor(page) {
  await page.evaluate(() => { const c = document.getElementById('kbCur'); if (c) c.style.opacity = '0'; const cap = document.getElementById('kbCap'); if (cap) { cap.style.top = 'auto'; cap.style.bottom = '22px'; } });
}

export async function typeSlow(page, text, delay = 140) {
  for (const ch of text) { await page.keyboard.type(ch); await sleep(delay); }
}

// Type the lesson/test target text as shown on screen.
export async function typeTarget(page, maxChars, delay = 150, mistakesAt = []) {
  const t = await page.$$eval('#target span', ss => ss.map(s => s.textContent));
  const SPECIAL = { '\u21b5': 'Enter', '\u21e5': 'Tab', '\u232b': 'Backspace' };
  const n = Math.min(maxChars, t.length);
  for (let i = 0; i < n; i++) {
    if (!(await page.$('#target'))) return;
    if (mistakesAt.includes(i)) { await page.keyboard.type(t[i] === 'q' ? 'w' : 'q'); await sleep(450); }
    if (SPECIAL[t[i]]) await page.keyboard.press(SPECIAL[t[i]]); else await page.keyboard.type(t[i]);
    await sleep(delay);
  }
}

// Record everything `fn` does, then encode to OUT/name.mp4.
export async function film(page, name, fn) {
  if (DRY) { filmT0 = 0; await fn(); filmT0 = null; console.log('speech ready: ' + name); return; }
  const dir = fs.mkdtempSync('/tmp/kbrec-' + name + '-');
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  let idx = 0;
  cdp.on('Page.screencastFrame', async f => {
    const file = path.join(dir, String(idx++).padStart(5, '0') + '.jpg');
    fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
    frames.push({ file, t: f.metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await overlay(page);
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  // Nudge a repaint so the first frame arrives at once.
  await page.evaluate(() => { document.body.style.outline = '0px solid transparent'; });
  await sleep(300);
  const tStart = Date.now() / 1000;
  filmT0 = tStart; voiceEvents = []; speakingUntil = 0;
  await fn();
  if (speakingUntil > Date.now()) await sleep(speakingUntil - Date.now());
  filmT0 = null;
  await sleep(600);
  const tEnd = frames.length ? frames[frames.length - 1].t + 0.8 : tStart + 1;
  await cdp.send('Page.stopScreencast');
  await sleep(200);
  await cdp.detach().catch(() => {});
  // Concat list: each frame lasts until the next one.
  let list = '';
  frames.forEach((fr, i) => {
    const next = i + 1 < frames.length ? frames[i + 1].t : tEnd;
    list += `file '${fr.file}'\nduration ${Math.max(0.001, next - fr.t).toFixed(4)}\n`;
  });
  list += `file '${frames[frames.length - 1].file}'\n`;
  fs.writeFileSync(path.join(dir, 'list.txt'), list);
  const tmp = path.join(OUT, name + '.tmp.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'),
    '-vf', `fps=30,scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=0xf6f4ef,format=yuv420p`,
    '-c:v', 'libx264', '-crf', '27', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', tmp]);
  // Lay the narration on the video's timeline and add it as an AAC track (video copied, not re-encoded).
  const vStart = frames[0].t, vDur = tEnd - vStart;
  const ev = voiceEvents.filter(e => e.at - vStart < vDur);
  if (ev.length) {
    const args = ['-y', '-loglevel', 'error', '-i', tmp];
    ev.forEach(e => args.push('-i', e.file));
    const parts = ev.map((e, i) => `[${i + 1}:a]aresample=48000,adelay=${Math.max(0, Math.round((e.at - vStart) * 1000))}:all=1[a${i}]`);
    const fc = parts.join(';') + ';' + ev.map((e, i) => `[a${i}]`).join('') + `amix=inputs=${ev.length}:normalize=0:dropout_transition=0,apad[aout]`;
    const tmp2 = path.join(OUT, name + '.tmpa.mp4');
    execFileSync('ffmpeg', [...args, '-filter_complex', fc, '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '96k', '-t', vDur.toFixed(3), '-movflags', '+faststart', tmp2]);
    fs.renameSync(tmp2, tmp);
  }
  fs.renameSync(tmp, path.join(OUT, name + '.mp4'));
  fs.rmSync(dir, { recursive: true, force: true });
  const secs = frames.length ? (tEnd - frames[0].t).toFixed(1) : 0;
  console.log(`${name}.mp4  ${frames.length} frames  ${secs}s  ${(fs.statSync(path.join(OUT, name + '.mp4')).size / 1024).toFixed(0)} KB`);
}

// Quick setup helpers (not filmed).
export async function freshProfile(page, name, pin) {
  await page.evaluate(() => localStorage.clear());
  await page.goto(APP);
  await page.fill('input[name=name]', name);
  if (pin) await page.fill('input[name=pin]', pin);
  await page.click('text=Create profile');
  await page.waitForSelector('text=Placement test');
}
