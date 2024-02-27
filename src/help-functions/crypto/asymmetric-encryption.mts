import crypto from 'crypto';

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
