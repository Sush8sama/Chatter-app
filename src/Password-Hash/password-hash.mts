//@author Hanzhe Wang
//@date 2023-10-30

/**
 * hashes a password in string format according to the polynomial rolling hash function, using prime = 131 and modulus 10^9 + 9.
 * @param password : string input to be hashed
 * @returns : hashed string input in number format
 */
export function passwordHash(password: string): number {
  // this hashing function uses the polynomial rolling hash function.

  const p: number = 131; //prime number roughly equall to the amount of ascii characters.
  let factor: number = 1;
  let hash: number = 0;
  const m = 10 ** 9 + 9; // verry large prime number because chance of two random string colliding is congruent to 1/m.
  for (const char of password) {
    hash += char.charCodeAt(0) * factor;
    factor *= p;
  }
  return hash % m;
}
