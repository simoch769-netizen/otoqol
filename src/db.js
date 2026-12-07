'use strict';
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const crypto = require('crypto');
const passwords = require('./passwords');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_FILE = process.env.DB_FILE || path.join(DATA_DIR, 'otoqol.sqlite');
const KEEP_HISTORY = Number(process.env.KEEP_HISTORY || 200);          // snapshots kept per school
const SNAPSHOT_EVERY_MIN = Number(process.env.SNAPSHOT_EVERY_MIN || 10); // min minutes between auto snapshots

const db = new Database(DB_FILE);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

db.exec(`
CREATE TABLE IF NOT EXISTS schools (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  licence_key TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  token_gen INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS school_data (
  school_id INTEGER PRIMARY KEY REFERENCES schools(id) ON DELETE CASCADE,
  version INTEGER NOT NULL DEFAULT 0,
  data TEXT,
  updated_at TEXT
);
CREATE TABLE IF NOT EXISTS history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  school_id INTEGER NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  data TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_history_school ON history(school_id, id);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  school_id INTEGER NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_exp ON sessions(expires_at);
CREATE TABLE IF NOT EXISTS account_index (
  school_id INTEGER NOT NULL,
  version INTEGER NOT NULL,
  user_id TEXT NOT NULL,
  username TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL,
  disabled INTEGER NOT NULL DEFAULT 0,
  phone TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (school_id, user_id, role)
);
CREATE INDEX IF NOT EXISTS idx_account_username ON account_index(username);
CREATE INDEX IF NOT EXISTS idx_account_phone ON account_index(phone);
CREATE TABLE IF NOT EXISTS account_index_meta (
  school_id INTEGER PRIMARY KEY,
  version INTEGER NOT NULL,
  bytes INTEGER NOT NULL DEFAULT -1
);
`);

// Multi-school signup: status + contact columns (existing schools stay active/inactive).
(function migrateSchools() {
  const cols = new Set(db.prepare('PRAGMA table_info(schools)').all().map(c => c.name));
  const add = (name, sql) => { if (!cols.has(name)) db.exec(sql); };
  add('status', "ALTER TABLE schools ADD COLUMN status TEXT NOT NULL DEFAULT 'active'");
  add('city', 'ALTER TABLE schools ADD COLUMN city TEXT');
  add('contact_name', 'ALTER TABLE schools ADD COLUMN contact_name TEXT');
  add('contact_email', 'ALTER TABLE schools ADD COLUMN contact_email TEXT');
  add('contact_phone', 'ALTER TABLE schools ADD COLUMN contact_phone TEXT');
  add('decided_at', 'ALTER TABLE schools ADD COLUMN decided_at TEXT');
  db.prepare("UPDATE schools SET status = CASE WHEN active = 1 THEN 'active' ELSE 'inactive' END WHERE status IS NULL OR status = ''").run();
  db.exec(`CREATE INDEX IF NOT EXISTS idx_schools_status ON schools(status)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_schools_email ON schools(contact_email)`);
})();

db.exec(`
CREATE TABLE IF NOT EXISTS owner_account (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS owner_setup_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_owner_setup_hash ON owner_setup_tokens(token_hash);
`);

