import crypto from 'crypto';

/**
 * keysize in bits
 */
const keySize = 2048;
/**
 * decryptSize in bytes
 */
const decryptSize = keySize / 8;
/**
 * encryptSize in bytes
 */
const encryptSize = decryptSize - 42;

/**
 * Generate a new RSA key pair with a fixed key size
 * @returns a new RSA key pair
 */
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

/**
 * Slice the data into chunks and apply the given function to each chunk and concatenate the results
 * @param maxChunkSize decryptSize for decryption and encryptSize for encryption
 * @param data
 * @param fn
 * @param key a public key for encryption and a private key for decryption
 * @returns a buffer with the function applied to the given data
 */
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

/**
 * Encrypt the given data with the given public key
 * @param publicKey
 * @param data
 * @returns the encrypted data
 */
export function encryptData(publicKey: string, data: Buffer): Buffer {
  return sliceAndXCrypt(encryptSize, data, crypto.publicEncrypt, publicKey);
}

/**
 * Decrypt the given data with the given private key
 * @param privateKey
 * @param data
 * @returns the decrypted data
 */
export function decryptData(privateKey: string, data: Buffer): Buffer {
  return sliceAndXCrypt(decryptSize, data, crypto.privateDecrypt, privateKey);
}
