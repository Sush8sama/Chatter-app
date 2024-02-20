//@author Hanzhe Wang
//@date 2024-02-20

import sha256 from 'fast-sha256';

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