function hashSetupToken(token) {
  return crypto.createHash('sha256').update('otq-setup:' + String(token || '')).digest('hex');
}
function getOwnerAccount() {
  return db.prepare('SELECT username, password_hash, updated_at FROM owner_account WHERE id = 1').get() || null;
}
function setOwnerAccount(username, passwordHash) {
  const un = String(username || '').trim();
  if (!un) throw new Error('invalid_username');
  if (!passwordHash) throw new Error('weak_password');
  db.prepare(`INSERT INTO owner_account(id, username, password_hash, updated_at)
    VALUES (1, ?, ?, datetime('now'))
    ON CONFLICT(id) DO UPDATE SET username=excluded.username, password_hash=excluded.password_hash, updated_at=datetime('now')`).run(un, passwordHash);
  return { username: un };
}
function createSetupToken(token, ttlMs) {
  const hash = hashSetupToken(token);
  const now = Date.now();
  const ttl = (ttlMs === undefined || ttlMs === null || ttlMs === '') ? 3600e3 : Number(ttlMs);
  if (!Number.isFinite(ttl)) throw new Error('invalid_ttl');
  const expires = now + ttl;
  db.prepare('INSERT INTO owner_setup_tokens(token_hash, expires_at, created_at) VALUES (?,?,?)').run(hash, expires, now);
  return { expires_at: expires };
}
function peekSetupToken(token) {
  const hash = hashSetupToken(token);
  const row = db.prepare('SELECT * FROM owner_setup_tokens WHERE token_hash = ? ORDER BY id DESC LIMIT 1').get(hash);
  if (!row) return { ok: false, error: 'invalid_token' };
  if (row.used_at) return { ok: false, error: 'used_token' };
  if (Number(row.expires_at) <= Date.now()) return { ok: false, error: 'expired_token' };
  return { ok: true, id: row.id, expires_at: row.expires_at };
}
function consumeSetupToken(token) {
  const p = peekSetupToken(token);
  if (!p.ok) return p;
  db.prepare('UPDATE owner_setup_tokens SET used_at = ? WHERE id = ?').run(Date.now(), p.id);
  return { ok: true };
}
/** If OWNER_SETUP_TOKEN_HASH is set, arm a 1-hour token starting now, unless this hash was already used or is already live. */
function armSetupTokenFromEnv() {
  const hash = String(process.env.OWNER_SETUP_TOKEN_HASH || '').trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(hash)) return { armed: false };
  if (db.prepare('SELECT 1 FROM owner_setup_tokens WHERE token_hash = ? AND used_at IS NOT NULL').get(hash)) return { armed: false, reason: 'used' };
  if (db.prepare('SELECT 1 FROM owner_setup_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?').get(hash, Date.now())) return { armed: false, reason: 'already_live' };
  const now = Date.now();
  db.prepare('INSERT INTO owner_setup_tokens(token_hash, expires_at, created_at) VALUES (?,?,?)').run(hash, now + 3600e3, now);
  return { armed: true, expires_at: now + 3600e3 };
}

const HISTORY_MAX_BYTES = Number(process.env.HISTORY_MAX_MB || 100) * 1024 * 1024; // per school, protects the disk

const genLicence = () => 'OTQ-' + crypto.randomBytes(8).toString('hex').toUpperCase().match(/.{4}/g).join('-');
const genPassword = () => crypto.randomBytes(6).toString('base64url');
const normCode = c => String(c || '').trim().toLowerCase();

const STATUSES = new Set(['pending', 'active', 'rejected', 'inactive']);
function schoolStatus(s) {
  if (!s) return null;
  const st = String(s.status || '').trim();
  if (STATUSES.has(st)) return st;
  return s.active ? 'active' : 'inactive';
}

const RESERVED_CODES = new Set(['app', 'api', 'owner', 'signup', 'assets', 'admin', 'login', 'healthz', 'www', 'static', 'otoqol', 'config']);
const AR_LATIN = { 'ا':'a','أ':'a','إ':'i','آ':'a','ب':'b','ت':'t','ث':'th','ج':'j','ح':'h','خ':'kh','د':'d','ذ':'dh','ر':'r','ز':'z','س':'s','ش':'sh','ص':'s','ض':'d','ط':'t','ظ':'z','ع':'a','غ':'gh','ف':'f','ق':'q','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','و':'w','ي':'y','ى':'a','ة':'a','ء':'','ئ':'y','ؤ':'w','ﻻ':'la' };

function slugFromName(name) {
  let s = String(name || '').trim().toLowerCase();
  s = [...s].map(ch => (Object.prototype.hasOwnProperty.call(AR_LATIN, ch) ? AR_LATIN[ch] : ch)).join('');
  s = s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32);
  if (!s || s.length < 2) s = 'school';
  if (!/^[a-z0-9]/.test(s)) s = 's' + s;
  return s.slice(0, 32);
}

function isValidCode(code) {
  return /^[a-z0-9][a-z0-9_-]{1,39}$/.test(code) && !RESERVED_CODES.has(code);
}

