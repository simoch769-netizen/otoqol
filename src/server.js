'use strict';
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const store = require('./db');
const mail = require('./mail');
const onboard = require('./onboard');
const narsa = require('../public/narsa-docs.js');
const portal = require('./portal');
const dues = require('./dues');
const templates = require('./templates');
const tasks = require('./tasks');
const hours = require('./hours');
const caisse = require('./caisse');
const docs = require('./docs');
const staff = require('./staff');
const passwords = require('./passwords');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const PROD = process.env.NODE_ENV === 'production';
const MAX_BODY = process.env.MAX_BODY || '15mb';
const SESSION_DAYS = Number(process.env.SESSION_DAYS || 30);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const CORS_ORIGINS = (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
passwords.assertProductionSecret();
let JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  if (PROD) { console.error('JWT_SECRET is required in production'); process.exit(1); }
  // dev: a random secret kept next to the DB (never a predictable one)
  const f = path.join(store.DATA_DIR, '.jwt_secret');
  try { JWT_SECRET = require('fs').readFileSync(f, 'utf8').trim(); } catch (e) {}
  if (!passwords.secretOk(JWT_SECRET)) { JWT_SECRET = crypto.randomBytes(48).toString('hex'); require('fs').writeFileSync(f, JWT_SECRET, { mode: 0o600 }); }
  console.warn('[warn] JWT_SECRET not set — using a random dev secret from ' + f);
}
const COOKIE = 'otq_sess';
const MIN_NEW_PASSWORD = passwords.MIN_NEW_PASSWORD;

const app = express();
app.disable('x-powered-by');
// "1" must be the NUMBER 1 (= trust one proxy hop, e.g. Railway's edge). As a string Express reads it as an IP address,
// so every visitor looked like the proxy and shared one rate-limit bucket.
const TP = process.env.TRUST_PROXY;
if (TP) app.set('trust proxy', TP === 'true' ? 1 : /^\d+$/.test(TP) ? Number(TP) : TP);

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      // Scripts are external files. No inline scripts and no eval.
      'script-src': ["'self'", 'https://accounts.google.com'],
      'script-src-attr': ["'none'"],
      'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
      'img-src': ["'self'", 'data:', 'blob:'],
      'connect-src': ["'self'", 'https://accounts.google.com', 'https://www.googleapis.com', 'https://oauth2.googleapis.com'],
      'frame-src': ["'self'", 'https://accounts.google.com'],
      'frame-ancestors': ["'none'"],
      'upgrade-insecure-requests': PROD ? [] : null,
    },
  },
  crossOriginEmbedderPolicy: false,
  frameguard: { action: 'deny' },
  strictTransportSecurity: PROD ? { maxAge: 31536000, includeSubDomains: true } : false,
}));
app.use((req, res, next) => { res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()'); next(); });
app.use(cors({
  origin: (origin, cb) => cb(null, !origin || CORS_ORIGINS.includes(origin)),
  credentials: true,
}));
app.use(cookieParser());
// Full-school saves are large. Everything else, including login, stays small so an anonymous request cannot force a 15MB parse.
const jsonLarge = express.json({ limit: MAX_BODY });
const jsonSmall = express.json({ limit: process.env.MAX_JSON || '256kb' });
app.use((req, res, next) => {
  const large = req.method === 'PUT' && (req.path === '/api/db' || /^\/api\/admin\/schools\/[^/]+\/import$/.test(req.path));
  return (large ? jsonLarge : jsonSmall)(req, res, next);
});

const apiLimiter = rateLimit({ windowMs: 60_000, limit: Number(process.env.RATE_PER_MIN || 240), standardHeaders: 'draft-7', legacyHeaders: false });
const loginLimiter = rateLimit({ windowMs: 15 * 60_000, skipSuccessfulRequests: true, limit: Number(process.env.LOGIN_PER_15MIN || 10), standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: 'too_many_attempts' } });
// second limiter per account (username), across all IPs: slows distributed guessing of short in-app passwords
const accountLimiter = rateLimit({ windowMs: 15 * 60_000, skipSuccessfulRequests: true, limit: Number(process.env.LOGIN_PER_ACCOUNT_15MIN || 30), standardHeaders: false, legacyHeaders: false,
  keyGenerator: req => {
    const body = req.body || {};
    if (typeof body.phone === 'string' && body.phone.trim()) {
      const canon = portal.canonicalPhone(body.phone);
      return 'acct:' + (canon || ('raw:' + String(body.phone).replace(/\D/g, '').slice(0, 20)));
    }
    return 'acct:' + String(body.username || '').trim().toLowerCase().slice(0, 100);
  },
  validate: { keyGeneratorIpFallback: false }, message: { error: 'too_many_attempts' } });
app.use('/api', apiLimiter);

// CSRF guard: every state-changing /api call must carry this header (browsers can't send it cross-site without CORS approval)
app.use('/api', (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('X-Otoqol') !== '1' && !req.get('Authorization')) return res.status(403).json({ error: 'missing_header' });
  next();
});

const JWT_OPTS = { algorithm: 'HS256', issuer: 'otoqol', audience: 'otoqol-app' };
/** Issue a token + a server-side session row (so logout really ends it). */
function sign(s, u) {
  const jti = crypto.randomBytes(18).toString('base64url');
  store.addSession(jti, s.id, Date.now() + SESSION_DAYS * 864e5);
  return jwt.sign(u ? { sid: s.id, gen: s.token_gen, u } : { sid: s.id, gen: s.token_gen }, JWT_SECRET, { ...JWT_OPTS, expiresIn: SESSION_DAYS + 'd', jwtid: jti });
}
const cookieOpts = { httpOnly: true, sameSite: 'strict', secure: PROD && process.env.COOKIE_SECURE !== 'false', maxAge: SESSION_DAYS * 864e5, path: '/' };
const clearCookie = res => res.clearCookie(COOKIE, { ...cookieOpts, maxAge: undefined });
const tokenOf = req => { const h = req.get('Authorization') || ''; return req.cookies[COOKIE] || (h.startsWith('Bearer ') ? h.slice(7) : ''); };
const verifyTok = tok => jwt.verify(tok, JWT_SECRET, { algorithms: ['HS256'], issuer: JWT_OPTS.issuer, audience: JWT_OPTS.audience });

function auth(req, res, next) {
  const tok = tokenOf(req);
  if (!tok) return res.status(401).json({ error: 'not_logged_in' });
  let p;
  try { p = verifyTok(tok); } catch (e) { return res.status(401).json({ error: 'bad_session' }); }
  if (!p.jti || !store.hasSession(p.jti)) { clearCookie(res); return res.status(401).json({ error: 'session_revoked' }); }
  const s = store.getSchoolById(p.sid);
  if (!s || s.token_gen !== p.gen) { clearCookie(res); return res.status(401).json({ error: 'session_revoked' }); }
  if (!s.active) return res.status(403).json({ error: 'school_inactive' });
  req.school = s; req.jti = p.jti; req.appUser = p.u || null;
  // the app user must still exist with the same password; its CURRENT role is used (not the one in the token)
  if (req.appUser) {
    const cur = currentAppUser(cachedData(s.id), req.appUser);
    if (!cur) { store.delSession(p.jti); clearCookie(res); return res.status(401).json({ error: 'user_changed' }); }
    req.role = cur.role;
  } else req.role = 'owner'; // legacy /api/login session = school password = owner
  next();
}
const pub = s => ({ id: s.id, code: s.code, name: s.name });

