const PBKDF2_ITERATIONS = 100_000;

/**
 * Validates that a PIN consists of 4 to 6 ASCII digits.
 */
export function isValidPinFormat(pin: string): boolean {
  return /^\d{4,6}$/.test(pin);
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Generates a cryptographically random 16-byte salt encoded as base64.
 */
export function generateSalt(): string {
  const buffer = new ArrayBuffer(16);
  const salt = new Uint8Array(buffer);
  crypto.getRandomValues(salt);
  return bytesToBase64(salt);
}

/**
 * Derives a salted PBKDF2-SHA-256 hash of the PIN.
 * Note: This is a casual privacy lock; local IndexedDB contents remain unencrypted.
 */
export async function hashPin(pin: string, saltBase64: string): Promise<string> {
  if (!crypto?.subtle) {
    throw new Error('Web Crypto API is unavailable in this browser context.');
  }

  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(pin),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: base64ToBytes(saltBase64),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  return bytesToBase64(new Uint8Array(derivedBits));
}

/**
 * Constant-time-style comparison of a candidate PIN against stored salt & hash.
 */
export async function verifyPin(
  candidatePin: string,
  storedSalt: string,
  storedHash: string
): Promise<boolean> {
  if (!isValidPinFormat(candidatePin) || !storedSalt || !storedHash) {
    return false;
  }
  const candidateHash = await hashPin(candidatePin, storedSalt);
  if (candidateHash.length !== storedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < candidateHash.length; i += 1) {
    diff |= candidateHash.charCodeAt(i) ^ storedHash.charCodeAt(i);
  }
  return diff === 0;
}
