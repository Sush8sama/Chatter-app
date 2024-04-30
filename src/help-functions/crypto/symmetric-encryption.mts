import crypto from 'crypto';

/**
 * keysize in bytes
 */
const keySize = 32;

/**
 * Encrypt the given data with the given key and iv
 * @param key
 * @param iv
 * @param data
 * @returns the encrypted data
 */
export function encryptDataSymmetric(key: Buffer, iv: Buffer, data: Buffer): Buffer {
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  return Buffer.concat([cipher.update(data), cipher.final()]);
}

/**
 * Decrypt the given data with the given private key and iv
 * @param key
 * @param iv
 * @param data
 * @returns the decrypted data
 */
export function decryptDataSymmetric(key: Buffer, iv: Buffer, data: Buffer): Buffer {
  const cipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
  return Buffer.concat([cipher.update(data), cipher.final()]);
}

/**
 * Generate a symmetric key with a fixed size from a password and a user id as salt
 * @param password
 * @param userId
 * @returns
 */
export function generateSymmetricKeyFromPasswordAndUserId(password: string, userId: string): Buffer {
  const salt = Buffer.from(userId);
  const iterations = 100000;
  const digest = 'sha512';
  return crypto.pbkdf2Sync(password, salt, iterations, keySize, digest);
}

/**
 * Generate a random IV with a fixed size of 16 bytes<
 * @returns a random IV
 */
export function generateIV(): Buffer {
  return crypto.randomBytes(16);
}
