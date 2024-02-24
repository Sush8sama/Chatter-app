import { expect, describe, it, afterAll } from 'vitest';
import { createSeparateFiles, getProjectDirectory, mkdirAdv } from '../../database/db-helper.mjs';
import path from 'path';
import {
  decryptData,
  encryptData,
  generateAndSaveKeyPair,
  generateKeyPair,
  hasKeyPair,
  loadPrivateKey,
} from './asymmetric-encryption.mjs';
import { rmSync } from 'fs';

const projectLocation = getProjectDirectory();
const identifier = createSeparateFiles(__filename);
const testDir = 'tmp-keys' + identifier;
const absTestDir = path.join(projectLocation, testDir);
mkdirAdv(absTestDir);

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

  it('Saves and loads key pair', async () => {
    const userId = 'testUser';

    let hasKeys = await hasKeyPair(userId, testDir);
    expect(hasKeys).toBe(false);

    let privateKey = await loadPrivateKey(userId, testDir);
    expect(privateKey).toBe(undefined);

    await generateAndSaveKeyPair(userId, testDir);

    hasKeys = await hasKeyPair(userId, testDir);
    expect(hasKeys).toBe(true);

    privateKey = await loadPrivateKey(userId, testDir);
    expect(privateKey).not.toBe(undefined);
  });
});

afterAll(() => {
  rmSync(absTestDir, { recursive: true });
});
