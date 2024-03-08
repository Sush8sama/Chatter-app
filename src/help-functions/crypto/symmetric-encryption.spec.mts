import { expect, describe, it } from 'vitest';

import {
  decryptDataSymmetric,
  encryptDataSymmetric,
  generateIV,
  generateSymmetricKeyFromPasswordAndUserId,
} from './symmetric-encryption.mjs';

describe('Symmetric encryption', () => {
  it('Generates a key based on a password', () => {
    const key = generateSymmetricKeyFromPasswordAndUserId('password', 'user1');
    expect(key.length).toBe(32);
    expect(key).toEqual(generateSymmetricKeyFromPasswordAndUserId('password', 'user1'));
  });
  it('Generates a different key for different passwords', () => {
    const key1 = generateSymmetricKeyFromPasswordAndUserId('password', 'user1');
    const key2 = generateSymmetricKeyFromPasswordAndUserId('password2', 'user1');
    expect(key1).not.toEqual(key2);
  });
  it('Generates a different key for different users', () => {
    const key1 = generateSymmetricKeyFromPasswordAndUserId('password', 'user1');
    const key2 = generateSymmetricKeyFromPasswordAndUserId('password', 'user2');
    expect(key1).not.toEqual(key2);
  });
  it('Generates a random IV', () => {
    const iv1 = generateIV();
    const iv2 = generateIV();
    expect(iv1).not.toEqual(iv2);
  });
  it('Encrypts en decrypts data', () => {
    const key = generateSymmetricKeyFromPasswordAndUserId('password', 'user1');
    const iv = generateIV();
    const data = Buffer.from('Hello World');
    const encrypted = encryptDataSymmetric(key, iv, data);
    const decrypted = decryptDataSymmetric(key, iv, encrypted);
    expect(decrypted).toEqual(data);
  });
});