// ---------- school auth ----------
app.post('/api/login', loginLimiter, (req, res) => {
  const { school, password } = req.body || {};
  if (typeof school !== 'string' || typeof password !== 'string' || school.length > 100 || password.length > 200)
    return res.status(400).json({ error: 'bad_request' });
  const s = store.findSchool(school);
  // always run bcrypt to keep timing similar
  const ok = s ? store.checkPassword(s, password) : (passwords.compare(password, null), false);
  if (!s || !ok) return res.status(401).json({ error: 'bad_credentials' });
  const blocked = onboard.statusError(s, store);
  if (blocked) return res.status(403).json({ error: blocked });
  const token = sign(s, null);
  res.cookie(COOKIE, token, cookieOpts);
  res.json({ school: pub(s), token: req.body.wantToken ? token : undefined });
});
// ---------- single sign-in: username + password (school is resolved automatically) ----------
// Same normalisation as the app's own login(): trim, Arabic-Indic digits -> 0-9, username case-insensitive.
const nz = v => String(v == null ? '' : v).trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const pwTag = stored => crypto.createHash('sha256').update('otq:' + String(stored == null ? '' : stored)).digest('base64url').slice(0, 12);
const isOff = x => x && (x.active === false || x.disabled === true);
const isHash = v => typeof v === 'string' && /^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/.test(v);
// bcrypt results are memoised (hash + typed password) so a burst of requests doesn't block the event loop
const memo = new Map();
function pwMatches(stored, typed) {
  const t = nz(typed);
  if (!isHash(stored)) {
    passwords.compare(t || 'x', null);                                  // same cost when the account is still plain text
    return nz(stored) === t && t !== '';                                 // legacy plain text (migrated on sign-in)
  }
  const k = crypto.createHash('sha256').update(stored + '\0' + t).digest('base64');
  if (memo.has(k)) return memo.get(k);
  const ok = passwords.compare(t, stored);
  if (memo.size > 5000) memo.clear(); memo.set(k, ok); return ok;
}
const hashPw = plain => passwords.hash(nz(plain));
function parseData(schoolId) {
  const d = store.getData(schoolId);
  if (!d || d.data == null) return null;
  try { return JSON.parse(d.data); } catch (e) { return null; }
}
// parsed data cached per school and version (only re-read when the version changes)
const dataCache = new Map();
function cachedData(schoolId) {
  const v = store.getVersion(schoolId); if (!v) return null;
  const c = dataCache.get(schoolId);
  if (c && c.version === v.version) return c.data;
  const data = v.empty ? null : parseData(schoolId);
  dataCache.set(schoolId, { version: v.version, data }); return data;
}
/** Find the in-app account the app itself would accept (users first, then monitors). */
function findAppUser(data, username, password) {
  if (!data) return null;
  const un = nz(username).toLowerCase();
  const pick = (list, role) => {
    const x = (list || []).find(y => y && typeof y === 'object' && nz(y.username).toLowerCase() === un && !isOff(y));
    return x ? { rec: x, role: role || x.role } : null;
  };
  const cands = [pick(data.users), pick(data.monitors, 'monitor')].filter(Boolean);
  for (const c of cands) if (pwMatches(c.rec.password, password)) return { id: c.rec.id, name: c.rec.name, role: c.role, rec: c.rec, cid: c.rec.cid };
  if (!cands.length) passwords.compare(nz(password), null); // same cost whether the username exists or not
  return null;
}
const hasUsername = (data, un) => !!data && [...(data.users || []), ...(data.monitors || []), ...(data.portalUsers || [])].some(x => x && nz(x.username).toLowerCase() === un);
/** The session's app user as it is NOW in the data (null if removed, disabled or password changed). */
function currentAppUser(data, u) {
  if (!data) return u.id === 'u1' && u.owner ? { role: 'manager' } : null;  // fresh school: only the setup owner
  if (u.role === 'student') {
    const x = (data.portalUsers || []).find(y => y && y.id === u.id);
    if (!x || isOff(x) || !x.activatedAt) return null;
    if (pwTag(x.password) !== u.tag) return null;
    return { role: 'student', cid: x.cid };
  }
  const list = u.role === 'monitor' ? (data.monitors || []) : (data.users || []);
  const x = list.find(y => y && y.id === u.id);
  if (!x || isOff(x)) return null;
  if (!u.owner && pwTag(x.password) !== u.tag) return null;
  return { role: u.role === 'monitor' ? 'monitor' : (x.role || 'secretary') };
}
/** Hash every plain-text in-app password; keep stored hashes for blank/unchanged ones.
 *  A different new password shorter than MIN_NEW_PASSWORD is rejected. The same short password is still accepted. */
function securePasswords(data, stored) {
  let changed = false;
  for (const k of ['users', 'monitors', 'portalUsers']) {
    const old = new Map(((stored && stored[k]) || []).filter(x => x && typeof x === 'object').map(x => [x.id, x]));
    for (const x of (data[k] || [])) {
      if (!x || typeof x !== 'object') continue;
      const o = old.get(x.id);
      const pw = x.password;
      if (pw == null || pw === '') { if (o && o.password) { x.password = o.password; } continue; }   // blank = unchanged
      if (typeof pw !== 'string') { x.password = String(pw); }
      if (isHash(x.password)) continue;
      if (o && isHash(o.password) && pwMatches(o.password, x.password)) { x.password = o.password; continue; } // same password, keep hash
      if (o && !isHash(o.password) && nz(o.password) === nz(x.password)) { x.password = hashPw(x.password); changed = true; continue; } // legacy plain text, even if short
      if (nz(x.password).length < MIN_NEW_PASSWORD) return { changed: false, error: 'weak_password' };
      x.password = hashPw(x.password); changed = true;
    }
  }
  return { changed, error: '' };
}
const redact = data => {
  if (!data) return data;
  const strip = list => Array.isArray(list) ? list.map(x => (x && typeof x === 'object') ? { ...x, password: '' } : x) : list;
  const out = { ...data, users: strip(data.users), monitors: strip(data.monitors), portalUsers: strip(data.portalUsers) };
  delete out.portalInvites;
  return out;
};
/** The deployment's school: DEFAULT_SCHOOL_CODE, else SEED_SCHOOL_CODE, else the first active school. */
function defaultSchool() {
  const code = process.env.DEFAULT_SCHOOL_CODE || process.env.SEED_SCHOOL_CODE;
  if (code) return store.findSchool(code);
  return store.db.prepare('SELECT * FROM schools WHERE active = 1 ORDER BY id LIMIT 1').get();
}
const pubUser = u => u && ({ id: u.id, name: u.name, role: u.role, cid: u.cid || undefined });

function finishSignin(res, s, user, setup) {
  res.cookie(COOKIE, sign(s, user), cookieOpts);
  res.json({ school: pub(s), user: pubUser(user), setup: !!setup });
}
function migratePlainPasswords(s, data, username, password) {
  const user = findAppUser(data, username, password);
  if (!user || isHash(user.rec.password)) return { data, user };
  const cur = store.getData(s.id);
  const secured = securePasswords(data, JSON.parse(cur.data));
  if (secured.changed) store.putData(s.id, null, JSON.stringify(data), 'before-password-hashing');
  data = parseData(s.id);
  return { data, user: findAppUser(data, username, password) };
}
function sessionUser(found) {
  return { id: found.id, name: found.name, role: found.role, tag: pwTag(found.rec.password), cid: found.cid || found.rec && found.rec.cid };
}
/** Re-hash an old bcrypt cost the next time that password is used. Other devices for that person sign in again. */
function hardenStoredPassword(schoolId, role, userId, plain, stored) {
  if (!isHash(stored) || passwords.roundsOf(stored) >= passwords.BCRYPT_ROUNDS) return stored;
  const hashed = hashPw(plain);
  return updateAccountPassword(schoolId, role, userId, hashed) ? hashed : stored;
}

