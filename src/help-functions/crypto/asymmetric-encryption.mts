import crypto from 'crypto';
import { getProjectDirectory } from '../../database/db-helper.mjs';
import path from 'path';
import fs from 'fs';

const keySize = 2048;
const decryptSize = keySize / 8;
const encryptSize = decryptSize - 42;

export function generateKeyPair() {
  return crypto.generateKeyPairSync('rsa', {
    modulusLength: keySize,
    publicKeyEncoding: {
      type: 'spki',
      format: 'pem',
    },
    privateKeyEncoding: {
      type: 'pkcs8',
      format: 'pem',
    },
  });
}

function sliceAndXCrypt(
  maxChunkSize: number,
  data: Buffer,
  fn: (key: string, chunk: Buffer) => Buffer,
  key: string,
): Buffer {
  const size = data.length;

  if (size > maxChunkSize) {
    const chunk = data.subarray(0, maxChunkSize);
    const other = data.subarray(maxChunkSize, size);

    const encryptedChunk = fn(key, chunk);
    return Buffer.concat([encryptedChunk, sliceAndXCrypt(maxChunkSize, other, fn, key)]);
  } else {
    return fn(key, data);
  }
}

export function encryptData(publicKey: string, data: Buffer): Buffer {
  return sliceAndXCrypt(encryptSize, data, crypto.publicEncrypt, publicKey);
}

export function decryptData(privateKey: string, data: Buffer): Buffer {
  return sliceAndXCrypt(decryptSize, data, crypto.privateDecrypt, privateKey);
}

// TODO: encrypt with password?
export async function generateAndSaveKeyPair(userId: string, relPath: string = '.keys') {
  const projectLocation = getProjectDirectory();
  const keysDirectory = path.join(projectLocation, relPath);

  const keys = generateKeyPair();

  const publicKeyPath = path.join(keysDirectory, userId + '.pem');
  const privateKeyPath = path.join(keysDirectory, userId + '_private.pem');

  await fs.promises.writeFile(publicKeyPath, keys.publicKey);
  await fs.promises.writeFile(privateKeyPath, keys.privateKey);

  return {
    publicKey: keys.publicKey,
    privateKey: keys.privateKey,
  };
}

export async function hasKeyPair(userId: string, relPath: string = '.keys'): Promise<boolean> {
  const projectLocation = getProjectDirectory();
  const keysDirectory = path.join(projectLocation, relPath);

  const publicKeyPath = path.join(keysDirectory, userId + '.pem');
  const privateKeyPath = path.join(keysDirectory, userId + '_private.pem');

  const hasPublicKey = await fs.promises
    .access(publicKeyPath, fs.constants.F_OK)
    .then(() => true)
    .catch(() => false);
  const hasPrivateKey = await fs.promises
    .access(privateKeyPath, fs.constants.F_OK)
    .then(() => true)
    .catch(() => false);

  return hasPublicKey && hasPrivateKey;
}

export async function loadPrivateKey(userId: string, relPath: string = '.keys'): Promise<string | undefined> {
  const projectLocation = getProjectDirectory();
  const keysDirectory = path.join(projectLocation, relPath);

  const privateKeyPath = path.join(keysDirectory, userId + '_private.pem');

  if (await hasKeyPair(userId, relPath)) {
    return fs.promises.readFile(privateKeyPath, 'utf-8');
  } else {
    return undefined;
  }
}
