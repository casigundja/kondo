import crypto from 'node:crypto';

const MAX_PASSWORD_LENGTH = 128;

export function hashPasswordScrypt(plainPassword) {
  const normalized = String(plainPassword ?? '');
  if (normalized.length > MAX_PASSWORD_LENGTH) {
    throw new Error(`Palavra-passe excede o limite de ${MAX_PASSWORD_LENGTH} caracteres.`);
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(normalized, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPasswordScrypt(plainPassword, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const normalized = String(plainPassword ?? '');
  if (normalized.length > MAX_PASSWORD_LENGTH) return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hashHex] = parts;
  const candidate = crypto.scryptSync(normalized, salt, 64);
  const expected = Buffer.from(hashHex, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}