function findPortalAccountsByPhone(canon) {
  return store.findPortalAccountsByPhone(canon);
}
function migrateStudentHit(hit) {
  if (!hit || isHash(hit.rec.password)) return hit;
  const cur = store.getData(hit.school.id);
  const data = parseData(hit.school.id);
  const secured = data && cur && cur.data != null ? securePasswords(data, JSON.parse(cur.data)) : null;
  if (secured && secured.changed) {
    store.putData(hit.school.id, null, JSON.stringify(data), 'before-password-hashing');
    dataCache.delete(hit.school.id);
    bodyCache.delete(hit.school.id);
  }
  const fresh = parseData(hit.school.id);
  const rec = fresh && (fresh.portalUsers || []).find(x => x && x.id === hit.rec.id);
  if (!rec) return null;
  return Object.assign({}, hit, { data: fresh, rec });
}
/** Student portal: phone + password only. Same error whether the number is unknown or the password is wrong. */
function studentPhoneSignin(req, res) {
  const body = req.body || {};
  const phone = body.phone;
  const password = body.password;
  if (typeof phone !== 'string' || typeof password !== 'string' || !phone.trim() || !password || phone.length > 40 || password.length > 200)
    return res.status(400).json({ error: 'bad_request' });
  const canon = portal.canonicalPhone(phone);
  if (!canon) {
    passwords.compare(nz(password), null);
    return res.status(401).json({ error: 'bad_credentials' });
  }
  const hits = findPortalAccountsByPhone(canon);
  if (!hits.length) {
    passwords.compare(nz(password), null);
    return res.status(401).json({ error: 'bad_credentials' });
  }
  const matched = hits.filter(h => pwMatches(h.rec.password, password));
  if (!matched.length) return res.status(401).json({ error: 'bad_credentials' });
  const usable = matched.filter(h => !onboard.statusError(h.school, store) && portal.portalEnabled(h.data && h.data.settings));
  let picked = usable;
  if (body.schoolId != null && body.schoolId !== '') picked = picked.filter(h => h.school.id === Number(body.schoolId));
  if (body.accountId != null && body.accountId !== '') picked = picked.filter(h => String(h.rec.id) === String(body.accountId));
  if (!picked.length) {
    if (matched.length === 1 && !(body.schoolId != null && body.schoolId !== '' && Number(body.schoolId) !== matched[0].school.id)) {
      const blocked = onboard.statusError(matched[0].school, store);
      if (blocked) return res.status(403).json({ error: blocked });
      return res.status(403).json({ error: 'portal_disabled' });
    }
    return res.status(401).json({ error: 'bad_credentials' });
  }
  if (picked.length > 1) {
    return res.json({
      chooseSchool: true,
      schools: picked.map(h => ({
        id: h.school.id,
        accountId: h.rec.id,
        name: (h.data.settings && h.data.settings.school) || h.school.name,
        student: h.rec.name || (h.candidate && h.candidate.name) || '',
      })),
    });
  }
  const hit = migrateStudentHit(picked[0]);
  if (!hit) return res.status(500).json({ error: 'server_error' });
  hit.rec.password = hardenStoredPassword(hit.school.id, 'student', hit.rec.id, password, hit.rec.password);
  const user = { id: hit.rec.id, name: hit.rec.name || (hit.candidate && hit.candidate.name) || '', role: 'student', rec: hit.rec, cid: hit.rec.cid };
  return finishSignin(res, hit.school, sessionUser(user), false);
}

app.post('/api/signin', loginLimiter, accountLimiter, (req, res) => {
  if (typeof (req.body || {}).phone === 'string' && String(req.body.phone).trim()) return studentPhoneSignin(req, res);
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string' ||
      !username.trim() || !password || username.length > 100 || password.length > 200)
    return res.status(400).json({ error: 'bad_request' });
  const hits = store.findAccountsByUsername(username).filter(a => !a.disabled && a.role !== 'student');
  if (hits.length) {
    const matched = hits.filter(h => pwMatches(h.rec.password, password));
    if (matched.length > 1) return res.status(400).json({ error: 'ambiguous_login' });
    if (matched.length === 1) {
      const s = store.getSchoolById(matched[0].schoolId);
      const blocked = onboard.statusError(s, store);
      if (blocked) return res.status(403).json({ error: blocked });
      let data = parseData(s.id);
      const mig = migratePlainPasswords(s, data, username, password);
      if (!mig.user) return res.status(500).json({ error: 'server_error' });
      if (mig.user.role === 'student') {
        if (!portal.portalEnabled(mig.data && mig.data.settings) || !mig.user.rec.activatedAt)
          return res.status(403).json({ error: 'portal_disabled' });
      }
      mig.user.rec.password = hardenStoredPassword(s.id, mig.user.role, mig.user.id, password, mig.user.rec.password);
      return finishSignin(res, s, sessionUser(mig.user), false);
    }
    // wrong password for the in-app username: still allow the "admin" + school-password fallback on other schools
    if (nz(username).toLowerCase() !== 'admin') {
      passwords.compare(nz(password), null);
      return res.status(401).json({ error: 'bad_credentials' });
    }
  }
  // Owner fallback: username "admin" + a school's password, only while no in-app account is called "admin"
  // (fresh school, or the admin account was renamed/deleted). Logs in as the first manager (or u1 on a fresh school).
  if (nz(username).toLowerCase() === 'admin') {
    const matches = [];
    for (const row of store.listSchools()) {
      const s = store.getSchoolById(row.id);
      const data = parseData(s.id);
      if (hasUsername(data, 'admin')) continue;
      if (store.checkPassword(s, password)) matches.push({ s, data });
    }
    if (matches.length > 1) return res.status(400).json({ error: 'ambiguous_login' });
    if (matches.length === 1) {
      const { s, data } = matches[0];
      const blocked = onboard.statusError(s, store);
      if (blocked) return res.status(403).json({ error: blocked });
      let user, setup = false;
      if (!data) { user = { id: 'u1', name: 'المدير', role: 'manager', owner: true }; setup = true; }
      else {
        const m = (data.users || []).find(x => x && x.role === 'manager' && !isOff(x));
        if (m) user = { id: m.id, name: m.name, role: 'manager', owner: true };
      }
      if (user) return finishSignin(res, s, user, setup);
    }
    if (!matches.length) passwords.compare(password, null);
    return res.status(401).json({ error: 'bad_credentials' });
  }
  passwords.compare(password, null);
  return res.status(401).json({ error: 'bad_credentials' });
});


const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const normEmail = v => String(v == null ? '' : v).trim();
function validEmail(v) {
  const e = normEmail(v);
  if (!e) return true;
  return e.length <= 120 && EMAIL_RE.test(e);
}
/** Optional email on staff / monitors. Empty is cleared; invalid format rejects the whole write. */
function sanitizeEmails(data) {
  for (const k of ['users', 'monitors', 'candidates', 'portalUsers']) {
    for (const x of (data[k] || [])) {
      if (!x || typeof x !== 'object') continue;
      if (x.email == null || x.email === '') { delete x.email; continue; }
      if (typeof x.email !== 'string' || !validEmail(x.email)) return false;
      x.email = normEmail(x.email);
    }
  }
  return true;
}
/** Find an in-app account by username only (users first, then monitors). Skips disabled accounts. */
function findAccountByUsername(data, username) {
  if (!data) return null;
  const un = nz(username).toLowerCase();
  const pick = (list, role) => {
    const x = (list || []).find(y => y && typeof y === 'object' && nz(y.username).toLowerCase() === un && !isOff(y));
    return x ? { rec: x, role: role || x.role } : null;
  };
  return pick(data.users) || pick(data.monitors, 'monitor') || pick(data.portalUsers, 'student');
}

const RESET_TTL_MS = Number(process.env.RESET_CODE_TTL_MS || 15 * 60_000);
const RESET_MAX_ATTEMPTS = Number(process.env.RESET_MAX_ATTEMPTS || 5);
const resetCodes = new Map(); // key: schoolId + ':' + usernameLower
const hashResetCode = code => crypto.createHash('sha256').update('otq-reset:' + JWT_SECRET + ':' + String(code)).digest('hex');
function resetKey(schoolId, username) { return String(schoolId) + ':' + nz(username).toLowerCase(); }
function purgeResetCodes() {
  const now = Date.now();
  for (const [k, v] of resetCodes) if (!v || v.expires <= now) resetCodes.delete(k);
}
setInterval(purgeResetCodes, 60_000).unref();

