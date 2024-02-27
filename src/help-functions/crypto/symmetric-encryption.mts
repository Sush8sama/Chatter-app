import crypto from 'crypto';

const keySize = 256;

export function encryptDataSymmetric(key: Buffer, iv: Buffer, data: Buffer): Buffer {
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  return Buffer.concat([cipher.update(data), cipher.final()]);
}

export function decryptDataSymmetric(key: Buffer, iv: Buffer, data: Buffer): Buffer {
  const cipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
  return Buffer.concat([cipher.update(data), cipher.final()]);
}

export function generateSymmetricKeyFromPassword(password: string): Buffer {
  const salt = Buffer.from([0, 1, 2, 3, 4, 5]); // TODO: create better salt
  const iterations = 100000;
  const keyLength = keySize / 8;
  const digest = 'sha512';
  return crypto.pbkdf2Sync(password, salt, iterations, keyLength, digest);
}

export function generateIV(): Buffer {
  return crypto.randomBytes(16);
}

// const key = generateSymmetricKeyFromPassword('password');

// const iv = Buffer.from('1234567890123456');
// const data = Buffer.from('Hello World');
// console.log(data.toString());
// const encrypted = encryptDataSymmetric(key, iv, data);
// console.log(encrypted.toString('hex'));

// const decrypted = decryptDataSymmetric(key, iv, encrypted);
// console.log(decrypted.toString());
