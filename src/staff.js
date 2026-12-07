'use strict';
/**
 * Staff accounts (manager only): list / create / edit / reset password / disable / delete the logins of the
 * secretary and the monitors of the manager's own school.
 *
 * Accounts live inside the school's data JSON (data.users = manager + secretaries, data.monitors = monitors, each with
 * username/password/active), exactly as /api/signin reads them. This module is the only write path that enforces the
 * rules server-side (the generic PUT /api/db also lets a manager edit these lists).
 *   - manager (or the owner session) only; the school is always the caller's own (req.school), never taken from input
 *   - roles that can be created/managed: secretary, monitor. Managers/owners and students are never created or touched here
 *   - passwords are hashed with the app's own scheme (hashPw = bcrypt via the server) and never returned
 *   - usernames: normalised like sign-in, unique across ALL schools, "admin" reserved
 *   - disabling uses the same `active:false` flag sign-in and the session check already honour (the user is signed out at once)
 */
const crypto = require('crypto');

const KINDS = new Set(['secretary', 'monitor']);
const USERNAME_RE = /^[\p{L}\p{N}][\p{L}\p{N}._@-]{2,39}$/u;
const RESERVED = new Set(['admin', 'owner', 'root', 'manager', 'system']);
const passwords = require('./passwords');
const PW_MIN = passwords.MIN_NEW_PASSWORD, PW_MAX = 100;
const NAME_MAX = 80, PHONE_MAX = 30;

const clean = (v, max) => String(v == null ? '' : v).replace(/[\x00-\x1F\x7F]/g, '').trim().slice(0, max);
const isOff = x => !!x && (x.active === false || x.disabled === true);
const newId = p => p + crypto.randomBytes(5).toString('hex');