function genResetCode() { return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0'); }
function storeResetCode(schoolId, username, meta) {
  const code = genResetCode();
  resetCodes.set(resetKey(schoolId, username), {
    hash: hashResetCode(code),
    expires: Date.now() + RESET_TTL_MS,
    attempts: 0,
    userId: meta.userId,
    role: meta.role,
  });
  return code;
}
function takeResetCode(schoolId, username, code) {
  purgeResetCodes();
  const key = resetKey(schoolId, username);
  const rec = resetCodes.get(key);
  if (!rec || rec.expires <= Date.now()) { resetCodes.delete(key); return { ok: false }; }
  rec.attempts += 1;
  const typed = nz(code);
  const match = typed.length === 6 && /^\d{6}$/.test(typed)
    && crypto.timingSafeEqual(Buffer.from(rec.hash, 'hex'), Buffer.from(hashResetCode(typed), 'hex'));
  if (!match) {
    if (rec.attempts >= RESET_MAX_ATTEMPTS) resetCodes.delete(key);
    return { ok: false };
  }
  resetCodes.delete(key);
  return { ok: true, userId: rec.userId, role: rec.role };
}
function updateAccountPassword(schoolId, role, userId, hashed) {
  for (let i = 0; i < 5; i++) {
    const cur = store.getData(schoolId);
    if (!cur || cur.data == null) return false;
    const data = JSON.parse(cur.data);
    const list = role === 'student' ? data.portalUsers : role === 'monitor' ? data.monitors : data.users;
    const rec = (list || []).find(x => x && x.id === userId);
    if (!rec || isOff(rec)) return false;
    rec.password = hashed;
    const r = store.putData(schoolId, cur.version, JSON.stringify(data), 'password-reset');
    if (r.ok) { dataCache.delete(schoolId); bodyCache.delete(schoolId); return true; }
  }
  return false;
}

const forgotIpLimiter = rateLimit({
  windowMs: 15 * 60_000, limit: Number(process.env.FORGOT_PER_15MIN || 5),
  standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'too_many_attempts' },
});
const forgotAccountLimiter = rateLimit({
  windowMs: 15 * 60_000, limit: Number(process.env.FORGOT_PER_ACCOUNT_15MIN || 3),
  keyGenerator: req => {
    const body = req.body || {};
    if (typeof body.phone === 'string' && body.phone.trim()) {
      const canon = portal.canonicalPhone(body.phone);
      return 'fp:' + (canon || String(body.phone).replace(/\D/g, '').slice(0, 20));
    }
    return 'fp:' + String(body.username || '').trim().toLowerCase().slice(0, 100);
  },
  validate: { keyGeneratorIpFallback: false },
  standardHeaders: false, legacyHeaders: false, message: { error: 'too_many_attempts' },
});
const resetIpLimiter = rateLimit({
  windowMs: 15 * 60_000, limit: Number(process.env.RESET_PER_15MIN || 10),
  standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'too_many_attempts' },
});

const forgotGeneric = (res) => res.json({ ok: true });

app.post('/api/forgot-password', forgotIpLimiter, forgotAccountLimiter, async (req, res) => {
  const body = req.body || {};
  const phone = body.phone;
  const username = body.username;
  if (typeof phone === 'string' && phone.trim()) {
    if (phone.length > 40) return res.status(400).json({ error: 'bad_request' });
    const dummyPhone = hashResetCode(genResetCode());
    void dummyPhone;
    const canon = portal.canonicalPhone(phone);
    if (!canon) return forgotGeneric(res);
    const phoneHits = findPortalAccountsByPhone(canon).filter(h => h.school && h.school.active && !onboard.statusError(h.school, store) && portal.portalEnabled(h.data && h.data.settings));
    if (phoneHits.length !== 1) return forgotGeneric(res);
    const acc = phoneHits[0];
    const email = normEmail(acc.rec.email || (acc.candidate && acc.candidate.email) || '');
    if (!email || !validEmail(email)) return forgotGeneric(res);
    if (!mail.isConfigured()) {
      console.warn('[mail] mail not configured — password reset email not sent');
      return forgotGeneric(res);
    }
    const code = storeResetCode(acc.school.id, 'p:' + canon, { userId: acc.rec.id, role: 'student' });
    void mail.sendResetEmail({ to: email, code }).catch((e) => {
      console.error('[mail] forgot-password send error:', e && e.message);
    });
    return forgotGeneric(res);
  }
  if (typeof username !== 'string' || !username.trim() || username.length > 100)
    return res.status(400).json({ error: 'bad_request' });
  // Always spend a comparable amount of work, then return the same payload.
  const dummy = hashResetCode(genResetCode());
  void dummy;
  const hits = store.findAccountsByUsername(username).filter(a => !a.disabled && a.role !== 'student');
  if (hits.length !== 1) return forgotGeneric(res);
  const acc = hits[0];
  const s = acc.school;
  if (!s || !s.active) return forgotGeneric(res);
  if (acc.role === 'student' && !(acc.rec && acc.rec.activatedAt)) return forgotGeneric(res);
  const email = acc.rec ? normEmail(acc.rec.email) : '';
  if (!email || !validEmail(email) || email === '') return forgotGeneric(res);
  if (!mail.isConfigured()) {
    console.warn('[mail] mail not configured — password reset email not sent');
    return forgotGeneric(res);
  }
  const code = storeResetCode(s.id, username, { userId: acc.id, role: acc.role });
  // Respond immediately; a blocked SMTP/API must not stall the login screen.
  // sendResetEmail itself has a ~10s timeout so background work cannot hang forever.
  void mail.sendResetEmail({ to: email, code }).catch((e) => {
    console.error('[mail] forgot-password send error:', e && e.message);
  });
  return forgotGeneric(res);
});

function takeResetCodeForUsername(username, code) {
  purgeResetCodes();
  const suffix = ':' + nz(username).toLowerCase();
  const keys = [...resetCodes.keys()].filter(k => {
    if (!k.endsWith(suffix)) return false;
    // school id is the digits before the username, so "1:0:admin" is not a reset for "admin"
    return /^\d+$/.test(k.slice(0, k.length - suffix.length));
  });
  if (keys.length !== 1) return { ok: false };
  const schoolId = Number(keys[0].slice(0, keys[0].length - suffix.length));
  const got = takeResetCode(schoolId, username, code);
  return got.ok ? { ...got, schoolId } : got;
}
function clearResetCodesForSchool(schoolId) {
  const prefix = String(schoolId) + ':';
  for (const k of [...resetCodes.keys()]) if (k.startsWith(prefix)) resetCodes.delete(k);
}

app.post('/api/reset-password', resetIpLimiter, (req, res) => {
  const body = req.body || {};
  const { code, password } = body;
  const phone = body.phone;
  const username = (typeof phone === 'string' && phone.trim())
    ? ('p:' + (portal.canonicalPhone(phone) || ''))
    : body.username;
  if (typeof username !== 'string' || typeof code !== 'string' || typeof password !== 'string' ||
      !username.trim() || username.length > 100 || code.length > 20 || password.length > 200)
    return res.status(400).json({ error: 'bad_request' });
  const pw = nz(password);
  if (pw.length < MIN_NEW_PASSWORD) return res.status(400).json({ error: 'weak_password' });
  const got = takeResetCodeForUsername(username, code);
  if (!got.ok) return res.status(400).json({ error: 'invalid_code' });
  const s = store.getSchoolById(got.schoolId);
  if (!s || !s.active) return res.status(400).json({ error: 'invalid_code' });
  const hashed = hashPw(pw);
  if (!updateAccountPassword(s.id, got.role, got.userId, hashed))
    return res.status(400).json({ error: 'invalid_code' });
  res.json({ ok: true });
});