function allocateCode(name, wanted) {
  let base = wanted != null && String(wanted).trim() !== '' ? normCode(wanted) : slugFromName(name);
  if (!isValidCode(base)) {
    if (wanted != null && String(wanted).trim() !== '') throw new Error('invalid_code');
    base = 'school';
  }
  if (!findSchool(base) && isValidCode(base)) return base;
  if (wanted != null && String(wanted).trim() !== '') throw new Error('code_taken');
  for (let i = 2; i < 1000; i++) {
    const cand = (base.slice(0, 36) + '-' + i).slice(0, 40);
    if (isValidCode(cand) && !findSchool(cand)) return cand;
  }
  const cand = (base.slice(0, 24) + '-' + crypto.randomBytes(3).toString('hex')).slice(0, 40);
  if (!isValidCode(cand) || findSchool(cand)) throw new Error('code_taken');
  return cand;
}

function createSchool({ code, name, password, active, status, city, contact_name, contact_email, contact_phone }) {
  code = normCode(code);
  if (!isValidCode(code)) throw new Error('code must be 2-40 chars: a-z 0-9 _ -');
  const generated = !password;
  password = password || genPassword();
  if (String(password).length < passwords.MIN_NEW_PASSWORD) throw new Error('password must be at least 8 chars');
  const st = STATUSES.has(status) ? status : (active === 0 || active === false ? 'inactive' : 'active');
  const isActive = st === 'active' ? 1 : 0;
  const licence = genLicence();
  const hash = passwords.hash(String(password));
  const tx = db.transaction(() => {
    const r = db.prepare('INSERT INTO schools(code,name,licence_key,password_hash,active,status,city,contact_name,contact_email,contact_phone) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .run(code, name || code, licence, hash, isActive, st, city || null, contact_name || null, contact_email || null, contact_phone || null);
    const id = r.lastInsertRowid;
    db.prepare('INSERT INTO school_data(school_id,version,data,updated_at) VALUES (?,0,NULL,NULL)').run(id);
    reindexSchool(id, null, 0, -1);
    return id;
  });
  const id = tx();
  // only echo the password when it was generated here (never echo one the caller chose)
  return { id, code, name: name || code, licence_key: licence, status: st, active: !!isActive, ...(generated ? { password } : {}) };
}

const findSchool = ident => {
  const s = String(ident || '').trim();
  return db.prepare('SELECT * FROM schools WHERE code = ? COLLATE NOCASE OR licence_key = ? COLLATE NOCASE').get(s, s);
};
const getSchoolById = id => db.prepare('SELECT * FROM schools WHERE id = ?').get(id);
const listSchools = () => db.prepare(`SELECT s.id,s.code,s.name,s.licence_key,s.active,s.status,s.city,s.contact_name,s.contact_email,s.contact_phone,s.created_at,s.decided_at,d.version,d.updated_at,length(d.data) AS bytes
  FROM schools s JOIN school_data d ON d.school_id=s.id ORDER BY CASE s.status WHEN 'pending' THEN 0 WHEN 'active' THEN 1 WHEN 'inactive' THEN 2 ELSE 3 END, s.id`).all();

const findByEmail = email => {
  const e = String(email || '').trim();
  if (!e) return null;
  return db.prepare(`SELECT * FROM schools WHERE contact_email = ? COLLATE NOCASE AND status IN ('pending','active') ORDER BY id`).get(e);
};

function setPassword(ident, password) {
  const s = findSchool(ident); if (!s) throw new Error('school not found');
  const generated = !password;
  password = password || genPassword();
  if (String(password).length < passwords.MIN_NEW_PASSWORD) throw new Error('password must be at least 8 chars');
  // bump token_gen => all existing sessions of this school are revoked
  db.prepare('UPDATE schools SET password_hash=?, token_gen=token_gen+1 WHERE id=?').run(passwords.hash(String(password)), s.id);
  return { code: s.code, ...(generated ? { password } : { password_changed: true }) };
}
function setActive(ident, active) {
  const s = findSchool(ident); if (!s) throw new Error('school not found');
  const st = active ? 'active' : 'inactive';
  db.prepare("UPDATE schools SET active=?, status=?, decided_at=datetime('now'), token_gen=token_gen+1 WHERE id=?").run(active ? 1 : 0, st, s.id);
  return { code: s.code, active: !!active, status: st };
}

function setStatus(ident, status) {
  const s = findSchool(ident); if (!s) throw new Error('school not found');
  if (!STATUSES.has(status)) throw new Error('invalid_status');
  const active = status === 'active' ? 1 : 0;
  db.prepare("UPDATE schools SET status=?, active=?, decided_at=datetime('now'), token_gen=token_gen+1 WHERE id=?").run(status, active, s.id);
  return { code: s.code, status, active: !!active };
}
function checkPassword(school, password) {
  if (!school || !school.password_hash) {
    passwords.compare(password, null);
    return false;
  }
  const plain = String(password || '');
  const ok = passwords.compare(plain, school.password_hash);
  if (ok && school.id != null && passwords.roundsOf(school.password_hash) < passwords.BCRYPT_ROUNDS) {
    const hashed = passwords.hash(plain);
    db.prepare('UPDATE schools SET password_hash=? WHERE id=?').run(hashed, school.id);
    school.password_hash = hashed;
  }
  return ok;
}

const getData = schoolId => db.prepare('SELECT version,data,updated_at FROM school_data WHERE school_id=?').get(schoolId);
const getVersion = schoolId => db.prepare('SELECT version,updated_at,data IS NULL AS empty FROM school_data WHERE school_id=?').get(schoolId);

const normUsername = v => String(v == null ? '' : v).trim()
  .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .toLowerCase();

function parseSchoolJson(schoolId) {
  const d = getData(schoolId);
  if (!d || d.data == null) return null;
  try { return JSON.parse(d.data); } catch (e) { return null; }
}
function accountsInSchoolData(data, school) {
  const out = [];
  if (!data) return out;
  const add = (list, fallbackRole) => {
    for (const x of (list || [])) {
      if (!x || typeof x !== 'object') continue;
      const username = normUsername(x.username);
      if (!username) continue;
      out.push({
        school, schoolId: school && school.id, code: school && school.code,
        id: x.id, role: fallbackRole || x.role || 'secretary',
        rec: x, username, disabled: !!(x.active === false || x.disabled === true),
      });
    }
  };
  add(data.users);
  add(data.monitors, 'monitor');
  add(data.portalUsers, 'student');
  return out;
}
function schoolPublic(s) {
  if (!s) return s;
  return {
    id: s.id, code: s.code, name: s.name, licence_key: s.licence_key,
    active: s.active, status: s.status, city: s.city,
    contact_name: s.contact_name, contact_email: s.contact_email, contact_phone: s.contact_phone,
    token_gen: s.token_gen, created_at: s.created_at, decided_at: s.decided_at,
  };
}

function canonicalPhone(raw) {
  return require('./portal').canonicalPhone(raw);
}

/** Rebuild the login index for one school. Safe to call inside an open write transaction. */
function reindexSchool(schoolId, data, version, bytes) {
  db.prepare('DELETE FROM account_index WHERE school_id=?').run(schoolId);
  const insert = db.prepare('INSERT OR REPLACE INTO account_index(school_id, version, user_id, username, role, disabled, phone) VALUES (?,?,?,?,?,?,?)');
  if (data && typeof data === 'object') {
    const add = (list, roleOf) => {
      for (const x of list || []) {
        if (!x || typeof x !== 'object' || x.id == null) continue;
        const username = normUsername(x.username);
        const role = roleOf(x);
        const disabled = (x.active === false || x.disabled === true) ? 1 : 0;
        let phone = '';
        if (role === 'student' && x.activatedAt && !disabled) {
          const c = (data.candidates || []).find(y => y && y.id === x.cid);
          phone = canonicalPhone(c && c.phone) || '';
        }
        if (!username && !phone) continue;
        insert.run(schoolId, version, String(x.id), username || '', role, disabled, phone);
      }
    };
    add(data.users, x => (x.role === 'manager' || x.role === 'secretary') ? x.role : (x.role || 'secretary'));
    add(data.monitors, () => 'monitor');
    add(data.portalUsers, () => 'student');
  }
  const size = bytes == null ? -1 : bytes;
  db.prepare(`INSERT INTO account_index_meta(school_id, version, bytes) VALUES (?, ?, ?)
    ON CONFLICT(school_id) DO UPDATE SET version=excluded.version, bytes=excluded.bytes`).run(schoolId, version, size);
}

/** Parse a school only when its saved JSON changed since the last index. */
function refreshAccountIndex() {
  const stale = db.prepare(`SELECT d.school_id AS id, d.version AS version, d.data AS data, length(d.data) AS bytes
    FROM school_data d
    LEFT JOIN account_index_meta m ON m.school_id = d.school_id
    WHERE m.school_id IS NULL OR m.version != d.version OR ifnull(m.bytes, -1) != ifnull(length(d.data), -1)`).all();
  if (!stale.length) return;
  const tx = db.transaction(rows => {
    for (const row of rows) {
      let data = null;
      if (row.data != null) { try { data = JSON.parse(row.data); } catch (e) { data = null; } }
      reindexSchool(row.id, data, row.version, row.bytes == null ? -1 : row.bytes);
    }
  });
  tx(stale);
}

function findAccountsByUsername(username) {
  const un = normUsername(username);
  if (!un) return [];
  refreshAccountIndex();
  const ids = db.prepare('SELECT DISTINCT school_id FROM account_index WHERE username = ?').all(un);
  const hits = [];
  for (const row of ids) {
    const s = getSchoolById(row.school_id);
    if (!s) continue;
    const data = parseSchoolJson(s.id);
    for (const a of accountsInSchoolData(data, schoolPublic(s))) {
      if (a.username === un) hits.push(a);
    }
  }
  return hits;
}

/** Activated student portal accounts whose candidate phone matches. Only those schools are read. */
function findPortalAccountsByPhone(canon) {
  if (!canon) return [];
  refreshAccountIndex();
  const ids = db.prepare(`SELECT DISTINCT school_id FROM account_index WHERE phone = ? AND role = 'student' AND disabled = 0`).all(canon);
  const out = [];
  for (const row of ids) {
    const s = getSchoolById(row.school_id);
    if (!s) continue;
    const data = parseSchoolJson(s.id);
    if (!data) continue;
    for (const u of data.portalUsers || []) {
      if (!u || u.active === false || u.disabled === true || !u.activatedAt) continue;
      const c = (data.candidates || []).find(x => x && x.id === u.cid);
      if (!c || canonicalPhone(c.phone) !== canon) continue;
      out.push({ school: schoolPublic(s), data, rec: u, cid: u.cid, candidate: c });
    }
  }
  return out;
}
function usernameTaken(username, except = {}) {
  const un = normUsername(username);
  if (!un) return false;
  return findAccountsByUsername(un).some(a => a.schoolId !== except.schoolId);
}
/** True if `data` has a duplicate username inside itself, or one already used by another school. */
function usernameConflict(data, schoolId) {
  const seen = new Set();
  for (const a of accountsInSchoolData(data, { id: schoolId })) {
    if (seen.has(a.username)) return true;
    seen.add(a.username);
  }
  for (const un of seen) if (usernameTaken(un, { schoolId })) return true;
  return false;
}
function listDuplicateUsernames() {
  const map = new Map();
  for (const s of listSchools()) {
    for (const a of accountsInSchoolData(parseSchoolJson(s.id), s)) {
      if (!map.has(a.username)) map.set(a.username, []);
      map.get(a.username).push({ code: s.code, schoolId: s.id, name: s.name, role: a.role, id: a.id, disabled: a.disabled });
    }
  }
  return [...map.entries()].filter(([, acc]) => acc.length > 1).map(([username, accounts]) => ({ username, accounts }));
}

// server-side sessions (so logout really ends a token)
const addSession = (id, schoolId, expiresAt) => db.prepare('INSERT INTO sessions(id,school_id,expires_at) VALUES (?,?,?)').run(id, schoolId, expiresAt);
const hasSession = id => !!db.prepare('SELECT 1 FROM sessions WHERE id=? AND expires_at>?').get(id, Date.now());
const delSession = id => db.prepare('DELETE FROM sessions WHERE id=?').run(id);
const purgeSessions = () => db.prepare('DELETE FROM sessions WHERE expires_at<=?').run(Date.now());

function snapshot(schoolId, reason, force) {
  const cur = getData(schoolId);
  if (!cur || cur.data == null) return false;
  if (!force) {
    const last = db.prepare('SELECT created_at FROM history WHERE school_id=? ORDER BY id DESC LIMIT 1').get(schoolId);
    if (last && (Date.now() - Date.parse(last.created_at + 'Z')) < SNAPSHOT_EVERY_MIN * 60000) return false;
  }
  db.prepare('INSERT INTO history(school_id,version,data,reason) VALUES (?,?,?,?)').run(schoolId, cur.version, cur.data, reason);
  db.prepare(`DELETE FROM history WHERE school_id=? AND id NOT IN (SELECT id FROM history WHERE school_id=? ORDER BY id DESC LIMIT ?)`).run(schoolId, schoolId, KEEP_HISTORY);
  // and cap the total size of the snapshots (newest kept first)
  const rows = db.prepare('SELECT id,length(data) AS b FROM history WHERE school_id=? ORDER BY id DESC').all(schoolId);
  let tot = 0; const drop = [];
  rows.forEach((r, i) => { tot += r.b; if (i > 0 && tot > HISTORY_MAX_BYTES) drop.push(r.id); });
  if (drop.length) db.prepare(`DELETE FROM history WHERE id IN (${drop.map(() => '?').join(',')})`).run(...drop);
  return true;
}

/** Optimistic-concurrency write. Returns {ok, version} or {ok:false, version:current} */
const putData = db.transaction((schoolId, baseVersion, dataStr, reason = 'auto') => {
  const cur = getData(schoolId);
  if (baseVersion !== null && cur.version !== baseVersion) return { ok: false, version: cur.version };
  snapshot(schoolId, reason, reason !== 'auto');
  const v = cur.version + 1;
  db.prepare("UPDATE school_data SET version=?, data=?, updated_at=datetime('now') WHERE school_id=?").run(v, dataStr, schoolId);
  let parsed = null;
  if (dataStr != null) { try { parsed = JSON.parse(dataStr); } catch (e) { parsed = null; } }
  reindexSchool(schoolId, parsed, v, dataStr == null ? -1 : String(dataStr).length);
  return { ok: true, version: v };
});

const listHistory = schoolId => db.prepare('SELECT id,version,reason,created_at,length(data) AS bytes FROM history WHERE school_id=? ORDER BY id DESC').all(schoolId);
const getHistory = (schoolId, hid) => db.prepare('SELECT * FROM history WHERE school_id=? AND id=?').get(schoolId, hid);

function defaultSchoolCode() {
  return normCode(process.env.DEFAULT_SCHOOL_CODE || process.env.SEED_SCHOOL_CODE || 'demo');
}
function isProtectedSchool(s) {
  return !!(s && normCode(s.code) === defaultSchoolCode());
}
function schoolNameMatches(typed, name) {
  const n = v => String(v == null ? '' : v).trim().replace(/\s+/g, ' ').toLowerCase();
  const a = n(typed), b = n(name);
  return a !== '' && a === b;
}
/** Permanently delete a school and all of its data, history, and sessions. Usernames become free. */
function deleteSchool(s) {
  if (!s || s.id == null) throw new Error('school_not_found');
  if (isProtectedSchool(s)) throw new Error('protected_school');
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM sessions WHERE school_id=?').run(s.id);
    db.prepare('DELETE FROM history WHERE school_id=?').run(s.id);
    db.prepare('DELETE FROM account_index WHERE school_id=?').run(s.id);
    db.prepare('DELETE FROM account_index_meta WHERE school_id=?').run(s.id);
    db.prepare('DELETE FROM school_data WHERE school_id=?').run(s.id);
    const r = db.prepare('DELETE FROM schools WHERE id=?').run(s.id);
    if (!r.changes) throw new Error('school_not_found');
  });
  tx();
  return { ok: true, id: s.id, code: s.code, name: s.name };
}

async function backupFile(dest) { await db.backup(dest); return dest; }

module.exports = { db, DB_FILE, DATA_DIR, createSchool, findSchool, getSchoolById, listSchools, findByEmail, setPassword, setActive, setStatus, schoolStatus,
  checkPassword, getData, getVersion, putData, addSession, hasSession, delSession, purgeSessions, snapshot, listHistory, getHistory, backupFile, normCode,
  allocateCode, slugFromName, isValidCode, RESERVED_CODES, STATUSES,
  getOwnerAccount, setOwnerAccount, hashSetupToken, createSetupToken, peekSetupToken, consumeSetupToken, armSetupTokenFromEnv,
  normUsername, parseSchoolJson, accountsInSchoolData, findAccountsByUsername, findPortalAccountsByPhone, usernameTaken, usernameConflict, listDuplicateUsernames,
  defaultSchoolCode, isProtectedSchool, schoolNameMatches, deleteSchool };
