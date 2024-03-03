import { expect, describe, it } from 'vitest';
import { decryptData, encryptData, generateKeyPair } from './asymmetric-encryption.mjs';

describe('Asymmetric encryption', () => {
  it('Generates a random key pair', () => {
    const keys1 = generateKeyPair();
    const keys2 = generateKeyPair();
    expect(keys1.privateKey).not.toEqual(keys2.privateKey);
    expect(keys1.publicKey).not.toEqual(keys2.publicKey);
  });

  it('Encrypts and decrypts data', () => {
    const keys = generateKeyPair();
    const data = Buffer.from(
      Array(300)
        .fill(0)
        .map((e, i) => i),
    );
    const encrypted = encryptData(keys.publicKey, data);
    const decrypted = decryptData(keys.privateKey, encrypted);
    expect(decrypted).toEqual(data);
  });
});
