import crypto from 'crypto';

const SCRYPT_PREFIX = 'scrypt$';
const SCRYPT_KEYLEN = 64;

/**
 * Hashes a plaintext password using scrypt with a random 16-byte salt.
 */
export function hashPassword(plainPassword: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plainPassword, salt, SCRYPT_KEYLEN).toString('hex');
  return `${SCRYPT_PREFIX}${salt}$${derived}`;
}

/**
 * Checks whether a stored password needs migration from legacy plaintext to scrypt.
 */
export function needsPasswordRehash(storedPassword: string): boolean {
  return !storedPassword.startsWith(SCRYPT_PREFIX);
}

/**
 * Verifies a candidate password against either an scrypt hash or a legacy plaintext password.
 */
export function verifyPassword(plainPassword: string, storedPassword: string): boolean {
  if (!plainPassword || !storedPassword) return false;

  if (storedPassword.startsWith(SCRYPT_PREFIX)) {
    const parts = storedPassword.split('$');
    if (parts.length !== 3) return false;
    const [, salt, expectedHex] = parts;
    if (!salt || !expectedHex) return false;

    try {
      const expectedBuf = Buffer.from(expectedHex, 'hex');
      const actualBuf = crypto.scryptSync(plainPassword, salt, expectedBuf.length);
      if (actualBuf.length !== expectedBuf.length) return false;
      return crypto.timingSafeEqual(actualBuf, expectedBuf);
    } catch {
      return false;
    }
  }

  // Constant-time comparison via SHA-256 digest for legacy plaintext seed passwords.
  const actualDigest = crypto.createHash('sha256').update(plainPassword, 'utf8').digest();
  const expectedDigest = crypto.createHash('sha256').update(storedPassword, 'utf8').digest();
  return crypto.timingSafeEqual(actualDigest, expectedDigest);
}
