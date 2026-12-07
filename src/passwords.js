'use strict';
const bcrypt = require('bcryptjs');

/** New passwords only. Existing shorter passwords keep working until they are changed. */
const MIN_NEW_PASSWORD = 8;
const MAX_PASSWORD = 200;
const BCRYPT_ROUNDS = 12;

const BLOCKED_SECRETS = [
  'change-me', 'changeme', 'secret', 'password', 'jwt_secret', 'jwt-secret',
  'otoqol', 'replace-me', 'your-secret', 'dev-secret', 'test-secret',
];

let dummy = null;

function isBcrypt(hash) {
  return typeof hash === 'string' && /^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/.test(hash);
}

function roundsOf(hash) {
  const m = /^\$2[aby]\$(\d\d)\$/.exec(String(hash || ''));
  return m ? Number(m[1]) : 0;
}

function dummyHash() {
  if (!dummy) dummy = bcrypt.hashSync('dummy-password-not-used', BCRYPT_ROUNDS);
  return dummy;
}

function hash(plain) {
  return bcrypt.hashSync(String(plain == null ? '' : plain), BCRYPT_ROUNDS);
}

/** One bcrypt compare. Invalid hashes still pay the dummy cost and never match. */
function compare(plain, hashValue) {
  const value = String(plain == null ? '' : plain);
  if (!isBcrypt(hashValue)) {
    bcrypt.compareSync(value || 'x', dummyHash());
    return false;
  }
  try { return bcrypt.compareSync(value, hashValue); }
  catch (e) {
    try { bcrypt.compareSync(value || 'x', dummyHash()); } catch (e2) {}
    return false;
  }
}

function secretOk(secret) {
  const s = String(secret || '');
  if (s.length < 32) return false;
  if (new Set(s).size < 8) return false;
  const low = s.toLowerCase();
  if (BLOCKED_SECRETS.some(b => low === b || low.includes(b))) return false;
  return true;
}

function assertProductionSecret() {
  if (process.env.NODE_ENV !== 'production') return;
  if (secretOk(process.env.JWT_SECRET)) return;
  console.error('JWT_SECRET is missing or too weak for production. Refusing to start.');
  console.error('Set JWT_SECRET to a random string of at least 32 characters: openssl rand -hex 32');
  process.exit(1);
}

module.exports = {
  MIN_NEW_PASSWORD, MAX_PASSWORD, BCRYPT_ROUNDS,
  isBcrypt, roundsOf, dummyHash, hash, compare, secretOk, assertProductionSecret,
};
