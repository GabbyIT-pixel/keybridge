// KeyBridge local data layer. Everything stays on this computer (NFR 3, NFR 15).
// Prototype storage uses the browser's localStorage; the SRS target is SQLite,
// which can replace this module without changing the rest of the app.
(function () {
  'use strict';

  const KEY = 'keybridge.v1';
  const MAX_FAILS = 5;
  const LOCK_MS = 30 * 1000;

  function empty() {
    return {
      version: 1,
      profiles: [],
      results: [],
      teacher: null,
      settings: { textSize: 'medium', sound: false, testSeconds: 60 }
    };
  }

  let db;
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      db = raw ? Object.assign(empty(), JSON.parse(raw)) : empty();
    } catch (e) {
      db = empty();
    }
    return db;
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
      return true;
    } catch (e) {
      return false;
    }
  }

  function uid(prefix) {
    const a = new Uint8Array(8);
    crypto.getRandomValues(a);
    return prefix + Array.from(a, b => b.toString(16).padStart(2, '0')).join('');
  }

  // ---- PIN hashing (NFR 12): salted SHA-256, repeated. PINs are never stored. ----
  async function hashPin(pin, salt) {
    const enc = new TextEncoder();
    let data = enc.encode(salt + ':' + pin);
    for (let i = 0; i < 2000; i++) {
      data = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    }
    return Array.from(data, b => b.toString(16).padStart(2, '0')).join('');
  }
  function newSalt() {
    return uid('');
  }

  // Shared verify with lockout (NFR 14). `holder` has pinHash, pinSalt, fails, lockUntil.
  async function verify(holder, pin) {
    const now = Date.now();
    if (holder.lockUntil && holder.lockUntil > now) {
      return { ok: false, locked: Math.ceil((holder.lockUntil - now) / 1000) };
    }
    const ok = (await hashPin(pin, holder.pinSalt)) === holder.pinHash;
    if (ok) {
      holder.fails = 0;
      holder.lockUntil = 0;
    } else {
      holder.fails = (holder.fails || 0) + 1;
      if (holder.fails >= MAX_FAILS) {
        holder.fails = 0;
        holder.lockUntil = now + LOCK_MS;
      }
    }
    save();
    return { ok, locked: 0 };
  }

  // ---- Profiles (FR 1.x) ----
  async function createProfile(name, pin) {
    const p = { id: uid('p_'), name: name.trim(), createdAt: new Date().toISOString(), pinHash: null, pinSalt: null, fails: 0, lockUntil: 0 };
    if (pin) {
      p.pinSalt = newSalt();
      p.pinHash = await hashPin(pin, p.pinSalt);
    }
    db.profiles.push(p);
    save();
    return p;
  }
  function getProfile(id) {
    return db.profiles.find(p => p.id === id) || null;
  }
  async function setPin(profile, pin) {
    if (pin) {
      profile.pinSalt = newSalt();
      profile.pinHash = await hashPin(pin, profile.pinSalt);
    } else {
      profile.pinSalt = null;
      profile.pinHash = null;
    }
    profile.fails = 0;
    profile.lockUntil = 0;
    save();
  }
  function renameProfile(profile, name) {
    profile.name = name.trim();
    save();
  }
  function deleteProfile(id) {
    db.profiles = db.profiles.filter(p => p.id !== id);
    db.results = db.results.filter(r => r.profileId !== id);
    save();
  }

  // ---- Results (FR 4.1): saved as soon as an attempt finishes (NFR 8) ----
  function addResult(r) {
    r.id = uid('r_');
    r.date = new Date().toISOString();
    db.results.push(r);
    return save();
  }
  function resultsFor(profileId) {
    return db.results.filter(r => r.profileId === profileId).sort((a, b) => a.date.localeCompare(b.date));
  }

  // Weak keys (FR 4.3): highest miss rate across a profile's results, min 5 presses.
  function weakKeys(profileId, n) {
    const agg = {};
    resultsFor(profileId).forEach(r => {
      Object.entries(r.keyStats || {}).forEach(([k, s]) => {
        const a = agg[k] || (agg[k] = { presses: 0, misses: 0 });
        a.presses += s.presses;
        a.misses += s.misses;
      });
    });
    return Object.entries(agg)
      .filter(([k, s]) => s.presses >= 5 && s.misses > 0 && !/[ \n\t\b]/.test(k))
      .map(([k, s]) => ({ key: k, rate: s.misses / s.presses, misses: s.misses }))
      .sort((a, b) => b.rate - a.rate)
      .slice(0, n || 5);
  }

  // ---- Teacher (FR 5.x) ----
  function hasTeacher() {
    return !!(db.teacher && db.teacher.pinHash);
  }
  async function setTeacherPin(pin) {
    const salt = newSalt();
    db.teacher = { pinSalt: salt, pinHash: await hashPin(pin, salt), fails: 0, lockUntil: 0 };
    save();
  }

  // ---- Backup / restore (FR 6.1) ----
  function backupJson() {
    return JSON.stringify({ app: 'KeyBridge', exportedAt: new Date().toISOString(), data: db }, null, 2);
  }
  function restoreJson(text) {
    const parsed = JSON.parse(text);
    if (!parsed || parsed.app !== 'KeyBridge' || !parsed.data || !Array.isArray(parsed.data.profiles)) {
      throw new Error('This is not a KeyBridge backup file.');
    }
    db = Object.assign(empty(), parsed.data);
    save();
  }

  load();

  window.KB_STORE = {
    get db() { return db; },
    save, verify, createProfile, getProfile, setPin, renameProfile, deleteProfile,
    addResult, resultsFor, weakKeys, hasTeacher, setTeacherPin, backupJson, restoreJson
  };
})();
