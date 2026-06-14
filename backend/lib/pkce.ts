import { v4 as uuidv4, validate as validateUuid } from 'uuid';
import crypto from 'crypto';

/**
 * Generates a random code verifier (43-128 characters)
 * @returns {string} Code verifier string
 */
export function generateCodeVerifier(): string {
  const buffer = crypto.randomBytes(64);
  return base64UrlEncode(buffer);
}

/**
 * Generates a code challenge from a code verifier (SHA256 hash + base64url)
 * @param {string} verifier Code verifier string
 * @returns {string} Code challenge string
 */
export function generateCodeChallenge(verifier: string): string {
  const hash = crypto.createHash('sha256').update(verifier).digest();
  return base64UrlEncode(hash);
}

/**
 * Generates a random state string for CSRF protection
 * @returns {string} State string (32 characters)
 */
export function generateState(): string {
  const buffer = crypto.randomBytes(24);
  return base64UrlEncode(buffer);
}

/**
 * Generates a UUID v4 read key for polling
 * @returns {string} UUID v4 string
 */
export function generateReadKey(): string {
  return uuidv4();
}

/**
 * Validates that a string is a valid UUID v4
 * @param {string} key String to validate
 * @returns {boolean} True if valid UUID
 */
export function isValidReadKey(key: string): boolean {
  return validateUuid(key);
}

/**
 * Encodes a buffer to base64url
 * @param {Uint8Array | Buffer} buffer Input buffer
 * @returns {string} Base64url encoded string
 */
function base64UrlEncode(buffer: Uint8Array | Buffer): string {
  return Buffer.from(buffer)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

/**
 * Encodes readKey into state string
 * @param {string} readKey Read key to encode
 * @param {string} originalState Original state string
 * @returns {string} Encoded state string
 */
export function encodeState(readKey: string, originalState: string): string {
  return `${readKey}|${originalState}`;
}

/**
 * Decodes state string into readKey and original state
 * @param {string} state Encoded state string
 * @returns {{ readKey: string; originalState: string }} Decoded data
 */
export function decodeState(state: string): { readKey: string; originalState: string } {
  const [readKey, originalState] = state.split('|', 2);
  return { readKey, originalState };
}