app.post('/api/logout', (req, res) => {
  // end the session on the server too (a copied token stops working)
  try { const p = verifyTok(tokenOf(req)); if (p.jti) store.delSession(p.jti); } catch (e) {}
  clearCookie(res); res.json({ ok: true });
});
app.get('/api/config', auth, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ googleClientId: String(process.env.GOOGLE_CLIENT_ID || '').trim() });
});
app.get('/api/me', auth, (req, res) => {

  const d = store.getVersion(req.school.id);
  const data = cachedData(req.school.id);
  const u = req.appUser && { ...pubUser(req.appUser), role: req.role };
  if (u && req.role === 'student') {
    const pu = (data && data.portalUsers || []).find(x => x && x.id === req.appUser.id);
    if (pu) { u.cid = pu.cid; u.username = pu.username; }
  }
  const portalInfo = data ? {
    enabled: portal.portalEnabled(data.settings),
    pending: (req.role === 'manager' || req.role === 'secretary' || req.role === 'owner')
      ? (data.bookings || []).filter(b => b && b.status === 'pending').length
      : undefined,
  } : undefined;
  res.set('Cache-Control', 'no-store');
  res.json({ school: pub(req.school), user: u || null, version: d.version, empty: !!d.empty, updated_at: d.updated_at, portal: portalInfo });
});

// ---------- data ----------
// passwords never leave the server (blank = unchanged when the app sends the data back).
// The redacted JSON is built once per data version and reused (many devices poll the same school).
const bodyCache = new Map();
app.get('/api/db', auth, (req, res) => {
  if (req.role === 'student') return res.status(403).json({ error: 'forbidden' });
  const v = store.getVersion(req.school.id);
  let c = bodyCache.get(req.school.id);
  if (!c || c.version !== v.version) {
    const d = store.getData(req.school.id);
    c = { version: d.version, body: JSON.stringify({ version: d.version, updated_at: d.updated_at, data: d.data == null ? null : redact(JSON.parse(d.data)) }) };
    bodyCache.set(req.school.id, c);
  }
  let body = c.body;
  if (req.role === 'monitor') {
    const parsed = JSON.parse(c.body);
    if (parsed.data) parsed.data = redactForMonitor(parsed.data, req.appUser);
    body = JSON.stringify(parsed);
  }
  res.set('Cache-Control', 'no-store'); res.type('application/json').send(body);
});
app.get('/api/db/version', auth, (req, res) => {
  if (req.role === 'student') return res.status(403).json({ error: 'forbidden' });
  const d = store.getVersion(req.school.id);
  res.set('Cache-Control', 'no-store');
  res.json({ version: d.version, updated_at: d.updated_at });
});
function hasDangerousKeys(o, depth) {
  if (!o || typeof o !== 'object' || depth > 8) return false;
  if (Object.prototype.hasOwnProperty.call(o, '__proto__') ||
      Object.prototype.hasOwnProperty.call(o, 'prototype') ||
      Object.prototype.hasOwnProperty.call(o, 'constructor')) return true;
  if (Array.isArray(o)) return o.some(x => hasDangerousKeys(x, depth + 1));
  return Object.keys(o).some(k => hasDangerousKeys(o[k], depth + 1));
}
function validDB(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
  if (hasDangerousKeys(o, 0)) return false;
  for (const k of ['users', 'monitors', 'vehicles', 'candidates', 'sessions', 'payments', 'expenses', 'notifs', 'requests', 'notes', 'log', 'portalUsers', 'bookings', 'portalInvites', 'reminders', 'tasks', 'hoursOverrides', 'caisseEntries', 'caisseCloses'])
    if (o[k] !== undefined && !Array.isArray(o[k])) return false;
  if (o.settings !== undefined && (!o.settings || typeof o.settings !== 'object' || Array.isArray(o.settings))) return false;
  if (o.messageTemplates !== undefined && (!o.messageTemplates || typeof o.messageTemplates !== 'object' || Array.isArray(o.messageTemplates))) return false;
  if (o.taskState !== undefined && (!o.taskState || typeof o.taskState !== 'object' || Array.isArray(o.taskState))) return false;
  return Array.isArray(o.candidates) && Array.isArray(o.users);
}

/** Fields a monitor must not learn from GET /api/db. Writes are reconciled in scopeMonitorWrite. */
function redactForMonitor(data, user) {
  if (!data || typeof data !== 'object') return data;
  const d = JSON.parse(JSON.stringify(data));
  const mid = user && user.id ? String(user.id) : '';
  for (const k of ['payments', 'expenses', 'reminders', 'caisseEntries', 'caisseCloses', 'portalUsers', 'portalInvites', 'bookings', 'log', 'tasks', 'hoursOverrides']) d[k] = [];
  delete d.messageTemplates;
  d.taskState = {};
  d.notifs = (d.notifs || []).filter(n => n && n.to === 'm:' + mid);
  d.requests = (d.requests || []).filter(r => r && r.monitorId === mid);
  const s = d.settings && typeof d.settings === 'object' ? d.settings : {};
  d.settings = { school: s.school || '', absLimit: s.absLimit, studentPortal: s.studentPortal !== false };
  d.users = (d.users || []).filter(u => u && typeof u === 'object').map(u => ({ id: u.id, name: u.name || '', role: u.role || '' }));
  d.monitors = (d.monitors || []).filter(m => m && typeof m === 'object').map(m => ({ id: m.id, name: m.name || '', phone: String(m.id) === mid ? (m.phone || '') : '' }));
  d.vehicles = (d.vehicles || []).filter(v => v && typeof v === 'object').map(v => ({ id: v.id, plate: v.plate || '', model: v.model || '' }));
  const ownCids = new Set();
  (d.sessions || []).forEach(sess => {
    if (sess && sess.monitorId === mid) (sess.att || []).forEach(a => { if (a && a.cid) ownCids.add(a.cid); });
  });
  (d.candidates || []).forEach(c => { if (c && c.monitorId === mid) ownCids.add(c.id); });
  d.notes = (d.notes || []).filter(n => n && (n.monitorId === mid || ownCids.has(n.cid)));
  d.candidates = (d.candidates || []).filter(c => c && ownCids.has(c.id)).map(c => ({
    id: c.id, name: c.name || '', phone: c.phone || '', license: c.license || '',
    codeHours: c.codeHours, driveHours: c.driveHours, stage: c.stage || '', monitorId: c.monitorId || '',
    exams: Array.isArray(c.exams) ? c.exams.map(e => e && ({ id: e.id, type: e.type, date: e.date, result: e.result })) : [],
  }));
  d.sessions = (d.sessions || []).map(sess => {
    if (!sess || sess.monitorId === mid) return sess;
    return {
      id: sess.id, date: sess.date, time: sess.time, duration: sess.duration, type: sess.type,
      monitorId: sess.monitorId, vehicleId: sess.vehicleId || '', att: [],
    };
  });
  return d;
}

