//@author Hanzhe Wang
//@date 2024-02-21

import { expect, describe, it } from 'vitest';
import { fastHash, fastHashSalt, fastHashSaltCompare } from './fast-password-hash.mjs';
import cryptoRandomString from 'crypto-random-string';
import exp from 'constants';

describe('fasthash', () => {
  it('checks if passwords can be correctly hashed using fasthash', () => {
    const password1 = '123456';
    const password2 = 'commonPass';

    const hashedpass1 = fastHash(password1);
    const hashedpass2 = fastHash(password2);

    expect(fastHash(password1)).toEqual(hashedpass1); // hashes to the same hash
    expect(fastHash(password2)).toEqual(hashedpass2);
    expect(fastHash(password1)).not.toEqual(hashedpass2); // hashes to different hashes
    expect(fastHash(password2)).not.toEqual(hashedpass1);
  });

  it('checks if passowrds can be correctly hashed using fasthash and using a salt', () => {
    const password1 = '123456';
    const password2 = 'commonPass';

    const hashedpass1aArray = fastHashSalt(password1);
    const hashedpass1bArray = fastHashSalt(password1);
    const hashedpass2Array = fastHashSalt(password2);

    expect(hashedpass1aArray[0]).not.toEqual(hashedpass1bArray[0]);
    expect(hashedpass1aArray[1]).not.toEqual(hashedpass1bArray[1]);
    expect(hashedpass2Array[0]).not.toEqual(hashedpass1bArray[0]);
    expect(hashedpass2Array[1]).not.toEqual(hashedpass1bArray[1]);
    expect(hashedpass2Array[1]).not.toEqual(hashedpass1aArray[1]);

    expect(fastHashSaltCompare(password1, hashedpass1aArray[0] as string, hashedpass1aArray[1] as string)).toEqual(
      true,
    );
    expect(fastHashSaltCompare(password1, hashedpass1bArray[0] as string, hashedpass1bArray[1] as string)).toEqual(
      true,
    );

    expect(fastHashSaltCompare(password1, hashedpass1bArray[0] as string, hashedpass1aArray[1] as string)).toEqual(
      false,
    );

    expect(fastHashSaltCompare(password2, hashedpass2Array[0] as string, hashedpass2Array[1] as string)).toEqual(true);
  });
});