function install(app, deps) {
  const { store, auth, cachedData, bump, hashPw, nz, validEmail } = deps;

  const managerOnly = (req, res, next) => {
    if (req.role === 'manager' || req.role === 'owner') return next();
    return res.status(403).json({ error: 'forbidden' });
  };
  const fail = (res, status, error) => res.status(status).json({ error });

  const normUser = v => store.normUsername(nz(v));
  const listOf = (data, kind) => kind === 'monitor' ? (data.monitors || []) : (data.users || []);

  function view(x, kind, selfId) {
    return {
      kind, id: x.id, name: x.name || '', username: x.username ? nz(x.username) : '',
      email: x.email || '', phone: x.phone || '',
      hasLogin: !!(x.username && x.password), disabled: isOff(x),
      self: !!selfId && x.id === selfId,
    };
  }
  function listAll(data, selfId) {
    const out = [];
    for (const x of (data.users || [])) {
      if (!x || typeof x !== 'object') continue;
      const kind = x.role === 'secretary' ? 'secretary' : x.role === 'manager' ? 'manager' : null;
      if (kind) out.push(view(x, kind, selfId));
    }
    for (const x of (data.monitors || [])) if (x && typeof x === 'object') out.push(view(x, 'monitor', selfId));
    return out;
  }
  const order = { manager: 0, secretary: 1, monitor: 2 };

  /** Validate a username for `schoolId`; `exceptRec` is the record being edited. Returns an error code or ''. */
  function usernameError(data, schoolId, username, exceptRec) {
    if (!username || !USERNAME_RE.test(username)) return 'bad_username';
    if (RESERVED.has(username)) return 'reserved_username';
    const mine = store.accountsInSchoolData(data, { id: schoolId });
    if (mine.some(a => a.username === username && a.rec !== exceptRec)) return 'username_taken';
    if (store.usernameTaken(username, { schoolId })) return 'username_taken';
    return '';
  }
  function passwordError(pw) {
    const p = nz(pw);
    if (typeof pw !== 'string' || p.length < PW_MIN) return 'weak_password';
    if (p.length > PW_MAX) return 'bad_request';
    return '';
  }
  const emailOf = v => { const e = clean(v, 120); return e; };

  /** Read-modify-write on the school data; `fn` returns {error,status} to abort, or extra fields to merge into the reply. */
  function mutate(req, reason, fn) {
    const schoolId = req.school.id;
    for (let i = 0; i < 8; i++) {
      const cur = store.getData(schoolId);
      if (!cur || cur.data == null) return { error: 'no_data', status: 400 };
      let data;
      try { data = JSON.parse(cur.data); } catch (e) { return { error: 'no_data', status: 400 }; }
      if (!Array.isArray(data.users)) data.users = [];
      if (!Array.isArray(data.monitors)) data.monitors = [];
      if (!Array.isArray(data.log)) data.log = [];
      const extra = fn(data) || {};
      if (extra.error) return extra;
      const actor = (req.appUser && req.appUser.name) || '';
      if (extra.log) {
        data.log.unshift({ id: newId('l'), date: new Date().toISOString(), user: actor, text: extra.log });
        if (data.log.length > 300) data.log.length = 300;
      }
      const r = store.putData(schoolId, cur.version, JSON.stringify(data), reason);
      if (r.ok) { bump(schoolId); delete extra.log; return { ok: true, version: r.version, ...extra }; }
    }
    return { error: 'version_conflict', status: 409 };
  }
  const reply = (res, r, status) => {
    if (r.error) return fail(res, r.status || 400, r.error);
    res.status(status || 200).json({ ok: true, version: r.version, account: r.account });
  };
  const selfId = req => (req.appUser && req.appUser.id) || '';

  // list
  app.get('/api/staff', auth, managerOnly, (req, res) => {
    res.set('Cache-Control', 'no-store');
    const data = cachedData(req.school.id);
    if (!data) return fail(res, 400, 'no_data');
    const accounts = listAll(data, selfId(req)).sort((a, b) => order[a.kind] - order[b.kind] || a.name.localeCompare(b.name));
    // monitor records that have no login yet (can be linked: "give a login to an existing monitor")
    res.json({ ok: true, accounts, unlinkedMonitors: accounts.filter(a => a.kind === 'monitor' && !a.hasLogin).map(a => ({ id: a.id, name: a.name })) });
  });

  // create: {role:'secretary'|'monitor', name, username, password, email?, phone?, monitorId?}
  app.post('/api/staff', auth, managerOnly, (req, res) => {
    res.set('Cache-Control', 'no-store');
    const b = req.body || {};
    const kind = b.role;
    if (typeof kind !== 'string' || !KINDS.has(kind)) return fail(res, 400, 'invalid_role'); // never manager/owner/student
    const username = normUser(b.username);
    const name = clean(b.name, NAME_MAX);
    const pe = passwordError(b.password); if (pe) return fail(res, 400, pe);
    const email = emailOf(b.email);
    if (email && !validEmail(email)) return fail(res, 400, 'invalid_email');
    const phone = clean(b.phone, PHONE_MAX);
    const monitorId = b.monitorId == null || b.monitorId === '' ? '' : String(b.monitorId);
    if (monitorId && kind !== 'monitor') return fail(res, 400, 'invalid_role');
    const r = mutate(req, 'staff-create', data => {
      let rec, created = false;
      if (monitorId) {
        rec = data.monitors.find(m => m && m.id === monitorId);
        if (!rec) return { error: 'monitor_not_found', status: 404 };
        if (rec.username && rec.password) return { error: 'already_has_login', status: 409 };
      } else if (!name) return { error: 'name_required', status: 400 };
      const ue = usernameError(data, req.school.id, username, rec);
      if (ue) return { error: ue, status: 400 };
      const pw = hashPw(b.password);
      if (rec) {
        rec.username = username; rec.password = pw; delete rec.active; delete rec.disabled;
        if (name) rec.name = name;
        if (email) rec.email = email.trim();
        if (phone) rec.phone = phone;
      } else if (kind === 'monitor') {
        rec = { id: newId('m'), name, phone, licenseNo: '', username, password: pw };
        if (email) rec.email = email;
        data.monitors.push(rec); created = true;
      } else {
        rec = { id: newId('u'), name, role: 'secretary', username, password: pw };
        if (email) rec.email = email;
        if (phone) rec.phone = phone;
        data.users.push(rec); created = true;
      }
      return { account: view(rec, kind), log: 'إنشاء حساب: ' + rec.name + ' (' + username + ')', created };
    });
    reply(res, r, r.created ? 201 : 200);
  });

  const find = (data, kind, id) => listOf(data, kind).find(x => x && x.id === id);
  const target = (req, res, fn, reason) => {
    res.set('Cache-Control', 'no-store');
    const kind = String(req.params.kind || ''), id = String(req.params.id || '');
    if (!KINDS.has(kind)) return fail(res, 400, 'invalid_role');
    if (id === selfId(req)) return fail(res, 403, 'cannot_modify_self');
    return reply(res, mutate(req, reason, data => {
      const rec = find(data, kind, id);
      if (!rec) return { error: 'not_found', status: 404 };
      // data.users holds managers too: a secretary route must never reach one
      if (kind === 'secretary' && rec.role !== 'secretary') return { error: 'forbidden_target', status: 403 };
      return fn(data, rec, kind);
    }));
  };

  // edit: {name?, username?, email?, phone?}  (the role can never change)
  app.patch('/api/staff/:kind/:id', auth, managerOnly, (req, res) => {
    const b = req.body || {};
    if (b.role !== undefined || b.password !== undefined) return fail(res, 400, 'bad_request');
    target(req, res, (data, rec, kind) => {
      if (b.name !== undefined) { const n = clean(b.name, NAME_MAX); if (!n) return { error: 'name_required', status: 400 }; rec.name = n; }
      if (b.username !== undefined) {
        const un = normUser(b.username);
        if (un !== normUser(rec.username)) { const ue = usernameError(data, req.school.id, un, rec); if (ue) return { error: ue, status: 400 }; rec.username = un; }
      }
      if (b.email !== undefined) {
        const e = emailOf(b.email);
        if (e && !validEmail(e)) return { error: 'invalid_email', status: 400 };
        if (e) rec.email = e; else delete rec.email;
      }
      if (b.phone !== undefined) rec.phone = clean(b.phone, PHONE_MAX);
      return { account: view(rec, kind), log: 'تعديل حساب: ' + rec.name };
    }, 'staff-edit');
  });

  // reset password: {password}  (also signs that user out: the session tag follows the password)
  app.post('/api/staff/:kind/:id/password', auth, managerOnly, (req, res) => {
    const pe = passwordError((req.body || {}).password); if (pe) return fail(res, 400, pe);
    target(req, res, (data, rec, kind) => {
      if (!rec.username) return { error: 'no_login', status: 409 };
      rec.password = hashPw(req.body.password);
      return { account: view(rec, kind), log: 'إعادة تعيين كلمة المرور: ' + rec.name };
    }, 'staff-password');
  });

  // disable / enable: {disabled:boolean}
  app.post('/api/staff/:kind/:id/disabled', auth, managerOnly, (req, res) => {
    const d = (req.body || {}).disabled;
    if (typeof d !== 'boolean') return fail(res, 400, 'bad_request');
    target(req, res, (data, rec, kind) => {
      if (d) rec.active = false; else { delete rec.active; delete rec.disabled; }
      return { account: view(rec, kind), log: (d ? 'تعطيل حساب: ' : 'تفعيل حساب: ') + rec.name };
    }, 'staff-disable');
  });

  // delete: secretary -> removed; monitor -> removed only if it has no sessions (otherwise disable it instead)
  app.delete('/api/staff/:kind/:id', auth, managerOnly, (req, res) => {
    target(req, res, (data, rec, kind) => {
      if (kind === 'monitor') {
        if ((data.sessions || []).some(s => s && s.monitorId === rec.id)) return { error: 'has_sessions', status: 409 };
        data.monitors = data.monitors.filter(x => x !== rec);
      } else data.users = data.users.filter(x => x !== rec);
      return { log: 'حذف حساب: ' + rec.name };
    }, 'staff-delete');
  });
}

module.exports = { install, USERNAME_RE, PW_MIN };