/** A monitor may update their own lessons, notes and notifications, not the rest of the school. */
function scopeMonitorWrite(stored, data, user) {
  if (!stored || !data) return;
  const mid = user && user.id ? String(user.id) : '';
  const oldC = new Map((stored.candidates || []).filter(c => c && c.id != null).map(c => [c.id, c]));
  const seen = new Set();
  const cands = [];
  for (const c of (data.candidates || [])) {
    if (!c || c.id == null) continue;
    seen.add(c.id);
    if (oldC.has(c.id)) cands.push(oldC.get(c.id));
    else cands.push({
      id: c.id, name: String(c.name || '').slice(0, 120), phone: String(c.phone || '').slice(0, 40),
      license: String(c.license || '').slice(0, 20), stage: String(c.stage || 'reg').slice(0, 40),
      monitorId: mid, codeHours: c.codeHours, driveHours: c.driveHours,
    });
  }
  for (const [id, o] of oldC) if (!seen.has(id)) cands.push(o);
  data.candidates = cands;

  const incomingS = new Map((data.sessions || []).filter(s => s && s.id != null).map(s => [s.id, s]));
  const sessions = [];
  const keptS = new Set();
  for (const s of (stored.sessions || [])) {
    if (!s || s.id == null) continue;
    keptS.add(s.id);
    if (s.monitorId === mid && incomingS.has(s.id)) {
      const pending = (s.att || []).some(a => a && a.status === 'pending');
      if (pending) sessions.push(s);
      else {
        const next = incomingS.get(s.id);
        next.monitorId = mid;
        sessions.push(next);
      }
    } else sessions.push(s);
  }
  for (const s of (data.sessions || [])) {
    if (s && s.id != null && s.monitorId === mid && !keptS.has(s.id)) { s.monitorId = mid; sessions.push(s); }
  }
  data.sessions = sessions;

  const nids = new Set((stored.notes || []).filter(n => n && n.id != null).map(n => n.id));
  const extraN = (data.notes || []).filter(n => n && n.id != null && !nids.has(n.id) && n.monitorId === mid);
  data.notes = extraN.concat(stored.notes || []);

  const lids = new Set((stored.log || []).filter(x => x && x.id != null).map(x => x.id));
  const monName = user && user.name ? String(user.name).slice(0, 80) : '';
  const extraL = (data.log || []).filter(x => x && x.id != null && !lids.has(x.id)).slice(0, 20)
    .map(x => ({ id: x.id, date: x.date || new Date().toISOString(), user: monName, text: String(x.text || '').slice(0, 300) }));
  data.log = extraL.concat(stored.log || []);

  const mine = 'm:' + mid;
  const ownUpdates = new Map((data.notifs || []).filter(n => n && n.id != null && n.to === mine).map(n => [n.id, n]));
  const haveN = new Set((stored.notifs || []).filter(n => n && n.id != null).map(n => n.id));
  const extraNf = (data.notifs || []).filter(n => n && n.id != null && !haveN.has(n.id) && n.to === mine);
  data.notifs = (stored.notifs || []).map(n => (n && n.to === mine && ownUpdates.has(n.id)) ? ownUpdates.get(n.id) : n).concat(extraNf);

  const haveR = new Set((stored.requests || []).filter(r => r && r.id != null).map(r => r.id));
  const extraR = (data.requests || []).filter(r => r && r.id != null && !haveR.has(r.id) && r.monitorId === mid).map(r => ({ ...r, status: 'pending', monitorId: mid }));
  data.requests = extraR.concat(stored.requests || []);
}

function rolesOk(data) {
  for (const u of (data.users || [])) {
    if (!u || typeof u !== 'object') continue;
    if (u.role == null || u.role === '' || u.role === 'manager' || u.role === 'secretary') continue;
    return false;
  }
  return true;
}

// What each role may NOT change through the API (same limits as the app's screens): taken from the stored copy.
const LOCKED = { secretary: ['users', 'monitors', 'settings'], monitor: ['users', 'monitors', 'settings', 'vehicles', 'payments', 'expenses'] };
app.put('/api/db', auth, (req, res) => {
  if (req.role === 'student') return res.status(403).json({ error: 'forbidden' });
  const { version, data } = req.body || {};
  if (!Number.isInteger(version) || version < 0) return res.status(400).json({ error: 'version_required' });
  if (!validDB(data)) return res.status(400).json({ error: 'invalid_data' });
  const cur = store.getData(req.school.id);
  if (cur.version !== version) return res.status(409).json({ error: 'version_conflict', version: cur.version });
  const stored = cur.data == null ? null : JSON.parse(cur.data);
  const SERVER_OWNED = ['portalUsers', 'bookings', 'portalInvites', 'reminders', 'messageTemplates', 'tasks', 'taskState', 'hoursOverrides', 'caisseEntries', 'caisseCloses'];
  if (stored) {
    for (const k of SERVER_OWNED) {
      if (stored[k] === undefined) delete data[k];
      else data[k] = stored[k];
    }
  } else {
    for (const k of SERVER_OWNED) delete data[k];
  }
  const locked = (req.role === 'manager' || req.role === 'owner') ? null : (LOCKED[req.role] || LOCKED.monitor);
  if (locked) {
    if (!stored) return res.status(403).json({ error: 'forbidden' });
    for (const k of locked) { if (stored[k] === undefined) delete data[k]; else data[k] = stored[k]; }
  }
  if (req.role === 'monitor') scopeMonitorWrite(stored, data, req.appUser);
  const secured = securePasswords(data, stored);
  if (secured.error) return res.status(400).json({ error: secured.error });
  if (!rolesOk(data)) return res.status(400).json({ error: 'invalid_data' });
  if (!sanitizeEmails(data)) return res.status(400).json({ error: 'invalid_email' });
  if (store.usernameConflict(data, req.school.id)) return res.status(400).json({ error: 'username_taken' });
  const hoursGuard = hours.guardBookings(stored, data, {
    role: req.role,
    user: req.appUser,
    reason: req.body && req.body.reason,
  });
  if (!hoursGuard.ok) return res.status(hoursGuard.status || 403).json({ error: hoursGuard.error, blocked: hoursGuard.blocked });
  if (hoursGuard.overrides && hoursGuard.overrides.length) hours.applyOverrides(data, hoursGuard.overrides, req.appUser);
  const caisseGuard = caisse.guardClosedDays(stored, data, {
    role: req.role,
    reason: req.body && req.body.reason,
  });
  if (!caisseGuard.ok) return res.status(caisseGuard.status || 403).json({ error: caisseGuard.error, date: caisseGuard.date });
  const r = store.putData(req.school.id, version, JSON.stringify(data), 'auto');
  if (!r.ok) return res.status(409).json({ error: 'version_conflict', version: r.version });
  // the signed-in user changed their own password: keep them signed in with a fresh session
  if (req.appUser && !req.appUser.owner) {
    const list = req.appUser.role === 'monitor' ? data.monitors : data.users;
    const me = (list || []).find(x => x && x.id === req.appUser.id);
    if (me && pwTag(me.password) !== req.appUser.tag) {
      store.delSession(req.jti);
      res.cookie(COOKIE, sign(req.school, { ...req.appUser, tag: pwTag(me.password) }), cookieOpts);
    }
  }
  res.json({ ok: true, version: r.version });
});

// ---------- admin (Bearer ADMIN_TOKEN) ----------
const admin = express.Router();
admin.use(rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false }));
admin.use(rateLimit({ windowMs: 15 * 60_000, limit: 10, skipSuccessfulRequests: true, standardHeaders: false, legacyHeaders: false,
  requestWasSuccessful: (req, res) => res.statusCode !== 401, message: { error: 'too_many_attempts' } }));
admin.use((req, res, next) => {
  if (!ADMIN_TOKEN || ADMIN_TOKEN.length < 16) return res.status(404).json({ error: 'admin_disabled' });
  const h = req.get('Authorization') || '';
  const got = Buffer.from(h.startsWith('Bearer ') ? h.slice(7) : '');
  const exp = Buffer.from(ADMIN_TOKEN);
  if (got.length !== exp.length || !crypto.timingSafeEqual(got, exp)) return res.status(401).json({ error: 'unauthorized' });
  next();
});
const ADMIN_ERRORS = new Set([
  'school not found', 'snapshot not found', 'invalid_data', 'invalid_email', 'invalid_status',
  'password must be at least 8 chars', 'code must be 2-40 chars: a-z 0-9 _ -',
  'protected_school', 'school_not_found', 'name_mismatch', 'invalid_code', 'code_taken',
  'weak_password', 'already_exists', 'bad_request', 'invalid_username',
]);
const wrap = fn => (req, res) => { try { res.set('Cache-Control', 'no-store'); res.json(fn(req)); } catch (e) {
  const raw = String(e && e.message || '');
  const sqlite = /^SQLITE|constraint|sql/i.test(e.code || '') || /constraint|sqlite/i.test(raw);
  const msg = sqlite ? (/UNIQUE/i.test(raw) ? 'already_exists' : 'bad_request') : (ADMIN_ERRORS.has(raw) ? raw : 'bad_request');
  res.status(400).json({ error: msg }); } };
