const PBKDF2_PREFIX = 'pbkdf2$';
const DEFAULT_ITERATIONS = 100_000;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function isHashedPassword(value: string): boolean {
  return typeof value === 'string' && value.startsWith(PBKDF2_PREFIX);
}

async function derivePbkdf2Hex(
  plainPassword: string,
  salt: Uint8Array,
  iterations: number
): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(plainPassword),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const saltBuffer = new Uint8Array(salt).buffer;
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBuffer,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return toHex(new Uint8Array(bits));
}

/**
 * Hashes a plaintext password using PBKDF2-HMAC-SHA256 with a random 16-byte salt.
 * Output format: pbkdf2$100000$<saltHex>$<hashHex>
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  const clean = plainPassword.trim();
  if (isHashedPassword(clean)) return clean;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hashHex = await derivePbkdf2Hex(clean, salt, DEFAULT_ITERATIONS);
  return `${PBKDF2_PREFIX}${DEFAULT_ITERATIONS}$${toHex(salt)}$${hashHex}`;
}

/**
 * Verifies a plaintext password against a stored PBKDF2 hash (or legacy plaintext fallback).
 */
export async function verifyPassword(
  plainPassword: string,
  storedPassword: string
): Promise<boolean> {
  const clean = plainPassword.trim();
  if (!clean || !storedPassword) return false;

  if (!isHashedPassword(storedPassword)) {
    return constantTimeEqual(clean, storedPassword.trim());
  }

  const parts = storedPassword.split('$');
  if (parts.length !== 4) return false;
  const iterations = Number(parts[1]);
  const saltHex = parts[2];
  const expectedHex = parts[3];
  if (!Number.isFinite(iterations) || iterations < 1 || !saltHex || !expectedHex) {
    return false;
  }

  try {
    const derivedHex = await derivePbkdf2Hex(clean, fromHex(saltHex), iterations);
    return constantTimeEqual(derivedHex, expectedHex);
  } catch {
    return false;
  }
}

const AES_PREFIX = 'aesgcm$';

async function getPrimaryAesKey(): Promise<CryptoKey> {
  const secret =
    (import.meta.env.VITE_ADMIN_PASSWORD as string | undefined) || 'ADMIN43';
  const material = new TextEncoder().encode(`mk2-primary-aes:${secret}`);
  const digest = await crypto.subtle.digest('SHA-256', material);
  return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt',
  ]);
}

/**
 * Encrypts a Co-Admin password with AES-GCM so ONLY the Primary Admin UI can decrypt and view it,
 * while never storing plaintext in Supabase or localStorage.
 */
export async function encryptForPrimaryAdmin(plainPassword: string): Promise<string> {
  const clean = plainPassword.trim();
  if (!clean) return '';
  const key = await getPrimaryAesKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(clean)
  );
  return `${AES_PREFIX}${toHex(iv)}$${toHex(new Uint8Array(encrypted))}`;
}

export async function decryptForPrimaryAdmin(cipherText?: string): Promise<string | null> {
  if (!cipherText) return null;
  if (!cipherText.startsWith(AES_PREFIX)) return null;
  const parts = cipherText.split('$');
  if (parts.length !== 3) return null;
  try {
    const key = await getPrimaryAesKey();
    const iv = new Uint8Array(fromHex(parts[1]));
    const data = new Uint8Array(fromHex(parts[2]));
    const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
    return new TextDecoder().decode(decrypted);
  } catch {
    return null;
  }
}
