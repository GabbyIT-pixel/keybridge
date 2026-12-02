// KeyBridge - free offline typing tutor. UI and typing engine.
(function () {
  'use strict';

  const S = window.KB_STORE;
  const LESSONS = window.KB_LESSONS;
  const $ = sel => document.querySelector(sel);
  const app = $('#app');

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = iso => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

  // ---------------- Levels (FR 2.3) ----------------
  const LEVELS = ['Beginner', 'Developing', 'Intermediate', 'Advanced'];
  function levelFor(wpm, acc) {
    let i = wpm < 15 ? 0 : wpm < 30 ? 1 : wpm < 45 ? 2 : 3;
    if (acc < 90 && i > 0) i -= 1;
    return LEVELS[i];
  }
  // Recommended starting lesson (FR 2.4)
  function recommend(level, weak) {
    if (level === 'Beginner') return 'L01';
    if (level === 'Developing') {
      const k = weak[0] && weak[0].key.toLowerCase();
      const hit = k && LESSONS.find(l => l.order <= 14 && l.keys.indexOf(k) >= 0);
      return hit ? hit.id : 'L07';
    }
    if (level === 'Intermediate') return 'L15';
    return 'L24';
  }

  // ---------------- Keyboard layout and fingers (FR 3.4) ----------------
  const ROWS = [
    ['`1234567890-=', 'lp lp lr lm li li ri ri rm rr rp rp rp'],
    ['qwertyuiop[]', 'lp lr lm li li ri ri rm rr rp rp rp'],
    ["asdfghjkl;'", 'lp lr lm li li ri ri rm rr rp rp'],
    ['zxcvbnm,./', 'lp lr lm li li ri ri rm rr rp']
  ];
  const FINGER = {};
  ROWS.forEach(([keys, f]) => { const fs = f.split(' '); [...keys].forEach((k, i) => { FINGER[k] = fs[i]; }); });
  FINGER[' '] = 'th';
  FINGER.tab = 'lp'; FINGER.enter = 'rp'; FINGER.back = 'rp'; FINGER['\\'] = 'rp';
  // Special keys typed in lessons: Enter, Tab and Backspace appear in text as these characters.
  const SPECIAL = { '\n': 'enter', '\t': 'tab', '\b': 'back' };
  const KEYNAME = { Enter: '\n', Tab: '\t', Backspace: '\b' };
  const SHOW = { '\n': '\u21b5', '\t': '\u21e5', '\b': '\u232b' };
  const spanFor = (c, i) => c === '\n' ? `<span data-i="${i}" class="spc">${SHOW[c]}</span>\n` : SHOW[c] ? `<span data-i="${i}" class="spc">${SHOW[c]}</span>` : `<span data-i="${i}">${c === ' ' ? ' ' : esc(c)}</span>`;
  const SHIFTED = { '~': '`', '!': '1', '@': '2', '#': '3', '$': '4', '%': '5', '^': '6', '&': '7', '*': '8', '(': '9', ')': '0', '_': '-', '+': '=', '{': '[', '}': ']', ':': ';', '"': "'", '<': ',', '>': '.', '?': '/', '|': '\\' };
  const FINGER_NAME = { lp: 'left little', lr: 'left ring', lm: 'left middle', li: 'left index', ri: 'right index', rm: 'right middle', rr: 'right ring', rp: 'right little', th: 'thumb' };

  function baseKey(ch) {
    if (ch === ' ') return { key: ' ', shift: false };
    if (SPECIAL[ch]) return { key: SPECIAL[ch], shift: false };
    if (SHIFTED[ch]) return { key: SHIFTED[ch], shift: true };
    const lower = ch.toLowerCase();
    return { key: lower, shift: ch !== lower };
  }

  // Home key of each finger: where it rests and returns to after every reach.
  const HOME = { lp: 'a', lr: 's', lm: 'd', li: 'f', ri: 'j', rm: 'k', rr: 'l', rp: ';', th: ' ' };
  const ROW_OF = {};
  ROWS.forEach(([keys], r) => [...keys].forEach(k => { ROW_OF[k] = r; }));
  const NAMES = { ' ': 'Space', '\n': 'Enter', '\t': 'Tab', '\b': 'Backspace', enter: 'Enter', tab: 'Tab', back: 'Backspace' };
  const capName = k => NAMES[k] || (k === ';' ? ';' : k.toUpperCase());
  const fingerTitle = f => FINGER_NAME[f].replace(/^./, c => c.toUpperCase()) + (f === 'th' ? '' : ' finger');

  // Plain-language guidance for one character: which finger, and how to reach it.
  function keyInfo(ch) {
    const { key, shift } = baseKey(ch);
    const f = FINGER[key] || 'th';
    const home = HOME[f];
    const left = f[0] === 'l';
    let how;
    if (key === ' ') how = 'Tap the space bar with either thumb. Keep your other fingers resting on the home row.';
    else if (key === 'tab') how = 'Reach left and up from A with your left little finger, press Tab, then return to A. Tab jumps forward, for example to the next column.';
    else if (key === 'enter') how = 'Stretch your right little finger to the right from ; and press Enter, then return to ;. Enter starts a new line.';
    else if (key === 'back') how = 'Stretch your right little finger up and to the right from ; to Backspace, press it, then return to ;. Backspace deletes the character before it - use it to fix a mistake.';
    else if (key === '\\') how = 'Stretch your right little finger up and far to the right from ;, past ], press \\, then return to ;.';
    else if (key === home) how = `This is a home key. Your ${FINGER_NAME[f]} finger already rests on ${capName(home)} - just press down and lift.`;
    else {
      // Physical position on a staggered keyboard: row offset + column.
      const OFF = [0, 1.5, 1.75, 2.25];
      const pos = k => ({ x: OFF[ROW_OF[k]] + ROWS[ROW_OF[k]][0].indexOf(k), y: ROW_OF[k] });
      const a = pos(home), b = pos(key);
      const dy = b.y - a.y, dx = b.x - a.x;
      const vert = dy === -2 ? 'two rows up' : dy === -1 ? 'up' : dy === 1 ? 'down' : '';
      const horiz = Math.abs(dx) < 0.6 ? '' : (Math.abs(dx) < 1.25 ? 'slightly ' : '') + (dx > 0 ? 'to the right' : 'to the left');
      const dir = vert && horiz ? `${vert} and ${horiz}` : (vert || ('one key ' + horiz));
      how = `Reach ${dir} from ${capName(home)} with your ${FINGER_NAME[f]} finger, press ${capName(key)}, then return to ${capName(home)}.`;
    }
    if (key === '\\' && shift) how = how.replace('press \\,', 'press \\ (it types |),');
    if (SHIFTED[ch]) how = how.replace(`press ${capName(key)},`, `press the ${capName(key)} key (it types ${ch}),`);
    if (shift) how = `Hold ${left ? 'Right' : 'Left'} Shift with your ${left ? 'right' : 'left'} little finger. ${how} Then let go of Shift.`;
    return { ch, key, shift, finger: f, home, left, how, shiftFinger: shift ? (left ? 'rp' : 'lp') : null };
  }

  // Two hands drawn in SVG. Each finger is a <g data-f="..."> so it can light up.
  function handsSvg(extraClass) {
    const fingers = [
      ['lp', 22, 58], ['lr', 70, 84], ['lm', 118, 96], ['li', 166, 84]
    ];
    const W = 600, palmTop = 112;
    const finger = (f, x, h, label) => `<g data-f="${f}" class="fg"><rect x="${x}" y="${palmTop - h + 6}" width="40" height="${h + 14}" rx="20"/><text x="${x + 20}" y="${palmTop - h + 32}" text-anchor="middle">${label}</text></g>`;
    let s = `<svg class="hands ${extraClass || ''}" viewBox="0 0 ${W} 232" role="img" aria-label="Hands with the finger to use highlighted">`;
    // left hand
    s += `<rect class="palm" x="16" y="${palmTop}" width="200" height="92" rx="34"/>`;
    fingers.forEach(([f, x, h]) => { s += finger(f, x, h, capName(HOME[f])); });
    s += `<g data-f="th" class="fg"><rect x="196" y="150" width="78" height="38" rx="19" transform="rotate(-24 196 169)"/></g>`;
    // right hand (mirror positions)
    s += `<rect class="palm" x="${W - 216}" y="${palmTop}" width="200" height="92" rx="34"/>`;
    const right = { li: 'ri', lm: 'rm', lr: 'rr', lp: 'rp' };
    fingers.forEach(([f, x, h]) => { const rf = right[f]; s += finger(rf, W - x - 40, h, capName(HOME[rf])); });
    s += `<g data-f="th" class="fg"><rect x="${W - 274}" y="150" width="78" height="38" rx="19" transform="rotate(24 ${W - 196} 169)"/></g>`;
    s += `<text class="hl" x="116" y="226" text-anchor="middle">Left hand</text><text class="hl" x="${W - 116}" y="226" text-anchor="middle">Right hand</text></svg>`;
    return s;
  }

  function lightFingers(root, fingers) {
    root.querySelectorAll('.hands .fg').forEach(g => g.classList.toggle('on', fingers.indexOf(g.dataset.f) >= 0));
  }

  function keyboardHtml() {
    const rows = ROWS.map(([keys], r) => {
      const pre = ['', '<span class="k wide f-lp" data-k="tab">Tab</span>', '<span class="k wider" data-k="caps">Caps</span>', '<span class="k widest" data-k="shiftL">Shift</span>'][r];
      const post = ['<span class="k wide f-rp" data-k="back">Back</span>', '<span class="k f-rp" data-k="\\">\\</span>', '<span class="k wider f-rp" data-k="enter">Enter</span>', '<span class="k widest" data-k="shiftR">Shift</span>'][r];
      return '<div class="kr">' + pre + [...keys].map(k => `<span class="k f-${FINGER[k]}${/[a-z]/.test(k) ? ' letter' : ''}" data-k="${esc(k)}">${esc(k)}</span>`).join('') + post + '</div>';
    }).join('');
    return `<div class="kb" aria-hidden="true">${rows}<div class="kr"><span class="k space f-th" data-k=" ">Space</span></div></div>`;
  }

  function highlightKey(ch) {
    document.querySelectorAll('.kb .k.next').forEach(el => el.classList.remove('next'));
    const hint = $('#fingerHint');
    if (ch == null) { if (hint) hint.innerHTML = ''; lightFingers(document, []); document.querySelectorAll('.kb').forEach(kb => kb.classList.remove('upper')); return; }
    const info = keyInfo(ch);
    const el = document.querySelector(`.kb .k[data-k="${CSS.escape(info.key)}"]`);
    if (el) el.classList.add('next');
    if (info.shift) {
      const sh = document.querySelector(`.kb .k[data-k="${info.left ? 'shiftR' : 'shiftL'}"]`);
      if (sh) sh.classList.add('next');
    }
    lightFingers(document, info.shiftFinger ? [info.finger, info.shiftFinger] : [info.finger]);
    // Letters on the on-screen keyboard show small or capital, matching the letter to type next.
    const isLetter = /^[a-z]$/i.test(ch), isCap = isLetter && ch !== ch.toLowerCase();
    document.querySelectorAll('.kb').forEach(kb => kb.classList.toggle('upper', isCap));
    if (hint) {
      const label = isLetter ? ch : capName(info.key === ' ' ? ' ' : ch);
      const which = isLetter ? (isCap ? `capital ${ch} - ` : `small ${ch} - `) : '';
      hint.innerHTML = `<span class="cap sm">${esc(label)}</span> ${esc(which)}${esc(fingerTitle(info.finger))}` +
        (info.shift ? ` + ${info.left ? 'right' : 'left'} little finger on Shift` : '') +
        (info.key !== info.home && info.key !== ' ' ? ` <span class="muted">- reach from ${esc(capName(info.home))}</span>` : '');
    }
  }

  // ---------------- Video guides (offline, src/videos/) ----------------
  // On the website the videos stream over the internet; in the zip, desktop and offline Android apps they are inside.
  const DATA_NOTE = location.protocol.startsWith('http') && !window.Capacitor && location.hostname !== 'localhost';
  const G = window.KB_GUIDES;
  const guideBtn = (id, label) => `<button class="guide" data-guide="${id}"><span class="play" aria-hidden="true"></span>${esc(label || 'Watch guide')}</button>`;

  function openGuide(id) {
    const f = G.byId(id);
    const lesson = !f && LESSONS.find(l => G.lessonId(l.id) === id);
    const title = f ? f.title : lesson ? lesson.id + ' - ' + lesson.title : 'Guide';
    const d = document.createElement('div');
    d.className = 'modal video-modal';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Video guide: ' + title);
    d.innerHTML = `<div class="card vcard"><div class="vhead"><h2>${esc(title)}</h2><button class="ghost" id="vClose">Close</button></div>
      <video controls autoplay playsinline preload="metadata" src="videos/${esc(id)}.mp4"></video>
      <p class="err" id="vErr" hidden>${location.protocol.startsWith('http') ? 'This video needs an internet connection in the online version. Download KeyBridge to watch every video offline.' : 'This video is not on this computer. Ask your teacher to reinstall KeyBridge.'}</p>
      ${f ? `<p class="muted">${esc(f.desc)}</p>` : ''}
      ${DATA_NOTE ? '<p class="data-note">This video streams from the internet and uses about 1 MB of data per minute. Lessons and tests use no data.</p>' : ''}</div>`;
    document.body.appendChild(d);
    const v = d.querySelector('video');
    v.addEventListener('error', () => { d.querySelector('#vErr').hidden = false; v.hidden = true; });
    const close = () => { v.pause(); d.remove(); document.removeEventListener('keydown', onEsc, true); };
    const onEsc = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', onEsc, true);
    d.addEventListener('click', e => { if (e.target === d) close(); });
    d.querySelector('#vClose').onclick = close;
    d.querySelector('#vClose').focus();
  }

  function viewGuides() {
    const units = [];
    LESSONS.forEach(l => { let u = units.find(x => x.name === l.unit); if (!u) units.push(u = { name: l.unit, items: [] }); u.items.push(l); });
    render(`<main class="wrap">${header('Video guides', current ? 'home' : 'profiles')}
      <p class="muted">Short videos that show you how to use KeyBridge, from the first screen to the last.${DATA_NOTE ? ' On the website they stream over the internet (about 1 MB of data per minute); lessons and tests use no data. The offline versions have every video inside.' : ' They play without internet.'}</p>
      <h2>Using the app, start to finish</h2>
      <ol class="vlist">${G.features.map((g, i) => `<li><button class="vitem" data-guide="${g.id}"><span class="vnum">${i + 1}</span><span><b>${esc(g.title)}</b><small>${esc(g.desc)}</small></span><span class="play" aria-hidden="true"></span></button></li>`).join('')}</ol>
      <h2>One video for every lesson</h2>
      ${units.map(u => `<section class="unit"><h3>${esc(u.name)}</h3><div class="grid">${u.items.map(l => `<button class="vitem" data-guide="${G.lessonId(l.id)}"><span class="vnum">${l.id}</span><span><b>${esc(l.title)}</b></span><span class="play" aria-hidden="true"></span></button>`).join('')}</div></section>`).join('')}
    </main>`);
  }

  // ---------------- Install as an app (website version only) ----------------
  const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const NATIVE = !!window.Capacitor; // the fully offline Android app
  const STANDALONE = NATIVE || (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; refreshInstall(); });
  window.addEventListener('appinstalled', () => { installEvt = null; refreshInstall(); });
  const WEB = location.protocol.startsWith('http');
  const canInstall = () => WEB && !STANDALONE;
  const installBtn = () => canInstall() ? '<button class="guide" data-go="install">Install app</button>' : '';
  const ANDROID = /Android/i.test(navigator.userAgent);
  const DEVICE = ANDROID ? 'android' : IOS ? 'ios' : /Macintosh/.test(navigator.userAgent) ? 'mac' : 'computer';
  // The Android app file (APK) lives at the website root once it has been built.
  let apkUrl = null;
  if (WEB && !STANDALONE) {
    const u = new URL('../KeyBridge.apk', location.href).href;
    fetch(u, { method: 'HEAD' }).then(r => { if (r.ok && !/text\/html/.test(r.headers.get('content-type') || '')) { apkUrl = u; refreshInstall(); } }).catch(() => {});
  }
  const STEPS = {
    android: ['Android', 'In Chrome, tap the menu <b>&#8942;</b>, then <b>Install app</b> (or <b>Add to Home screen</b>).'],
    ios: ['iPhone or iPad', 'In Safari, tap <b>Share</b> (the square with an arrow), then <b>Add to Home Screen</b>, then <b>Add</b>.'],
    computer: ['Computer', 'In Chrome or Edge, click the install icon <b>&#8853;</b> at the right of the address bar, then <b>Install</b>.'],
    mac: ['Mac', 'In Safari, choose <b>File</b>, then <b>Add to Dock</b>. In Chrome, click the install icon <b>&#8853;</b> in the address bar.']
  };
  // Shown when the browser offers no install button, which usually means KeyBridge is already installed.
  const ALREADY = {
    computer: 'Already installed? Chrome and Edge then show <b>Open in app</b> in the address bar instead of the install icon. Click it, or open KeyBridge from your desktop or Start menu.',
    mac: 'Already installed? Click <b>Open in app</b> in the address bar, or open KeyBridge from your Dock or Applications.',
    android: 'Already installed? Open KeyBridge from your home screen or app list.',
    ios: 'Already on your home screen? Open KeyBridge from there.'
  };
  // "Install KeyBridge" card: one tap where the browser allows it, otherwise the steps for this device.
  function installCard() {
    if (!WEB || STANDALONE || S.db.settings.hideInstall) return '';
    const mine = STEPS[DEVICE];
    const others = Object.keys(STEPS).filter(k => k !== DEVICE);
    return `<section class="card install-card" aria-label="Install KeyBridge">
      <img src="logo.png" alt="" width="64" height="64">
      <div class="ic-body">
        <h2>Install KeyBridge</h2>
        <p>Put KeyBridge on your ${DEVICE === 'computer' || DEVICE === 'mac' ? 'computer' : 'home screen'}. It opens in its own window and works without internet.</p>
        ${installEvt ? '<button class="primary" data-go="install">Install now</button>' : `<p class="ic-steps"><b>${mine[0]}:</b> ${mine[1]}</p>`}
        ${!installEvt ? `<p class="ic-already">${ALREADY[DEVICE]}</p>` : ''}
        ${apkUrl && DEVICE === 'android' ? `<p class="ic-apk"><a class="btn-link" href="${apkUrl}" download>Download the Android app file (APK)</a> - share it phone to phone, no internet needed.</p>` : ''}
        <details><summary>Other devices</summary>${others.map(k => `<p><b>${STEPS[k][0]}:</b> ${STEPS[k][1]}</p>`).join('')}</details>
      </div>
      <button class="ghost small ic-close" data-go="hideinstall" aria-label="Hide this card">Not now</button>
    </section>`;
  }
  function refreshInstall() {
    document.querySelectorAll('.install-slot').forEach(el => { el.innerHTML = installBtn(); });
    document.querySelectorAll('.install-card-slot').forEach(el => { el.innerHTML = installCard(); });
  }
  async function doInstall() {
    if (installEvt) { installEvt.prompt(); try { await installEvt.userChoice; } catch (e) { /* closed */ } installEvt = null; refreshInstall(); return; }
    const d = document.createElement('div');
    d.className = 'modal';
    d.innerHTML = `<div class="card"><h2>Install KeyBridge</h2><p>${STEPS[DEVICE][1]}</p><p class="muted">KeyBridge then opens from your ${DEVICE === 'computer' || DEVICE === 'mac' ? 'apps' : 'home screen'} and works offline.</p><p class="ic-already">${ALREADY[DEVICE]}</p><div class="row"><button class="primary" id="iOk">OK</button></div></div>`;
    document.body.appendChild(d);
    d.querySelector('#iOk').onclick = () => d.remove();
    d.querySelector('#iOk').focus();
  }

  // ---------------- State ----------------
  let current = null; // open profile
  let session = null; // active typing session

  function setTextSize() {
    document.documentElement.dataset.size = S.db.settings.textSize || 'medium';
  }

  // ---------------- Views ----------------
  function render(html) {
    stopSession();
    app.innerHTML = html;
    const first = app.querySelector('[autofocus]');
    if (first) first.focus();
  }

  function header(title, back, guide) {
    return `<header class="bar">
      ${back ? `<button class="ghost" data-go="${back}">&larr; Back</button>` : '<span></span>'}
      <h1>${esc(title)}${guide ? ' ' + guideBtn(guide) : ''}</h1>
      ${current ? `<span class="who">${esc(current.name)} <button class="ghost small" data-go="logout">Switch</button></span>` : '<span></span>'}
    </header>`;
  }

  // Profiles (FR 1.1, 1.2)
  function viewProfiles(msg) {
    current = null;
    const list = S.db.profiles.map(p => `<li><button class="profile" data-open="${p.id}"><span class="avatar">${esc(p.name.slice(0, 1).toUpperCase())}</span><span>${esc(p.name)}</span>${p.pinHash ? '<span class="pin" title="PIN protected">PIN</span>' : ''}</button></li>`).join('');
    render(`<main class="wrap narrow">
      <div class="brand"><img class="logo-img" src="logo.png" alt="KeyBridge logo" width="72" height="72"><div><h1>KeyBridge</h1><p>Free typing lessons that work without internet.</p></div></div>
      ${msg ? `<p class="note">${esc(msg)}</p>` : ''}
      <p class="row">${guideBtn('guide-01-getting-started', 'New here? Watch how to start')} <button class="ghost" data-go="guides">All video guides</button></p>
      <div class="install-card-slot">${installCard()}</div>
      <h2>Who is typing?</h2>
      ${list ? `<ul class="profiles">${list}</ul>` : '<p class="muted">No profiles yet. Create the first one below.</p>'}
      <form id="newProfile" class="card">
        <h3>New profile</h3>
        <label>Your name<input name="name" maxlength="30" required autocomplete="off" ${S.db.profiles.length ? '' : 'autofocus'}></label>
        <label>4-digit PIN (optional)<input name="pin" inputmode="numeric" pattern="\\d{4}" maxlength="4" autocomplete="off" placeholder="Leave empty for no PIN"></label>
        <button type="submit" class="primary">Create profile</button>
      </form>
      <p class="foot"><span class="install-slot">${installBtn()}</span> <button class="ghost" data-go="teacher">Teacher mode</button> <button class="ghost" data-go="guides">Video guides</button> <button class="ghost" data-go="help">Help</button></p>
    </main>`);
    $('#newProfile').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target;
      const name = f.name.value.trim();
      if (!name) return;
      const p = await S.createProfile(name, f.pin.value);
      current = p;
      viewHome(true);
    });
  }

  function viewPinPrompt(title, onSubmit, back) {
    render(`<main class="wrap narrow">${header(title, back)}
      <form id="pinForm" class="card">
        <label>Enter PIN<input name="pin" type="password" inputmode="numeric" maxlength="8" required autofocus autocomplete="off"></label>
        <p id="pinMsg" class="err" role="alert"></p>
        <button type="submit" class="primary">Unlock</button>
      </form></main>`);
    $('#pinForm').addEventListener('submit', async e => {
      e.preventDefault();
      const msg = await onSubmit(e.target.pin.value);
      if (msg) { $('#pinMsg').textContent = msg; e.target.pin.value = ''; }
    });
  }

  function openProfile(id) {
    const p = S.getProfile(id);
    if (!p) return viewProfiles();
    if (!p.pinHash) { current = p; return viewHome(); }
    viewPinPrompt('Hello, ' + p.name, async pin => {
      const r = await S.verify(p, pin);
      if (r.locked) return `Too many wrong tries. Wait ${r.locked} seconds.`;
      if (!r.ok) return 'Wrong PIN. Try again.';
      current = p;
      viewHome();
      return '';
    }, 'profiles');
  }

  // Test length: the student chooses before starting (remembered for next time).
  const TEST_LENGTHS = [60, 120, 180, 300];
  const minLabel = v => (v / 60) + ' min';
  const fmtMin = m => String(Math.round(m * 100) / 100);
  const minWords = v => v < 60 ? v + ' seconds' : fmtMin(v / 60) + ' minute' + (v === 60 ? '' : 's');
  // Any length the student wants (no maximum). Minutes may have decimals, e.g. 1.5 or 0.5.
  function parseMinutes(txt) {
    const m = Number(String(txt).replace(',', '.'));
    return isFinite(m) && m > 0 ? Math.max(1, Math.round(m * 60)) : 0;
  }

  // Home: test is always available (FR 2.1)
  function viewHome(isNew) {
    const res = S.resultsFor(current.id);
    const tests = res.filter(r => r.kind === 'test');
    const last = tests[tests.length - 1];
    const rec = last && last.recommended && LESSONS.find(l => l.id === last.recommended);
    const done = new Set(res.filter(r => r.kind === 'lesson').map(r => r.lessonId));
    render(`<main class="wrap">${header('KeyBridge', null, 'guide-02-home')}
      ${isNew ? `<p class="note">Profile created. Take the placement test to see your level, or start any lesson - everything is free and open. ${guideBtn('guide-02-home', 'Watch the home screen guide')}</p>` : ''}
      <section class="hero">
        <div class="card big">
          <h2>Placement test</h2>
          <p>See your speed, accuracy and level. Take it any time and as many times as you like - no lessons needed first.</p>
          <fieldset class="lengths"><legend>How long do you want to type?</legend>
            ${TEST_LENGTHS.map(v => `<label class="len"><input type="radio" name="testLen" value="${v}" ${S.db.settings.testSeconds === v ? 'checked' : ''}><span>${minLabel(v)}</span></label>`).join('')}
            <label class="len custom"><input type="radio" name="testLen" value="custom" ${TEST_LENGTHS.indexOf(S.db.settings.testSeconds) < 0 ? 'checked' : ''}><span>Custom: <input type="number" id="customMin" min="0.1" step="any" inputmode="decimal" aria-label="Test length in minutes" value="${TEST_LENGTHS.indexOf(S.db.settings.testSeconds) < 0 ? fmtMin(S.db.settings.testSeconds / 60) : ''}" placeholder="10"> min</span></label>
          </fieldset>
          <p class="err" id="lenErr" role="alert"></p>
          ${last ? `<p class="stat"><b>${last.level}</b> &middot; ${Math.round(last.wpm)} WPM &middot; ${Math.round(last.accuracy)}% accuracy <span class="muted">(${fmtDate(last.date)})</span></p>` : ''}
          <div class="row"><button class="primary" data-go="starttest" autofocus>${last ? 'Retake the test' : 'Take the test'}</button>${guideBtn('guide-03-placement-test', 'How the test works')}</div>
        </div>
        <div class="card big">
          <h2>Lessons</h2>
          <p>${LESSONS.length} lessons, all unlocked. ${done.size} completed.</p>
          ${rec ? `<p class="stat">Recommended: <b>${esc(rec.title)}</b> <span class="muted">(${esc(rec.unit)})</span></p><button class="primary" data-lesson="${rec.id}">Start recommended lesson</button>` : ''}
          <button class="${rec ? '' : 'primary'}" data-go="lessons">Browse all lessons</button>
        </div>
      </section>
      <div class="install-card-slot">${installCard()}</div>
      <nav class="row">
        <button data-go="progress">My progress</button>
        <button data-go="weak">Practise weak keys</button>
        <button data-go="profile">My profile</button>
        <button data-go="settings">Settings</button>
        <button data-go="guides">Video guides</button>
        <button data-go="help">Help</button>
        <span class="install-slot">${installBtn()}</span>
      </nav>
    </main>`);
  }

  // Lesson library (FR 3.1, 3.2)
  function viewLessons() {
    const best = {};
    S.resultsFor(current.id).filter(r => r.kind === 'lesson').forEach(r => { best[r.lessonId] = Math.max(best[r.lessonId] || 0, r.stars); });
    const units = [];
    LESSONS.forEach(l => { let u = units.find(x => x.name === l.unit); if (!u) units.push(u = { name: l.unit, items: [] }); u.items.push(l); });
    render(`<main class="wrap">${header('Lessons', 'home', 'guide-04-lessons')}
      <p class="muted">Every lesson is free and open. Start anywhere. Each lesson has its own short video on its first page.</p>
      ${units.map(u => `<section class="unit"><h2>${esc(u.name)}</h2><div class="grid">${u.items.map(l => `
        <button class="lesson" data-lesson="${l.id}"><span class="lid">${l.id}</span><span class="lt">${esc(l.title)}</span><span class="stars" aria-label="${best[l.id] || 0} stars">${'&#9733;'.repeat(best[l.id] || 0)}${'&#9734;'.repeat(3 - (best[l.id] || 0))}</span></button>`).join('')}</div></section>`).join('')}
    </main>`);
  }

  // ---------------- Typing engine (FR 2.2, 3.3) ----------------
  function startTyping(opts) {
    // opts: { kind: 'test'|'lesson'|'drill', title, text, seconds?, lessonId?, stepLabel?, steps?, stepIndex?, onDone? }
    const dots = opts.steps ? `<ol class="dots" aria-label="Lesson steps">${opts.steps.map((st, i) => `<li class="${i < opts.stepIndex ? 'done' : i === opts.stepIndex ? 'now' : ''}">${esc(st.title)}</li>`).join('')}</ol>` : '';
    render(`<main class="wrap">${header(opts.title, opts.kind === 'test' ? 'home' : 'lessons')}
      ${dots}
      <div class="meters"><span>Speed <b id="mWpm">0</b> WPM</span><span>Accuracy <b id="mAcc">100</b>%</span><span>Errors <b id="mErr">0</b></span>${opts.seconds ? '<span>Time <b id="mTime"></b></span>' : '<span>Progress <b id="mProg">0</b>%</span>'}</div>
      <div id="target" class="target" tabindex="0" aria-label="Text to type. Start typing."></div>
      <input id="touchIn" class="touch-in" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" aria-label="Typing box">
      ${TOUCH ? '<p class="muted center touch-tip">Tap the text if the keyboard does not appear.</p>' : ''}
      <p id="fingerHint" class="hint"></p>
      ${opts.steps && /^Learn /.test(opts.steps[opts.stepIndex].title) ? `<p class="howto">${esc(keyInfo(opts.steps[opts.stepIndex].key).how)}</p>` : ''}
      ${keyboardHtml()}
      ${handsSvg()}
      <p class="muted center">${TOUCH ? 'Start typing to begin. Tap Back to stop.' : 'Start typing to begin. Press Esc to stop.'}</p>
    </main>`);
    const target = $('#target');
    target.innerHTML = [...opts.text].map(spanFor).join('');
    target.focus();
    // Phones and tablets: a hidden text box opens the on-screen keyboard and passes its letters on.
    const tin = $('#touchIn');
    tin.value = SENT; touchPrev = '';
    tin.addEventListener('input', onTouchInput);
    tin.addEventListener('compositionend', () => { tin.value = SENT; touchPrev = ''; });
    target.addEventListener('click', () => { if (TOUCH) tin.focus(); });
    if (TOUCH) tin.focus();
    session = {
      opts, pos: 0, correct: 0, presses: 0, errors: 0, started: 0, keyStats: {}, timer: null, erredHere: false
    };
    markPos();
    document.addEventListener('keydown', onKey);
    if (opts.seconds) $('#mTime').textContent = clock(opts.seconds);
  }

  function clock(s) {
    s = Math.max(0, Math.ceil(s));
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = String(s % 60).padStart(2, '0');
    return h ? h + ':' + String(m).padStart(2, '0') + ':' + ss : m + ':' + ss;
  }

  function markPos() {
    const t = session.opts.text;
    const spans = $('#target').children;
    const cur = spans[session.pos];
    document.querySelectorAll('#target .cur').forEach(e => e.classList.remove('cur'));
    if (cur) {
      cur.classList.add('cur');
      const box = $('#target');
      if (cur.offsetTop - box.scrollTop > box.clientHeight - 40) box.scrollTop = cur.offsetTop - 40;
    }
    highlightKey(session.pos < t.length ? t[session.pos] : null);
  }

  function stats() {
    const mins = session.started ? (Date.now() - session.started) / 60000 : 0;
    const wpm = mins > 0 ? (session.correct / 5) / mins : 0; // NFR 7
    const shown = mins * 60 < 2 ? 0 : wpm; // no wild numbers in the first 2 seconds
    const acc = session.presses ? (session.presses - session.errors) / session.presses * 100 : 100;
    return { wpm, acc, mins, shown };
  }

  function updateMeters() {
    const s = stats();
    $('#mWpm').textContent = Math.round(s.shown);
    $('#mAcc').textContent = Math.round(s.acc);
    $('#mErr').textContent = session.errors;
    if (session.opts.seconds) $('#mTime').textContent = clock(session.opts.seconds - s.mins * 60);
    else $('#mProg').textContent = Math.round(session.pos / session.opts.text.length * 100);
  }

  // ---- Touch keyboards (Android, iPhone, iPad) ----
  const TOUCH = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  const SENT = '\u200b';
  let touchPrev = '';
  const fakeKey = key => ({ key, preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
  function onTouchInput(e) {
    const el = e.target, v = el.value, base = SENT + touchPrev;
    if (v.length > base.length && v.startsWith(base)) {
      for (const ch of v.slice(base.length)) onKey(fakeKey(ch));
    } else if (v.length < base.length && base.startsWith(v)) {
      for (let i = 0; i < base.length - v.length; i++) onKey(fakeKey('Backspace'));
    }
    if (e.isComposing && v.startsWith(SENT)) touchPrev = v.slice(1);
    else if (el.value !== SENT) { el.value = SENT; touchPrev = ''; }
  }

  function onKey(e) {
    if (!session) return;
    if (e.key === 'Escape') { e.preventDefault(); const k = session.opts.kind; stopSession(); return k === 'test' ? viewHome() : viewLessons(); }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = session.opts.text;
    let typed = e.key;
    if (e.key.length !== 1) {
      // Enter, Tab and Backspace count only where the text asks for them; otherwise they are ignored.
      if (e.key === 'Backspace' || e.key === 'Tab' || e.key === 'Enter') e.preventDefault();
      if (!KEYNAME[e.key] || t[session.pos] !== KEYNAME[e.key]) return;
      typed = KEYNAME[e.key];
    }
    e.preventDefault();
    if (session.pos >= t.length) return;
    if (!session.started) {
      session.started = Date.now();
      session.timer = setInterval(() => {
        updateMeters();
        if (session.opts.seconds && Date.now() - session.started >= session.opts.seconds * 1000) finish();
      }, 200);
    }
    const want = t[session.pos];
    const ks = session.keyStats[want] || (session.keyStats[want] = { presses: 0, misses: 0 });
    session.presses++;
    const span = $('#target').children[session.pos];
    if (typed === want) {
      ks.presses++;
      span.classList.add(session.erredHere ? 'fixed' : 'ok');
      session.correct++;
      session.pos++;
      session.erredHere = false;
      markPos();
    } else {
      session.errors++;
      if (!session.erredHere) { ks.presses++; ks.misses++; }
      session.erredHere = true;
      span.classList.add('bad');
      if (S.db.settings.sound) beep();
      const kb = document.querySelector(`.kb .k[data-k="${CSS.escape(baseKey(typed).key)}"]`);
      if (kb) { kb.classList.add('wrong'); setTimeout(() => kb.classList.remove('wrong'), 250); }
    }
    updateMeters();
    if (session.pos >= t.length) {
      if (session.opts.kind === 'test') {
        // Test text ran out before time: append more text from the bank.
        const more = ' ' + window.KB_TEST_BANK[Math.floor(Math.random() * window.KB_TEST_BANK.length)];
        session.opts.text += more;
        $('#target').insertAdjacentHTML('beforeend', [...more].map((c, i) => spanFor(c, t.length + i)).join(''));
        markPos();
      } else finish();
    }
  }

  let audio;
  function beep() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(); const g = audio.createGain();
      o.frequency.value = 220; g.gain.value = 0.05; o.connect(g); g.connect(audio.destination);
      o.start(); o.stop(audio.currentTime + 0.06);
    } catch (e) { /* sound is optional */ }
  }

  function stopSession() {
    if (session && session.timer) clearInterval(session.timer);
    document.removeEventListener('keydown', onKey);
    session = null;
  }

  function finish() {
    const s = stats();
    const o = session.opts;
    if (o.onDone) {
      // A lesson step: hand the raw numbers to the lesson runner, which saves once at the end.
      const raw = { correct: session.correct, presses: session.presses, errors: session.errors, ms: s.mins * 60000, keyStats: session.keyStats };
      stopSession();
      return o.onDone(raw);
    }
    const result = {
      profileId: current.id, kind: o.kind, wpm: s.wpm, accuracy: s.acc, errors: session.errors,
      seconds: Math.round(s.mins * 60), keyStats: session.keyStats
    };
    stopSession();
    if (o.kind === 'test') {
      result.level = levelFor(s.wpm, s.acc);
      result.testLength = o.seconds;
      // Weak keys from this test only, for the recommendation.
      const weak = Object.entries(result.keyStats).filter(([k, v]) => v.misses && k !== ' ').map(([k, v]) => ({ key: k, rate: v.misses / v.presses })).sort((a, b) => b.rate - a.rate);
      result.recommended = recommend(result.level, weak);
    } else {
      result.lessonId = o.lessonId || null;
      result.title = o.title;
      result.stars = s.acc >= 97 ? 3 : s.acc >= 90 ? 2 : 1;
    }
    const saved = S.addResult(result);
    viewResult(result, o, saved);
  }


  // ---------------- Lesson intro and steps (like typing.com: learn each key, then mix, then practise) ----------------
  const DRILL_UNITS = ['Home row', 'Top row', 'Bottom row', 'Numbers'];

  function buildSteps(l) {
    const steps = [];
    [...l.newKeys].forEach(k => {
      const info = keyInfo(k);
      const h = info.home;
      let text;
      if (k === ' ') text = 'f j f j ff jj fj jf f j fff jjj f j';
      else if (k === '\n') text = 'f\nj\nff\njj\nfj\njf\n';
      else if (k === '\t') text = 'a\tf\tj\ta\tf\tj\t';
      else if (k === '\b') text = 'fx\bjx\bdx\bkx\bsx\blx\b';
      else if (k === h) text = Array(6).fill(k + k + k).join(' ') + ' ' + Array(6).fill(k).join(' ');
      else text = Array(5).fill(h + k + h).join(' ') + ' ' + Array(4).fill(k + k + k).join(' ') + ' ' + Array(3).fill(h + k).join(' ');
      steps.push({ title: 'Learn ' + capName(k), text, key: k });
    });
    if (l.newKeys.trim().length > 1 && DRILL_UNITS.indexOf(l.unit) >= 0) {
      const homes = [...l.newKeys.trim()].map(k => keyInfo(k).home).join('');
      steps.push({ title: 'Mix', text: window.KB_DRILL(l.newKeys.trim() + homes, 12) });
    }
    steps.push({ title: 'Practice', text: l.text });
    return steps;
  }

  function viewLessonIntro(l) {
    const keys = [...l.newKeys];
    const infos = keys.map(keyInfo);
    const fingers = [...new Set(infos.flatMap(i => i.shiftFinger ? [i.finger, i.shiftFinger] : [i.finger]))];
    const steps = buildSteps(l);
    const homeTip = l.order === 1 ? `<div class="card tip"><h2>Before you start: the home row</h2>
        <p>Put your <b>left</b> fingers on <span class="cap sm">A</span> <span class="cap sm">S</span> <span class="cap sm">D</span> <span class="cap sm">F</span> and your <b>right</b> fingers on <span class="cap sm">J</span> <span class="cap sm">K</span> <span class="cap sm">L</span> <span class="cap sm">;</span>. Rest your thumbs on the space bar.</p>
        <p>Feel the small bumps on <b>F</b> and <b>J</b>: they let you find the home row without looking. After every key, your finger goes back home. Keep your eyes on the screen.</p></div>` : '';
    const shiftTip = l.unit === 'Capitals' ? `<div class="card tip"><h2>How Shift works</h2><p>To type a capital, hold <b>Shift</b> with the little finger of the <b>other</b> hand, press the letter, then let go. Letters on your left hand use <b>Right Shift</b>; letters on your right hand use <b>Left Shift</b>.</p><p><b>Caps Lock</b> (left little finger, next to A) makes every letter a capital until you press it again. If all your letters come out as capitals, press Caps Lock once to turn it off.</p></div>` : '';
    render(`<main class="wrap">${header(l.id + ' - ' + l.title, 'lessons')}
      <p class="muted center">${esc(l.unit)}</p>
      <div class="row center-row">${guideBtn(G.lessonId(l.id), 'Watch this lesson\'s video')} ${guideBtn('guide-05-how-a-lesson-works', 'How lessons work')}</div>
      ${homeTip}${shiftTip}
      ${keys.length ? `<h2>New keys in this lesson</h2>
        <div class="newkeys">${infos.map(i => `<div class="nk f-${i.finger}">
          <span class="cap lg${capName(i.ch).length > 1 ? ' word' : ''}">${esc(capName(i.ch))}</span>
          <div><b>${esc(fingerTitle(i.finger))}</b>${i.shift ? ' <span class="muted">+ Shift</span>' : ''}<p>${esc(i.how)}</p></div></div>`).join('')}</div>`
        : `<p class="note">Review lesson - no new keys. Keep your fingers on the home row and use the right finger for every key. Watch the hands below the keyboard if you are not sure.</p>`}
      <div class="intro-visual">${keyboardHtml()}${handsSvg('big')}</div>
      <h2>Steps</h2>
      <ol class="dots big">${steps.map(st => `<li>${esc(st.title)}</li>`).join('')}</ol>
      <div class="row center-row"><button class="primary" id="startLesson" autofocus>Start lesson</button><span class="muted">or press Enter</span></div>
    </main>`);
    keys.forEach(k => {
      const info = keyInfo(k);
      const el = document.querySelector(`.kb .k[data-k="${CSS.escape(info.key)}"]`);
      if (el) el.classList.add('new');
    });
    lightFingers(document, fingers);
    $('#startLesson').addEventListener('click', () => runLesson(l, steps, 0, { correct: 0, presses: 0, errors: 0, ms: 0, keyStats: {} }));
  }

  function runLesson(l, steps, i, agg) {
    startTyping({
      kind: 'lesson', title: l.id + ' - ' + l.title, text: steps[i].text, lessonId: l.id, steps, stepIndex: i,
      onDone: raw => {
        agg.correct += raw.correct; agg.presses += raw.presses; agg.errors += raw.errors; agg.ms += raw.ms;
        Object.entries(raw.keyStats).forEach(([k, v]) => {
          const a = agg.keyStats[k] || (agg.keyStats[k] = { presses: 0, misses: 0 });
          a.presses += v.presses; a.misses += v.misses;
        });
        const wpm = raw.ms > 0 ? (raw.correct / 5) / (raw.ms / 60000) : 0;
        const acc = raw.presses ? (raw.presses - raw.errors) / raw.presses * 100 : 100;
        if (i + 1 < steps.length) return viewStepDone(l, steps, i, agg, wpm, acc);
        finishLesson(l, agg);
      }
    });
  }

  function viewStepDone(l, steps, i, agg, wpm, acc) {
    const next = steps[i + 1];
    render(`<main class="wrap narrow">${header(l.id + ' - ' + l.title, 'lessons')}
      <ol class="dots">${steps.map((st, j) => `<li class="${j <= i ? 'done' : j === i + 1 ? 'now' : ''}">${esc(st.title)}</li>`).join('')}</ol>
      <div class="card result">
        <p class="level sm">${esc(steps[i].title)} done</p>
        <div class="nums"><div><b>${Math.round(wpm)}</b><span>WPM</span></div><div><b>${Math.round(acc)}%</b><span>accuracy</span></div></div>
        <p>${acc >= 95 ? 'Great accuracy.' : 'Slow down a little and look at the screen, not the keys.'} Next: <b>${esc(next.title)}</b>.</p>
        <div class="row"><button class="primary" id="nextStep" autofocus>Continue</button><button id="redo">Repeat this step</button></div>
      </div></main>`);
    $('#nextStep').addEventListener('click', () => runLesson(l, steps, i + 1, agg));
    $('#redo').addEventListener('click', () => runLesson(l, steps, i, agg));
  }

  function finishLesson(l, agg) {
    const wpm = agg.ms > 0 ? (agg.correct / 5) / (agg.ms / 60000) : 0;
    const acc = agg.presses ? (agg.presses - agg.errors) / agg.presses * 100 : 100;
    const result = {
      profileId: current.id, kind: 'lesson', wpm, accuracy: acc, errors: agg.errors, seconds: Math.round(agg.ms / 1000),
      keyStats: agg.keyStats, lessonId: l.id, title: l.id + ' - ' + l.title, stars: acc >= 97 ? 3 : acc >= 90 ? 2 : 1
    };
    const saved = S.addResult(result);
    viewResult(result, { kind: 'lesson', lessonId: l.id, title: result.title }, saved);
  }

  // Results (FR 2.3, 2.4, 3.5)
  function viewResult(r, o, saved) {
    const rec = r.recommended && LESSONS.find(l => l.id === r.recommended);
    const next = o.lessonId && LESSONS.find(l => l.order === LESSONS.find(x => x.id === o.lessonId).order + 1);
    render(`<main class="wrap narrow">${header(o.kind === 'test' ? 'Your test result' : 'Lesson complete', 'home')}
      <div class="card result">
        ${r.level ? `<p class="muted">${minWords(r.testLength || r.seconds || 60)} test</p><p class="level">${r.level}</p>` : `<p class="stars big" aria-label="${r.stars} stars">${'&#9733;'.repeat(r.stars)}${'&#9734;'.repeat(3 - r.stars)}</p>`}
        <div class="nums"><div><b>${Math.round(r.wpm)}</b><span>WPM</span></div><div><b>${Math.round(r.accuracy)}%</b><span>accuracy</span></div><div><b>${r.errors}</b><span>errors</span></div></div>
        ${rec ? `<p>We recommend starting with <b>${esc(rec.title)}</b> (${esc(rec.unit)}). You can also choose any other lesson.</p>` : ''}
        ${!saved ? '<p class="err">Could not save this result on this computer.</p>' : ''}
        ${o.kind === 'test' ? '<p class="muted">You can take the test again as many times as you like.</p>' : ''}
        <div class="row">
          ${o.kind === 'test' ? '<button data-go="starttest">Take the test again</button>' : ''}
          ${rec ? `<button class="primary" data-lesson="${rec.id}" autofocus>Start ${esc(rec.title)}</button>` : ''}
          ${o.kind === 'lesson' ? `<button class="primary" data-lesson="${o.lessonId}" autofocus>Try again</button>` : ''}
          ${next ? `<button data-lesson="${next.id}">Next: ${esc(next.title)}</button>` : ''}
          ${o.kind === 'drill' ? '<button class="primary" data-go="weak" autofocus>New drill</button>' : ''}
          <button data-go="lessons">All lessons</button>
          <button data-go="home">Home</button>
        </div>
      </div></main>`);
  }

  // Progress (FR 4.2)
  function viewProgress() {
    const res = S.resultsFor(current.id);
    const tests = res.filter(r => r.kind === 'test');
    const first = tests[0];
    const best = tests.reduce((m, r) => (!m || r.wpm > m.wpm ? r : m), null);
    render(`<main class="wrap">${header('My progress', 'home', 'guide-06-progress')}
      ${res.length ? `
      <div class="nums wide">
        <div><b>${first ? Math.round(first.wpm) : '-'}</b><span>first test WPM</span></div>
        <div><b>${best ? Math.round(best.wpm) : '-'}</b><span>best test WPM</span></div>
        <div><b>${Math.round(res.reduce((a, r) => a + r.accuracy, 0) / res.length)}%</b><span>average accuracy</span></div>
        <div><b>${new Set(res.filter(r => r.kind === 'lesson').map(r => r.lessonId)).size}</b><span>lessons completed</span></div>
      </div>
      <div class="card"><h2>Speed and accuracy over time</h2>${chart(res)}</div>
      <div class="card"><h2>History</h2><table><thead><tr><th>Date</th><th>Activity</th><th class="r">WPM</th><th class="r">Accuracy</th><th class="r">Errors</th></tr></thead><tbody>
        ${res.slice().reverse().map(r => `<tr><td>${fmtDate(r.date)}</td><td>${r.kind === 'test' ? 'Placement test - ' + r.level : esc(r.title || 'Lesson')}</td><td class="r">${Math.round(r.wpm)}</td><td class="r">${Math.round(r.accuracy)}%</td><td class="r">${r.errors}</td></tr>`).join('')}
      </tbody></table></div>` : '<p class="note">No results yet. Take the placement test or a lesson to start your history.</p>'}
    </main>`);
  }

  function chart(res) {
    if (res.length < 2) return '<p class="muted">Complete at least two activities to see a chart.</p>';
    const W = 640, H = 220, P = 34;
    const maxW = Math.max(20, ...res.map(r => r.wpm));
    const x = i => P + i * (W - 2 * P) / (res.length - 1);
    const yW = v => H - P - v / maxW * (H - 2 * P);
    const yA = v => H - P - v / 100 * (H - 2 * P);
    const line = (f, key) => res.map((r, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + f(r[key]).toFixed(1)).join(' ');
    return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Speed and accuracy over time">
      <line x1="${P}" y1="${H - P}" x2="${W - P}" y2="${H - P}" class="axis"/>
      <text x="${P}" y="${P - 12}" class="lbl wpm">WPM (max ${Math.round(maxW)})</text>
      <text x="${W - P}" y="${P - 12}" class="lbl acc" text-anchor="end">Accuracy %</text>
      <path d="${line(yA, 'accuracy')}" class="l acc"/>
      <path d="${line(yW, 'wpm')}" class="l wpm"/>
      ${res.map((r, i) => `<circle cx="${x(i)}" cy="${yW(r.wpm)}" r="3.5" class="d wpm"/>`).join('')}
    </svg>`;
  }

  // Weak-key practice (FR 4.3)
  function viewWeak() {
    const weak = S.weakKeys(current.id, 5);
    if (!weak.length) {
      return render(`<main class="wrap narrow">${header('Weak keys', 'home', 'guide-07-weak-keys')}<p class="note">No weak keys yet. Take the test or a few lessons first, then come back.</p><button class="primary" data-go="test">Take the test</button></main>`);
    }
    const keys = weak.map(w => w.key).join('');
    render(`<main class="wrap narrow">${header('Weak keys', 'home', 'guide-07-weak-keys')}
      <div class="card"><p>Your most-missed keys:</p>
      <p class="keys">${weak.map(w => `<span class="cap">${esc(w.key)}</span><small>${Math.round(w.rate * 100)}% missed</small>`).join('')}</p>
      <button class="primary" id="drill" autofocus>Practise these keys</button></div></main>`);
    $('#drill').addEventListener('click', () => {
      const pool = (keys + 'asdfjkl').replace(/[^\x20-\x7e]/g, '');
      startTyping({ kind: 'drill', title: 'Weak-key drill', text: window.KB_DRILL(pool, 24) });
    });
  }

  // Profile management (FR 1.3)
  function viewProfile() {
    render(`<main class="wrap narrow">${header('My profile', 'home', 'guide-08-profile')}
      <form id="rename" class="card"><label>Name<input name="name" value="${esc(current.name)}" maxlength="30" required></label><button class="primary">Save name</button></form>
      <form id="pin" class="card"><label>New 4-digit PIN (leave empty to remove)<input name="pin" inputmode="numeric" pattern="\\d{4}" maxlength="4" autocomplete="off"></label><button class="primary">Save PIN</button></form>
      <div class="card danger"><p>Delete this profile and all its results.</p><button id="del" class="warn">Delete profile</button></div>
      <p id="msg" class="note" role="status" hidden></p></main>`);
    const done = t => { const m = $('#msg'); m.hidden = false; m.textContent = t; };
    $('#rename').addEventListener('submit', e => { e.preventDefault(); S.renameProfile(current, e.target.name.value); done('Name saved.'); });
    $('#pin').addEventListener('submit', async e => { e.preventDefault(); await S.setPin(current, e.target.pin.value); done(e.target.pin.value ? 'PIN saved.' : 'PIN removed.'); e.target.pin.value = ''; });
    $('#del').addEventListener('click', () => confirmBox('Delete ' + current.name + ' and all results? This cannot be undone.', () => { S.deleteProfile(current.id); viewProfiles('Profile deleted.'); }));
  }

  function confirmBox(text, yes) {
    const d = document.createElement('div');
    d.className = 'modal';
    d.innerHTML = `<div class="card"><p>${esc(text)}</p><div class="row"><button class="warn" id="cYes">Yes, delete</button><button id="cNo">Cancel</button></div></div>`;
    document.body.appendChild(d);
    d.querySelector('#cNo').focus();
    d.querySelector('#cNo').onclick = () => d.remove();
    d.querySelector('#cYes').onclick = () => { d.remove(); yes(); };
  }

  // Settings (FR 6.2)
  function viewSettings() {
    const st = S.db.settings;
    render(`<main class="wrap narrow">${header('Settings', 'home', 'guide-09-settings')}
      <form id="set" class="card">
        <label>Text size<select name="textSize">${['small', 'medium', 'large'].map(v => `<option ${st.textSize === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label>Default placement test length (minutes - any number)<input name="testMinutes" type="number" min="0.1" step="any" inputmode="decimal" required value="${fmtMin(st.testSeconds / 60)}"></label>
        <label class="check"><input type="checkbox" name="sound" ${st.sound ? 'checked' : ''}> Sound on mistakes</label>
        <button class="primary">Save settings</button>
      </form></main>`);
    $('#set').addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target;
      Object.assign(st, { textSize: f.textSize.value, testSeconds: parseMinutes(f.testMinutes.value) || st.testSeconds, sound: f.sound.checked });
      S.save(); setTextSize(); viewHome();
    });
  }

  // ---------------- Teacher mode (FR 5.x, 6.1) ----------------
  function viewTeacherGate() {
    if (!S.hasTeacher()) {
      return render(`<main class="wrap narrow">${header('Set up teacher mode', 'profiles', 'guide-10-teacher-mode')}
        <form id="tset" class="card"><p>Choose a teacher PIN (4 to 8 digits). Keep it private: it opens all students' results.</p>
        <label>Teacher PIN<input name="a" type="password" inputmode="numeric" pattern="\\d{4,8}" required autofocus></label>
        <label>Repeat PIN<input name="b" type="password" inputmode="numeric" pattern="\\d{4,8}" required></label>
        <p id="tmsg" class="err" role="alert"></p><button class="primary">Save teacher PIN</button></form></main>`), $('#tset').addEventListener('submit', async e => {
          e.preventDefault();
          if (e.target.a.value !== e.target.b.value) { $('#tmsg').textContent = 'The PINs do not match.'; return; }
          await S.setTeacherPin(e.target.a.value);
          viewTeacher();
        });
    }
    viewPinPrompt('Teacher mode', async pin => {
      const r = await S.verify(S.db.teacher, pin);
      if (r.locked) return `Too many wrong tries. Wait ${r.locked} seconds.`;
      if (!r.ok) return 'Wrong teacher PIN.';
      viewTeacher();
      return '';
    }, 'profiles');
  }

  function summaryRows() {
    return S.db.profiles.map(p => {
      const res = S.resultsFor(p.id);
      const tests = res.filter(r => r.kind === 'test');
      return {
        name: p.name,
        first: tests[0] ? tests[0].level : '',
        latest: tests.length ? tests[tests.length - 1].level : '',
        best: res.length ? Math.round(Math.max(...res.map(r => r.wpm))) : 0,
        acc: res.length ? Math.round(res.reduce((a, r) => a + r.accuracy, 0) / res.length) : 0,
        lessons: new Set(res.filter(r => r.kind === 'lesson').map(r => r.lessonId)).size,
        id: p.id, hasPin: !!p.pinHash
      };
    });
  }

  function viewTeacher(msg) {
    const rows = summaryRows();
    render(`<main class="wrap">${header('Teacher mode', 'profiles', 'guide-10-teacher-mode')}
      ${msg ? `<p class="note">${esc(msg)}</p>` : ''}
      <div class="card"><h2>Class summary (${rows.length} students)</h2>
      ${rows.length ? `<table><thead><tr><th>Student</th><th>First level</th><th>Latest level</th><th class="r">Best WPM</th><th class="r">Avg accuracy</th><th class="r">Lessons</th><th></th></tr></thead><tbody>
      ${rows.map(r => `<tr><td>${esc(r.name)}</td><td>${r.first || '-'}</td><td>${r.latest || '-'}</td><td class="r">${r.best}</td><td class="r">${r.acc}%</td><td class="r">${r.lessons}</td><td>${r.hasPin ? `<button class="small" data-reset="${r.id}">Reset PIN</button>` : ''}</td></tr>`).join('')}
      </tbody></table>` : '<p class="muted">No students on this computer yet.</p>'}</div>
      <div class="row">
        <button class="primary" id="csv">Export results (CSV)</button>
        <button id="bak">Save backup file</button>
        <label class="filebtn">Restore from backup<input type="file" id="res" accept=".json,application/json"></label>
        ${guideBtn('guide-11-backup', 'Backup guide')}
      </div></main>`);
    $('#csv').onclick = () => {
      const head = ['Student', 'First level', 'Latest level', 'Best WPM', 'Average accuracy %', 'Lessons completed'];
      const q = v => '"' + String(v).replace(/"/g, '""') + '"';
      const csv = [head.map(q).join(',')].concat(rows.map(r => [r.name, r.first, r.latest, r.best, r.acc, r.lessons].map(q).join(','))).join('\r\n');
      download('keybridge-class-results-' + new Date().toISOString().slice(0, 10) + '.csv', csv, 'text/csv');
    };
    $('#bak').onclick = () => download('keybridge-backup-' + new Date().toISOString().slice(0, 10) + '.json', S.backupJson(), 'application/json');
    $('#res').onchange = e => {
      const file = e.target.files[0]; if (!file) return;
      const rd = new FileReader();
      rd.onload = () => { try { S.restoreJson(rd.result); viewTeacher('Backup restored.'); } catch (err) { viewTeacher(err.message); } };
      rd.readAsText(file);
    };
    app.querySelectorAll('[data-reset]').forEach(b => b.onclick = async () => {
      const p = S.getProfile(b.dataset.reset); await S.setPin(p, ''); viewTeacher('PIN removed for ' + p.name + '. They can set a new one in My profile.');
    });
  }

  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function viewHelp() {
    render(`<main class="wrap narrow">${header('Help', current ? 'home' : 'profiles')}
      <p>${guideBtn('guide-01-getting-started', 'Watch the getting started video')} <button data-go="guides">All video guides</button></p>
      <div class="card prose">
        <h2>Getting ready</h2><p>Sit up straight with your feet flat. Rest your left fingers on A S D F and your right fingers on J K L ;. Feel the small bumps on F and J. Keep your eyes on the screen, not the keys. Take a short break every 15 minutes.</p>
        <h2>Speed (WPM)</h2><p>Words per minute = correct characters divided by 5, divided by minutes.</p>
        <h2>Accuracy</h2><p>The share of your key presses that were correct. Aim for 95% or more before trying to go faster.</p>
        <h2>Levels</h2><p>Beginner: under 15 WPM. Developing: 15 to 29. Intermediate: 30 to 44. Advanced: 45 or more. If accuracy is under 90%, the level drops by one.</p>
        <h2>Using a phone or tablet</h2><p>KeyBridge works on Android phones and tablets, iPhones and iPads too. Tap the text while typing to open the keyboard. To keep it on your home screen: on Android, use <b>Install app</b> (or the browser menu, then <b>Install app</b>); on iPhone or iPad, tap <b>Share</b>, then <b>Add to Home Screen</b>. A real keyboard is still the best way to learn touch typing.</p>
        <h2>Is anything paid or locked?</h2><p>No. Every lesson and the test are free and open. KeyBridge never needs the internet and never sends your data anywhere.</p>
      </div></main>`);
  }

  // ---------------- Navigation ----------------
  const ROUTES = {
    profiles: () => viewProfiles(), logout: () => viewProfiles(), home: () => viewHome(), lessons: () => viewLessons(),
    progress: () => viewProgress(), weak: () => viewWeak(), profile: () => viewProfile(), settings: () => viewSettings(),
    teacher: () => viewTeacherGate(), help: () => viewHelp(), guides: () => viewGuides(), install: () => doInstall(), hideinstall: () => { S.db.settings.hideInstall = true; S.save(); refreshInstall(); },
    starttest: () => {
      // Custom length chosen but not valid: ask for a number instead of starting.
      const custom = document.querySelector('input[name=testLen][value=custom]:checked');
      if (custom) {
        const sec = parseMinutes($('#customMin').value);
        if (!sec) { $('#lenErr').textContent = 'Type how many minutes you want, for example 10.'; $('#customMin').focus(); return; }
        S.db.settings.testSeconds = sec; S.save();
      }
      ROUTES.test();
    },
    test: () => startTyping({ kind: 'test', title: 'Placement test - ' + minWords(S.db.settings.testSeconds), seconds: S.db.settings.testSeconds, text: window.KB_TEST_BANK[Math.floor(Math.random() * window.KB_TEST_BANK.length)] })
  };
  app.addEventListener('change', e => {
    if (e.target.name === 'testLen' && e.target.value !== 'custom') { S.db.settings.testSeconds = Number(e.target.value); S.save(); const c = $('#customMin'); if (c) c.value = ''; }
    if (e.target.name === 'testLen' && e.target.value === 'custom') { const c = $('#customMin'); if (c) c.focus(); }
  });
  app.addEventListener('focusin', e => {
    // Clicking into the minutes box chooses Custom.
    if (e.target.id === 'customMin') { const radio = document.querySelector('input[name=testLen][value=custom]'); if (radio) radio.checked = true; }
  });
  app.addEventListener('input', e => {
    if (e.target.id !== 'customMin') return;
    const radio = document.querySelector('input[name=testLen][value=custom]');
    if (radio) radio.checked = true;
    const sec = parseMinutes(e.target.value);
    $('#lenErr').textContent = '';
    if (sec) { S.db.settings.testSeconds = sec; S.save(); }
  });
  app.addEventListener('click', e => {
    const gd = e.target.closest('[data-guide]');
    if (gd) return openGuide(gd.dataset.guide);
    const go = e.target.closest('[data-go]');
    if (go) { const r = ROUTES[go.dataset.go]; if (r) r(); return; }
    const open = e.target.closest('[data-open]');
    if (open) return openProfile(open.dataset.open);
    const les = e.target.closest('[data-lesson]');
    if (les) {
      const l = LESSONS.find(x => x.id === les.dataset.lesson);
      if (l) viewLessonIntro(l);
    }
  });

  setTextSize();
  viewProfiles();

  // Web version only: cache the app for offline use (not used in the desktop app or when opened from a folder).
  if (!window.Capacitor && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && /gabrielmugisha\.tech$|github\.io$|^localhost$/.test(location.hostname)) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