const need = ident => { const s = store.findSchool(ident); if (!s) throw new Error('school not found'); return s; };
admin.get('/schools', wrap(() => store.listSchools()));
admin.post('/schools', wrap(req => store.createSchool(req.body || {})));
admin.post('/schools/:code/password', wrap(req => store.setPassword(req.params.code, (req.body || {}).password)));
admin.post('/schools/:code/active', wrap(req => store.setActive(req.params.code, !!(req.body || {}).active)));
admin.get('/schools/:code/export', wrap(req => { const s = need(req.params.code); const d = store.getData(s.id); return { school: pub(s), version: d.version, data: d.data && JSON.parse(d.data) }; }));
admin.put('/schools/:code/import', wrap(req => {
  const s = need(req.params.code); const data = (req.body || {}).data;
  if (!validDB(data)) throw new Error('invalid_data');
  const cur = store.getData(s.id);
  const secured = securePasswords(data, cur.data == null ? null : JSON.parse(cur.data));
  if (secured.error) throw new Error(secured.error);
  if (!rolesOk(data)) throw new Error('invalid_data');
  if (!sanitizeEmails(data)) throw new Error('invalid_email');
  return store.putData(s.id, null, JSON.stringify(data), 'before-admin-import');
}));
admin.get('/schools/:code/history', wrap(req => store.listHistory(need(req.params.code).id)));
admin.post('/schools/:code/restore/:hid', wrap(req => {
  const s = need(req.params.code); const h = store.getHistory(s.id, Number(req.params.hid));
  if (!h) throw new Error('snapshot not found');
  return store.putData(s.id, null, h.data, 'before-restore');
}));
admin.delete('/schools/:code', (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const s = store.findSchool(req.params.code);
    if (!s) return res.status(404).json({ error: 'school_not_found' });
    if (store.isProtectedSchool(s)) return res.status(403).json({ error: 'protected_school' });
    const typed = String((req.body && (req.body.name != null ? req.body.name : req.body.confirm)) || '');
    if (!store.schoolNameMatches(typed, s.name)) return res.status(400).json({ error: 'name_mismatch' });
    const out = store.deleteSchool(s);
    clearResetCodesForSchool(s.id);
    res.json({ ok: true, deleted: { id: out.id, code: out.code, name: out.name } });
  } catch (e) {
    if (e.message === 'protected_school') return res.status(403).json({ error: 'protected_school' });
    if (e.message === 'school_not_found') return res.status(404).json({ error: 'school_not_found' });
    const msg = /^SQLITE|constraint|sql/i.test(e.code || '') || /constraint|sqlite/i.test(e.message) ? 'bad_request' : (e.message || 'bad_request');
    res.status(400).json({ error: msg });
  }
});
app.use('/api/admin', admin);

app.get('/healthz', (req, res) => res.json({ ok: true }));
onboard.install(app, { store, mail, hashPw, JWT_SECRET, JWT_OPTS, cookieOpts, PROD, clearResetCodesForSchool });


function narsaStaff(req) {
  return req.role === 'manager' || req.role === 'secretary' || req.role === 'owner';
}
function schoolDataJson(schoolId) {
  const d = store.getData(schoolId);
  if (!d || d.data == null) return null;
  try { return JSON.parse(d.data); } catch (e) { return null; }
}
app.get('/api/narsa/docs', auth, (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (!narsaStaff(req)) return res.status(403).json({ error: 'forbidden' });
  const type = String((req.query && req.query.type) || '');
  const cid = String((req.query && req.query.cid) || '');
  const copies = req.query && req.query.copies;
  const lang = String((req.query && req.query.lang) || 'ar');
  const data = schoolDataJson(req.school.id);
  if (!data) return res.status(404).json({ error: 'school_empty' });
  const out = narsa.build(data, cid, { type, copies, lang });
  if (out.error === 'bad_type') return res.status(400).json({ error: 'bad_type' });
  if (out.error === 'candidate_not_found') return res.status(404).json({ error: 'candidate_not_found' });
  if (!out.ok) return res.status(422).json({ ok: false, error: 'missing_fields', missing: out.missing });
  if (String((req.query && req.query.format) || '') === 'html') {
    res.type('html').send(out.html);
    return;
  }
  res.json({ ok: true, type: out.type, title: out.title, filename: out.filename, copies: out.copies, html: out.html });
});

portal.install(app, {
  store, mail, auth, hashPw, nz, JWT_SECRET,
  pwTag, validEmail, finishSignin, cachedData,
  bump: schoolId => { dataCache.delete(schoolId); bodyCache.delete(schoolId); },
  publicUrl: mail.publicUrl,
});
dues.install(app, {
  store, mail, auth, cachedData,
  bump: schoolId => { dataCache.delete(schoolId); bodyCache.delete(schoolId); },
});
templates.install(app, {
  store, auth, cachedData,
  bump: schoolId => { dataCache.delete(schoolId); bodyCache.delete(schoolId); },
});
tasks.install(app, {
  store, auth, cachedData,
  bump: schoolId => { dataCache.delete(schoolId); bodyCache.delete(schoolId); },
});
hours.install(app);
caisse.install(app, {
  store, auth, cachedData,
  bump: schoolId => { dataCache.delete(schoolId); bodyCache.delete(schoolId); },
});
docs.install(app, { store, auth, cachedData });
staff.install(app, {
  store, auth, cachedData, hashPw, nz, validEmail,
  bump: schoolId => { dataCache.delete(schoolId); bodyCache.delete(schoolId); },
});

