//@author Hanzhe Wang
//@date 2024-02-20

import sha256 from 'fast-sha256';
import { stringHash } from '../stringhash/stringhash.mjs';
import cryptoRandomString from 'crypto-random-string';
import type { S } from 'vitest/dist/reporters-5f784f42.js';

/**
 * hashes string input based on a sha256 implementation.
 * @param password : string input to be hashed
 * @returns : hashed string input
 *
 * more information can be found at: https://www.npmjs.com/package/fast-sha256
 */
export function fastHash(password: string): string {
  const buff = Buffer.from(password, 'utf-8');
  const temp = new Array(0);

  for (const value of buff.values()) {
    temp.push(value);
  }
  const data = Uint8Array.from(temp);
  const hashedData = sha256.hash(data);

  const hashedDataString = new TextDecoder().decode(hashedData);
  return hashedDataString;
}

/**
 * Compares a plaintext password with a hashed password using the sha256 algorithm.
 * @param plainTextPass String input of the plaintext password
 * @param hashedPass String input of the hashed pasword from db
 * @returns Boolean output of wether or not the passwords match
 */
export function fastHashCompare(plainTextPass: string, hashedPass: string): boolean {
  const buff = Buffer.from(plainTextPass, 'utf-8');
  const temp = new Array(0);

  for (const value of buff.values()) {
    temp.push(value);
  }
  const data = Uint8Array.from(temp);
  const hashedData = sha256.hash(data);

  const hashedDataString = new TextDecoder().decode(hashedData);
  const ptPassNum = stringHash(hashedDataString);
  const hashPassNum = stringHash(hashedPass);

  return ptPassNum === hashPassNum;
}

/**
 * adds a salt (randomly generated 32 char string) and hashes the plaint text password.
 * @param password : string input to be hashed
 * @returns : array of hashed string and the salt
 *
 * more information can be found at: https://www.npmjs.com/package/fast-sha256
 */
export function fastHashSalt(password: string): Array<string> {
  const result = new Array<string>(2);
  const salt = cryptoRandomString({ length: 32, type: 'ascii-printable' });
  result[1] = salt;
  const buff = Buffer.from(password.concat(salt), 'utf-8');
  const temp = new Array(0);

  for (const value of buff.values()) {
    temp.push(value);
  }
  const data = Uint8Array.from(temp);
  const hashedData = sha256.hash(data);

  const hashedDataString = new TextDecoder().decode(hashedData);
  result[0] = hashedDataString;
  return result;
}

/**
 * Compares a plaintext password with a hashed password using the sha256 algorithm given a salt.
 * @param plainTextPass String input of the plaintext password
 * @param hashedPass String input of the hashed pasword from db
 * @param salt String input of salt corresponding to the hashed password
 * @returns Boolean output of wether or not the passwords match
 */
export function fastHashSaltCompare(plaintextPass: string, hashedPass: string, salt: string): boolean {
  return fastHashCompare(plaintextPass.concat(salt), hashedPass);
}
