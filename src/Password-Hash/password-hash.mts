//@author Hanzhe Wang
//@date 2024-02-13

import { compareSync, genSaltSync, hashSync } from 'bcrypt-ts';
// import { genSalt, hash, compare } from 'bcrypt-ts';

/**
 * slowhashes a password using the bcrypt algorithm with a costfactor of 10.
 * @param plaintextPass : string input to be hashed
 * @returns : hashed string input in bcrypt format
 *
 * more information can be found at: https://www.npmjs.com/package/bcrypt-ts
 */

export function passwordHash(plaintextPass: string): string {
  const salt = genSaltSync(10);
  const hash = hashSync(plaintextPass, salt);
  return hash;
}

/**
 * slowhashes a password using the bcrypt algorithm with a costfactor of 10.
 * @param plaintextPass : string input to be hashed
 * @param costFactor : costFactor of the bcrypt hash
 * @returns : hashed string input in bcrypt format
 *
 * more information can be found at: https://www.npmjs.com/package/bcrypt-ts
 */
export function passwordHashVar(plaintextPass: string, costFactor: number): string {
  const salt = genSaltSync(costFactor);
  const hash = hashSync(plaintextPass, salt);
  return hash;
}

/**
 * compares a plaintext password with a hashed pasword using the compare function from the bcrypt library.
 * @param plaintextPass : plaintext password string that will be checked
 * @param hashedPass : hashed password string from the database that will be used to check
 * @returns : boolean that will indicate wether or not the password matches.
 *
 * more information can be found at: https://www.npmjs.com/package/bcrypt-ts
 */
export function passwordCompare(plaintextPass: string, hashedPass: string): boolean {
  return compareSync(plaintextPass, hashedPass);
}