app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));
const PUBLIC = path.join(__dirname, '..', 'public');
const fs = require('fs');
// the app lives at /app (any /app/... path too, so a refresh never 404s); the landing page is /
const sendApp = (req, res) => { res.set('Cache-Control', 'no-cache'); res.set('X-Robots-Tag', 'noindex'); res.sendFile(path.join(PUBLIC, 'app', 'index.html')); };
function sendAppOrFile(req, res, next) {
  let rest = req.params.rest;
  if (Array.isArray(rest)) rest = rest.join('/');
  if (typeof rest === 'string' && rest) {
    let rel;
    try { rel = decodeURIComponent(rest); } catch (e) { return sendApp(req, res); }
    rel = rel.replace(/\\/g, '/');
    if (rel && !rel.endsWith('/') && !rel.includes('..') && !path.isAbsolute(rel)) {
      const abs = path.join(PUBLIC, 'app', rel);
      const root = path.join(PUBLIC, 'app');
      if (abs.startsWith(root + path.sep)) {
        try {
          if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
            res.set('Cache-Control', 'no-cache, must-revalidate');
            return res.sendFile(abs);
          }
        } catch (e) {}
      }
    }
  }
  return sendApp(req, res);
}
app.get(['/app', '/app/'], sendApp);
app.get('/app/{*rest}', sendAppOrFile);
app.get('/sw.js', (req, res) => {
  res.set('Cache-Control', 'no-cache, must-revalidate');
  res.type('application/javascript');
  res.sendFile(path.join(PUBLIC, 'sw.js'));
});
const sendPage = file => (req, res) => { res.set('Cache-Control', 'no-cache'); res.sendFile(path.join(PUBLIC, file)); };
app.get(['/signup', '/signup/'], sendPage('signup.html'));
const noindex = (req, res, next) => { res.set('X-Robots-Tag', 'noindex, nofollow'); next(); };
app.get(['/owner/setup', '/owner/setup/'], noindex, sendPage('owner-setup.html'));
app.get(['/owner', '/owner/'], noindex, sendPage('owner.html'));
const sendPortal = (req, res) => { res.set('Cache-Control', 'no-cache'); res.set('X-Robots-Tag', 'noindex'); res.sendFile(path.join(PUBLIC, 'portal', 'index.html')); };
app.get(['/portal', '/portal/', '/portal/{*rest}'], sendPortal);
// SEO: a French landing URL (/fr) with its own <head> (title, description, canonical, og), same page and design.
// The body is the same HTML; the page script switches the copy to French when <html data-page-lang="fr">.
let landingFr = null;
// The French landing page carries its FAQ structured data in French (src/landing-faq-fr.json mirrors the French FAQ copy of the page).
function frenchJsonLd(html) {
  try {
    const faq = JSON.parse(fs.readFileSync(path.join(__dirname, 'landing-faq-fr.json'), 'utf8'));
    return html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (all, a, body, z) => {
      const j = JSON.parse(body);
      const f = (j['@graph'] || []).find(x => x['@type'] === 'FAQPage');
      if (!f) return all;
      f.inLanguage = 'fr';
      f.mainEntity = faq.map(([q, an]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: an } }));
      return a + '\n' + JSON.stringify(j, null, 1) + '\n' + z;
    });
  } catch (e) { return html; }
}
function buildLandingFr() {
  const html = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8');
  const title = 'Otoqol — Logiciel de gestion d’auto-école au Maroc';
  const desc = 'Otoqol, logiciel et application de gestion d’auto-école au Maroc : candidats, séances et présences, moniteurs, véhicules, paiements et reçus au même endroit, en français et en arabe. Essai gratuit de 7 jours.';
  const ogDesc = 'Candidats, séances, moniteurs, véhicules et paiements de votre auto-école dans une seule application. Essai gratuit de 7 jours.';
  return frenchJsonLd(html)
    .replace('<html lang="ar" dir="rtl">', '<html lang="fr" dir="ltr" data-page-lang="fr">')
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${desc}">`)
    .replace('<link rel="canonical" href="https://otoqol.com/">', '<link rel="canonical" href="https://otoqol.com/fr">')
    .replace('<meta property="og:url" content="https://otoqol.com/">', '<meta property="og:url" content="https://otoqol.com/fr">')
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${title}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${ogDesc}">`)
    .replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${title}">`)
    .replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${ogDesc}">`)
    .replace(/<meta property="og:image:alt" content="[^"]*">/, '<meta property="og:image:alt" content="Tableau de bord du logiciel auto-école Otoqol">')
    .replace(/<meta name="twitter:image:alt" content="[^"]*">/, '<meta name="twitter:image:alt" content="Tableau de bord du logiciel auto-école Otoqol">')
    .replace('<meta property="og:locale" content="ar_MA">', '<meta property="og:locale" content="fr_MA">')
    .replace('<meta property="og:locale:alternate" content="fr_MA">', '<meta property="og:locale:alternate" content="ar_MA">')
    .replace('href="/assets/app-ar.webp" type="image/webp"', 'href="/assets/app-fr.webp" type="image/webp"')
    .replace(/href="\/(privacy|terms)"/g, 'href="/fr/$1"')
    .replace('src="/assets/app-ar.webp"', 'src="/assets/app-fr.webp"');
}
app.get(['/fr', '/fr/'], (req, res) => {
  if (!landingFr || process.env.NODE_ENV !== 'production') landingFr = buildLandingFr();
  res.set('Cache-Control', 'no-cache');
  res.type('html').send(landingFr);
});
// GEO/SEO: static, JS-free guide pages in French and Arabic (readable by AI crawlers that do not run JavaScript).
app.get(['/fr/logiciel-auto-ecole-maroc', '/fr/logiciel-auto-ecole-maroc/'], (req, res) => { res.set('Cache-Control', 'no-cache'); res.sendFile(path.join(PUBLIC, 'seo-pages', 'fr-logiciel-auto-ecole-maroc.html')); });
app.get(['/fr/application-gestion-auto-ecole', '/fr/application-gestion-auto-ecole/'], (req, res) => { res.set('Cache-Control', 'no-cache'); res.sendFile(path.join(PUBLIC, 'seo-pages', 'fr-application-gestion-auto-ecole.html')); });
app.get(['/fr/faq', '/fr/faq/'], (req, res) => { res.set('Cache-Control', 'no-cache'); res.sendFile(path.join(PUBLIC, 'seo-pages', 'fr-faq.html')); });
app.get(['/ar/faq', '/ar/faq/'], (req, res) => { res.set('Cache-Control', 'no-cache'); res.sendFile(path.join(PUBLIC, 'seo-pages', 'ar-faq.html')); });
app.get(['/faq', '/faq/'], (req, res) => res.redirect(301, '/ar/faq'));
app.get(['/ar/barnamaj-tasyir-madrasat-assiyaqa', '/ar/barnamaj-tasyir-madrasat-assiyaqa/'], (req, res) => { res.set('Cache-Control', 'no-cache'); res.sendFile(path.join(PUBLIC, 'seo-pages', 'ar-barnamaj-tasyir-madrasat-assiyaqa.html')); });
// Trust pages: privacy policy and terms of use (Arabic, with a French URL; FR/EN copy is switched by /assets/legal.js).
function sendLegal(kind, fr) {
  return (req, res) => {
    let html = fs.readFileSync(path.join(PUBLIC, kind + '.html'), 'utf8');
    if (fr) {
      html = html
        .replace('<html lang="ar" dir="rtl" data-legal="' + kind + '">', '<html lang="fr" dir="ltr" data-page-lang="fr" data-legal="' + kind + '">')
        .replace('<link rel="canonical" href="https://otoqol.com/' + kind + '">', '<link rel="canonical" href="https://otoqol.com/fr/' + kind + '">');
    }
    res.set('Cache-Control', 'no-cache');
    res.type('html').send(html);
  };
}
app.get(['/privacy', '/privacy/'], sendLegal('privacy', false));
app.get(['/terms', '/terms/'], sendLegal('terms', false));
app.get(['/fr/privacy', '/fr/privacy/'], sendLegal('privacy', true));
app.get(['/fr/terms', '/fr/terms/'], sendLegal('terms', true));
app.use(express.static(PUBLIC, { index: 'index.html', maxAge: 0, redirect: false, dotfiles: 'ignore' }));
app.use((req, res) => {
  if (req.path.startsWith('/api')) return res.status(404).json({ error: 'not_found' });
  res.status(404).type('text/plain').send('Not found');
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'too_large' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'bad_json' });
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: 'bad_request' });
  console.error(err); res.status(500).json({ error: 'server_error' });
});

// First-run seed (handy on Render where there is no shell): creates one school on boot if it doesn't exist yet.
function seedSchool() {
  const code = process.env.SEED_SCHOOL_CODE, pass = process.env.SEED_SCHOOL_PASSWORD;
  if (!code || !pass) return;
  try {
    if (store.findSchool(code)) return console.log(`[seed] school "${code}" already exists`);
    const s = store.createSchool({ code, name: process.env.SEED_SCHOOL_NAME || code, password: pass });
    console.log(`[seed] created school "${s.code}" (licence ${s.licence_key})`);
  } catch (e) { console.error('[seed] failed: ' + e.message); }
}

if (require.main === module) {
  seedSchool(); store.purgeSessions(); setInterval(() => { try { store.purgeSessions(); } catch (e) {} }, 3600e3).unref();
  const server = app.listen(PORT, HOST, () => console.log(`Otoqol backend on http://${HOST}:${PORT}  (db: ${store.DB_FILE})`));
  server.requestTimeout = Number(process.env.REQUEST_TIMEOUT_MS || 30000);
  server.headersTimeout = Number(process.env.HEADERS_TIMEOUT_MS || 20000);
  server.keepAliveTimeout = 10000;
  if (PROD && !process.env.TRUST_PROXY) console.warn('[warn] TRUST_PROXY is not set. Behind Railway, set TRUST_PROXY=1 so rate limits see each visitor.');
  if (PROD && process.env.OWNER_PASSWORD && !process.env.OWNER_PASSWORD_HASH) console.warn('[warn] OWNER_PASSWORD is plain text. Set OWNER_PASSWORD_HASH (bcrypt) and remove OWNER_PASSWORD.');
}
module.exports = app;
